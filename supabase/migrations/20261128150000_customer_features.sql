-- TapWash: customer service chat, order ratings, cancellation requests, signup fields.
-- Additive only: new tables, new columns, one new function. Nothing existing is dropped or changed.

-- 1) Signup fields on profiles
alter table public.profiles add column if not exists first_name text;
alter table public.profiles add column if not exists last_name text;
alter table public.profiles add column if not exists birthdate date;
alter table public.profiles add column if not exists governorate text;

-- 2) Cancellation request columns on orders
alter table public.booking_requests add column if not exists cancel_requested_at timestamptz;
alter table public.booking_requests add column if not exists cancel_reason text;

-- 3) Optional deep link on notifications
alter table public.notifications add column if not exists link text;

-- 4) Customer service chat
create table if not exists public.customer_support_messages (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  thread_key text not null default 'general',
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null check (sender_role in ('customer', 'admin')),
  body text not null check (length(btrim(body)) > 0),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists customer_support_messages_thread_idx
  on public.customer_support_messages (customer_id, thread_key, created_at);
create index if not exists customer_support_messages_unread_idx
  on public.customer_support_messages (sender_role, read_at) where read_at is null;

alter table public.customer_support_messages enable row level security;
grant select, insert, update on public.customer_support_messages to authenticated;

drop policy if exists cs_messages_admin_all on public.customer_support_messages;
drop policy if exists cs_messages_admin_select on public.customer_support_messages;
create policy cs_messages_admin_select on public.customer_support_messages
  for select to authenticated
  using (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists cs_messages_admin_insert on public.customer_support_messages;
create policy cs_messages_admin_insert on public.customer_support_messages
  for insert to authenticated
  with check (
    public.has_role((select auth.uid()), 'admin'::public.app_role)
    and sender_role = 'admin'
    and sender_id = (select auth.uid())
  );

drop policy if exists cs_messages_admin_update on public.customer_support_messages;
create policy cs_messages_admin_update on public.customer_support_messages
  for update to authenticated
  using (public.has_role((select auth.uid()), 'admin'::public.app_role))
  with check (public.has_role((select auth.uid()), 'admin'::public.app_role));

drop policy if exists cs_messages_customer_select on public.customer_support_messages;
create policy cs_messages_customer_select on public.customer_support_messages
  for select to authenticated
  using (customer_id = (select auth.uid()));

drop policy if exists cs_messages_customer_insert on public.customer_support_messages;
create policy cs_messages_customer_insert on public.customer_support_messages
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and sender_id = (select auth.uid())
    and sender_role = 'customer'
  );

drop policy if exists cs_messages_customer_mark_read on public.customer_support_messages;
create policy cs_messages_customer_mark_read on public.customer_support_messages
  for update to authenticated
  using (customer_id = (select auth.uid()) and sender_role = 'admin')
  with check (customer_id = (select auth.uid()) and sender_role = 'admin');

-- 5) Order ratings (readable on the public home page)
create table if not exists public.order_ratings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  comment text,
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.order_ratings enable row level security;
grant select on public.order_ratings to anon, authenticated;
grant insert on public.order_ratings to authenticated;

drop policy if exists order_ratings_public_read on public.order_ratings;
create policy order_ratings_public_read on public.order_ratings
  for select to anon, authenticated using (true);

drop policy if exists order_ratings_customer_insert on public.order_ratings;
create policy order_ratings_customer_insert on public.order_ratings
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and exists (
      select 1 from public.booking_requests b
      where b.id = order_id and b.customer_id = (select auth.uid())
    )
  );

-- Show new ratings in the admin customer monitor (uses the existing change log table)
create or replace function public.log_order_rating()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    insert into public.customer_change_log(customer_id, actor_id, actor_role, entity, entity_id, action, changes)
    values (new.customer_id, new.customer_id, 'customer', 'rating', new.id::text, 'insert',
            jsonb_build_object('stars', new.stars, 'comment', new.comment, 'order', upper(left(new.order_id::text, 8))));
  exception when others then
    null;
  end;
  return new;
end;
$$;

drop trigger if exists log_order_rating_trg on public.order_ratings;
create trigger log_order_rating_trg after insert on public.order_ratings
  for each row execute function public.log_order_rating();

-- 6) Customer asks to cancel an order (only before it is on the way)
create or replace function public.request_order_cancellation(p_order uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  select * into r from public.booking_requests where id = p_order and customer_id = auth.uid();
  if not found then
    raise exception 'order not found';
  end if;
  if lower(coalesce(r.status, 'pending')) in (
    'on_the_way', 'on-the-way', 'out_for_delivery', 'arrived', 'delivered', 'picked_up', 'picked-up',
    'pickup', 'collected', 'courier_picked_up', 'in_progress', 'in-progress', 'washing', 'processing',
    'started', 'completed', 'complete', 'finished', 'closed', 'cancelled', 'canceled', 'rejected'
  ) then
    raise exception 'this order can no longer be cancelled';
  end if;

  update public.booking_requests
     set cancel_requested_at = now(), cancel_reason = reason
   where id = p_order;

  insert into public.notifications (customer_id, title, message, is_read, link)
  values (
    null,
    'طلب إلغاء من عميل',
    'العميل ' || coalesce(r.customer_name, '') || ' طلب إلغاء الأوردر ' || upper(left(p_order::text, 8))
      || case when reason is not null then E'\nالسبب: ' || reason else '' end,
    false,
    '/admin/booking-requests'
  );

  begin
    insert into public.customer_change_log(customer_id, actor_id, actor_role, entity, entity_id, action, changes)
    values (r.customer_id, auth.uid(), 'customer', 'cancel_request', p_order::text, 'insert',
            jsonb_build_object('order', upper(left(p_order::text, 8)), 'reason', reason));
  exception when others then
    null;
  end;
end;
$$;

revoke all on function public.request_order_cancellation(uuid, text) from public, anon;
grant execute on function public.request_order_cancellation(uuid, text) to authenticated;

-- 7) Realtime for the new chat table
do $$
begin
  begin
    alter publication supabase_realtime add table public.customer_support_messages;
  exception when duplicate_object then null;
  when undefined_object then null;
  end;
end $$;

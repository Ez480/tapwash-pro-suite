-- Stage 3: cancel an order with a separate cancel password. Additive. Safe to run more than once.
-- The password is stored hashed (bcrypt) and is only checked inside the database function.

create extension if not exists pgcrypto with schema extensions;

alter table public.employee_tasks add column if not exists cancelled_by uuid;
alter table public.employee_tasks add column if not exists cancelled_at timestamptz;
alter table public.employee_tasks add column if not exists cancel_reason text;

-- Holds the cancel password hash. Nobody can read or write it directly.
create table if not exists public.admin_secrets (
  id integer primary key default 1 check (id = 1),
  cancel_password_hash text,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.admin_secrets enable row level security;
revoke all on public.admin_secrets from public, anon, authenticated;

create table if not exists public.cancel_password_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  created_at timestamptz not null default now()
);
create index if not exists cancel_password_attempts_user_idx on public.cancel_password_attempts(user_id, created_at desc);
alter table public.cancel_password_attempts enable row level security;
revoke all on public.cancel_password_attempts from public, anon, authenticated;

create or replace function public.cancel_password_is_set()
returns boolean
language sql
security definer
set search_path = public
as $$
  select public.has_role(auth.uid(), 'admin'::app_role)
     and exists (select 1 from public.admin_secrets where id = 1 and cancel_password_hash is not null);
$$;
revoke all on function public.cancel_password_is_set() from public, anon;
grant execute on function public.cancel_password_is_set() to authenticated;

-- Set or change the cancel password. When one already exists, the current one is required.
-- Returns: ok | wrong_current | too_short | locked
create or replace function public.set_cancel_password(p_new text, p_current text default null)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text;
  fails integer;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_new is null or length(p_new) < 4 then
    return 'too_short';
  end if;
  select cancel_password_hash into h from public.admin_secrets where id = 1;
  if h is not null then
    select count(*) into fails from public.cancel_password_attempts
     where user_id = auth.uid() and created_at > now() - interval '10 minutes';
    if fails >= 5 then return 'locked'; end if;
    if p_current is null or crypt(p_current, h) <> h then
      insert into public.cancel_password_attempts(user_id) values (auth.uid());
      return 'wrong_current';
    end if;
  end if;
  insert into public.admin_secrets(id, cancel_password_hash, updated_at, updated_by)
  values (1, crypt(p_new, gen_salt('bf')), now(), auth.uid())
  on conflict (id) do update
    set cancel_password_hash = excluded.cancel_password_hash, updated_at = now(), updated_by = auth.uid();
  delete from public.cancel_password_attempts where user_id = auth.uid();
  return 'ok';
end;
$$;
revoke all on function public.set_cancel_password(text, text) from public, anon;
grant execute on function public.set_cancel_password(text, text) to authenticated;

-- Cancel an order (by task id, by booking request id, or both) after checking the cancel password.
-- The customer is notified by the existing booking status trigger. A completed order cannot be cancelled. A wash is only counted when an order is completed,
-- so cancelling an unfinished order never uses a wash from the customer's package.
-- Returns: ok | wrong_password | no_password | locked | nothing_to_cancel
create or replace function public.cancel_order(p_task uuid, p_booking uuid, p_password text, p_reason text default null)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text;
  fails integer;
  bid uuid := p_booking;
  b public.booking_requests%rowtype;
  tk record;
  changed integer := 0;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select cancel_password_hash into h from public.admin_secrets where id = 1;
  if h is null then return 'no_password'; end if;
  select count(*) into fails from public.cancel_password_attempts
   where user_id = auth.uid() and created_at > now() - interval '10 minutes';
  if fails >= 5 then return 'locked'; end if;
  if p_password is null or crypt(p_password, h) <> h then
    insert into public.cancel_password_attempts(user_id) values (auth.uid());
    return 'wrong_password';
  end if;
  delete from public.cancel_password_attempts where user_id = auth.uid();

  if bid is null and p_task is not null then
    select booking_request_id into bid from public.employee_tasks where id = p_task;
  end if;

  for tk in
    select id, employee_id, customer_name from public.employee_tasks
     where status not in ('completed', 'cancelled')
       and (id = p_task or (bid is not null and booking_request_id = bid))
     for update
  loop
    update public.employee_tasks
       set status = 'cancelled', delivery_status = 'cancelled',
           cancelled_by = auth.uid(), cancelled_at = now(), cancel_reason = nullif(trim(p_reason), '')
     where id = tk.id;
    changed := changed + 1;
  end loop;

  if bid is not null then
    select * into b from public.booking_requests where id = bid for update;
    if found and b.status not in ('completed', 'cancelled') then
      update public.booking_requests set status = 'cancelled', updated_at = now() where id = bid;
      changed := changed + 1;
    end if;
  end if;

  if changed = 0 then return 'nothing_to_cancel'; end if;
  return 'ok';
end;
$$;
revoke all on function public.cancel_order(uuid, uuid, text, text) from public, anon;
grant execute on function public.cancel_order(uuid, uuid, text, text) to authenticated;

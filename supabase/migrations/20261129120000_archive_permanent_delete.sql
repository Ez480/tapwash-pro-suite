-- Stage 7b: permanent delete of an archived order, with the cancel password and a reason.
-- A separate log keeps who, when, order number and reason. It does not keep the order data.
-- Safe to run more than once.

create table if not exists public.order_deletions (
  id uuid primary key default gen_random_uuid(),
  order_ref text,
  reason text not null,
  deleted_by uuid,
  deleted_at timestamptz not null default now()
);
create index if not exists order_deletions_deleted_at_idx on public.order_deletions(deleted_at desc);
alter table public.order_deletions enable row level security;
grant select on public.order_deletions to authenticated;
drop policy if exists order_deletions_admin_select on public.order_deletions;
create policy order_deletions_admin_select on public.order_deletions
  for select to authenticated
  using (public.has_role((select auth.uid()), 'admin'::app_role));

create or replace function public.delete_order_record(p_task uuid, p_password text, p_reason text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  h text;
  fails integer;
  t public.employee_tasks%rowtype;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_reason is null or length(trim(p_reason)) = 0 then return 'reason_required'; end if;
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

  select * into t from public.employee_tasks where id = p_task for update;
  if not found then return 'not_found'; end if;
  if t.status not in ('completed', 'cancelled') then return 'not_in_archive'; end if;

  insert into public.order_deletions(order_ref, reason, deleted_by)
  values (coalesce(t.serial_number, left(t.id::text, 8)), trim(p_reason), auth.uid());
  delete from public.employee_tasks where id = p_task;
  return 'ok';
end;
$$;
revoke all on function public.delete_order_record(uuid, text, text) from public, anon;
grant execute on function public.delete_order_record(uuid, text, text) to authenticated;

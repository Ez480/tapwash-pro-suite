-- Stage 1: order event log. Additive only. No existing table, column or policy is changed.
-- Writes one row per change on employee_tasks: created, status, employee, payment, schedule.
-- Safe to run more than once.

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.employee_tasks(id) on delete cascade,
  action text not null,
  from_value text,
  to_value text,
  actor uuid,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists order_events_task_created_idx on public.order_events(task_id, created_at desc);
create index if not exists order_events_created_idx on public.order_events(created_at desc);

alter table public.order_events enable row level security;
grant select on public.order_events to authenticated;

drop policy if exists order_events_admin_select on public.order_events;
create policy order_events_admin_select on public.order_events
  for select to authenticated
  using (public.has_role((select auth.uid()), 'admin'::app_role));

drop policy if exists order_events_employee_select on public.order_events;
create policy order_events_employee_select on public.order_events
  for select to authenticated
  using (
    public.has_role((select auth.uid()), 'employee'::app_role)
    and exists (select 1 from public.employee_tasks t where t.id = order_events.task_id and t.employee_id = (select auth.uid()))
  );

create or replace function public.log_employee_task_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  who uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into public.order_events(task_id, action, to_value, actor)
    values (new.id, 'created', new.status, who);
    if new.employee_id is not null then
      insert into public.order_events(task_id, action, to_value, actor)
      values (new.id, 'assigned', new.employee_id::text, who);
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.order_events(task_id, action, from_value, to_value, actor)
    values (new.id, case when new.status = 'cancelled' then 'cancelled' else 'status_changed' end, old.status, new.status, who);
  end if;
  if new.employee_id is distinct from old.employee_id then
    insert into public.order_events(task_id, action, from_value, to_value, actor)
    values (new.id, case when old.employee_id is null then 'assigned' else 'transferred' end, old.employee_id::text, new.employee_id::text, who);
  end if;
  if new.payment_status is distinct from old.payment_status then
    insert into public.order_events(task_id, action, from_value, to_value, actor)
    values (new.id, 'payment_status_changed', old.payment_status, new.payment_status, who);
  end if;
  if new.payment_method is distinct from old.payment_method then
    insert into public.order_events(task_id, action, from_value, to_value, actor)
    values (new.id, 'payment_method_changed', old.payment_method, new.payment_method, who);
  end if;
  if new.scheduled_at is distinct from old.scheduled_at then
    insert into public.order_events(task_id, action, from_value, to_value, actor)
    values (new.id, 'rescheduled', old.scheduled_at::text, new.scheduled_at::text, who);
  end if;
  return new;
end;
$$;

revoke all on function public.log_employee_task_event() from public, anon, authenticated;

drop trigger if exists employee_tasks_log_event on public.employee_tasks;
create trigger employee_tasks_log_event
  after insert or update on public.employee_tasks
  for each row execute function public.log_employee_task_event();

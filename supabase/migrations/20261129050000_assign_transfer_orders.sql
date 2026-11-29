-- Stage 2: assign / transfer orders safely. Additive. Safe to run more than once.
-- Needs stage 1 (order_events) to log the change, but works without it.

alter table public.employee_tasks add column if not exists assigned_at timestamptz;

-- One operation that assigns or transfers an order. Admin only.
-- Refuses finished or cancelled orders and users who are not employees.
create or replace function public.assign_order(p_task uuid, p_employee uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.employee_tasks%rowtype;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into t from public.employee_tasks where id = p_task for update;
  if not found then
    raise exception 'order not found';
  end if;
  if t.status in ('completed', 'cancelled') then
    raise exception 'order is already % and cannot be assigned', t.status;
  end if;
  if not public.has_role(p_employee, 'employee'::app_role) then
    raise exception 'selected user is not an employee';
  end if;
  if t.employee_id is not distinct from p_employee then
    return;
  end if;
  update public.employee_tasks
     set employee_id = p_employee,
         assigned_at = now(),
         status = 'pending'
   where id = p_task;
end;
$$;

revoke all on function public.assign_order(uuid, uuid) from public, anon;
grant execute on function public.assign_order(uuid, uuid) to authenticated;

-- An order that was already started cannot exist without an employee.
create or replace function public.guard_task_has_employee()
returns trigger
language plpgsql
as $$
begin
  if new.employee_id is null
     and new.status in ('accepted', 'in_progress', 'completed')
     and (tg_op = 'INSERT' or new.status is distinct from old.status or new.employee_id is distinct from old.employee_id) then
    raise exception 'an order cannot be % without an employee', new.status;
  end if;
  return new;
end;
$$;

drop trigger if exists employee_tasks_guard_employee on public.employee_tasks;
create trigger employee_tasks_guard_employee
  before insert or update on public.employee_tasks
  for each row execute function public.guard_task_has_employee();

-- Customers may follow the courier assigned to their own booking only.
-- This does not expose other employees' locations or other customers' deliveries.
drop policy if exists employee_locations_customer_own_order_select on public.employee_locations;

create policy employee_locations_customer_own_order_select
  on public.employee_locations
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.employee_tasks t
      where t.id = employee_locations.task_id
        and t.customer_id = (select auth.uid())
        and t.employee_id = employee_locations.employee_id
    )
  );

notify pgrst, 'reload schema';

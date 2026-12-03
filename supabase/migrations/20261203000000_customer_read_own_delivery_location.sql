-- Customers may follow the courier assigned to their own booking only.
-- The employee_tasks.customer_id column references public.customers, not auth.users,
-- so ownership is verified through booking_requests.customer_id.
drop policy if exists employee_locations_customer_own_order_select on public.employee_locations;

create policy employee_locations_customer_own_order_select
  on public.employee_locations
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.employee_tasks t
      join public.booking_requests b on b.id = t.booking_request_id
      where t.id = employee_locations.task_id
        and b.customer_id = (select auth.uid())
        and t.employee_id = employee_locations.employee_id
    )
  );

create or replace function public.customer_delivery_location(p_booking_request_id uuid)
returns table (
  task_id uuid,
  latitude double precision,
  longitude double precision,
  updated_at timestamptz,
  accuracy double precision
)
language sql
security definer
stable
set search_path = public
as $$
  select t.id, l.latitude, l.longitude, l.updated_at, l.accuracy
  from public.booking_requests b
  join public.employee_tasks t on t.booking_request_id = b.id
  left join public.employee_locations l on l.task_id = t.id
  where b.id = p_booking_request_id
    and b.customer_id = (select auth.uid())
  order by t.created_at desc
  limit 1;
$$;

revoke all on function public.customer_delivery_location(uuid) from public;
grant execute on function public.customer_delivery_location(uuid) to authenticated;

notify pgrst, 'reload schema';

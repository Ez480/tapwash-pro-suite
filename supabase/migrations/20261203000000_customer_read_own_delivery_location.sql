-- Customers may follow the courier assigned to their own booking only.
-- Ownership checks run in a narrowly scoped SECURITY DEFINER helper because
-- employee_tasks is not directly readable by customer accounts.
create or replace function public.customer_owns_delivery_task(p_task_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.employee_tasks t
    join public.booking_requests b on b.id = t.booking_request_id
    where t.id = p_task_id
      and b.customer_id = (select auth.uid())
      and t.employee_id = (
        select l.employee_id
        from public.employee_locations l
        where l.task_id = p_task_id
      )
  );
$$;

revoke all on function public.customer_owns_delivery_task(uuid) from public;
grant execute on function public.customer_owns_delivery_task(uuid) to authenticated;

drop policy if exists employee_locations_customer_own_order_select on public.employee_locations;

create policy employee_locations_customer_own_order_select
  on public.employee_locations
  for select
  to authenticated
  using (public.customer_owns_delivery_task(task_id));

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

-- Stage 5: a package becomes scheduled orders automatically when the subscription is activated.
-- Safe to run more than once. Nothing existing is changed or deleted.
-- Dates: first wash 3 days after activation (or 1 day if the package is very short), the rest evenly spaced until
-- the subscription end date, at 10:00 Cairo time. Admin can change any date in Scheduled orders; every change
-- is already logged in order_events (created / schedule changed) by the stage 1 trigger.
-- Orders are created with NO employee. The admin assigns them as usual.

create or replace function public.create_subscription_wash_orders(p_subscription uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.subscriptions;
  pk public.packages;
  pr public.profiles;
  n integer;
  first_day date;
  step integer;
  d date;
  i integer;
  made integer := 0;
begin
  select * into s from public.subscriptions where id = p_subscription;
  if not found or s.status::text <> 'active' then return 0; end if;
  if exists (select 1 from public.employee_tasks where subscription_id = s.id) then return 0; end if;
  select * into pk from public.packages where id = s.package_id;
  select * into pr from public.profiles where id = s.customer_id;
  n := greatest(coalesce(s.total_washes, 0) - coalesce(s.used_washes, 0), 0);
  if n = 0 then return 0; end if;
  first_day := s.start_date + case when (s.end_date - s.start_date) >= 6 then 3 else 1 end;
  if first_day > s.end_date then first_day := s.start_date; end if;
  step := case when n > 1 then greatest(floor((s.end_date - first_day)::numeric / (n - 1))::integer, 1) else 0 end;
  for i in 1..n loop
    d := first_day + (i - 1) * step;
    insert into public.employee_tasks(
      title, wash_type, employee_id, subscription_id, customer_name, customer_phone, customer_email,
      package_name, total_washes, used_washes, remaining_washes, location_text, latitude, longitude,
      scheduled_at, status, created_by, serial_number)
    values (
      coalesce(pk.title_ar, pk.title_en, 'باقة') || ' - ' || i || '/' || n, 'car_wash', null, s.id,
      coalesce(pr.full_name, ''), pr.phone, pr.email,
      coalesce(pk.title_ar, pk.title_en), s.total_washes, s.used_washes, n - i + 1,
      coalesce(s.service_address, ''), s.service_latitude, s.service_longitude,
      ((d::text || ' 10:00:00')::timestamp at time zone 'Africa/Cairo'), 'pending',
      coalesce(auth.uid(), s.customer_id), 'SUB-' || upper(left(s.id::text, 6)) || '-' || i);
    made := made + 1;
  end loop;
  return made;
end;
$$;

create or replace function public.subscription_wash_orders_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.create_subscription_wash_orders(new.id);
  return new;
end;
$$;

drop trigger if exists subscription_wash_orders_ins on public.subscriptions;
create trigger subscription_wash_orders_ins
after insert on public.subscriptions
for each row when (new.status::text = 'active')
execute function public.subscription_wash_orders_trigger();

drop trigger if exists subscription_wash_orders_upd on public.subscriptions;
create trigger subscription_wash_orders_upd
after update of status on public.subscriptions
for each row when (new.status::text = 'active' and old.status::text is distinct from 'active')
execute function public.subscription_wash_orders_trigger();

revoke execute on function public.create_subscription_wash_orders(uuid) from public, anon, authenticated;
revoke execute on function public.subscription_wash_orders_trigger() from public, anon, authenticated;
notify pgrst, 'reload schema';

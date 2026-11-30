-- Bug fix 9: the customer's chosen first-wash date and time are honored.
-- When a subscription is activated, its orders are still auto-scheduled as before
-- (even spacing until the end date). The only change: if the subscription request
-- carries a chosen first-wash slot, the first order uses that exact date and time
-- instead of the fixed 10:00 Cairo slot.
-- Safe to run more than once. No existing order is changed.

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
  req0 jsonb;
  first_at timestamptz;
  wash_at timestamptz;
begin
  select * into s from public.subscriptions where id = p_subscription;
  if not found or s.status::text <> 'active' then return 0; end if;
  if exists (select 1 from public.employee_tasks where subscription_id = s.id) then return 0; end if;
  select * into pk from public.packages where id = s.package_id;
  select * into pr from public.profiles where id = s.customer_id;
  n := greatest(coalesce(s.total_washes, 0) - coalesce(s.used_washes, 0), 0);
  if n = 0 then return 0; end if;

  -- The customer's chosen first-wash slot, when the request has one.
  if s.request_id is not null then
    select sr.requested_washes -> 0 into req0 from public.subscription_requests sr where sr.id = s.request_id;
    if req0 is not null then
      begin
        if (req0 ? 'date') and (req0 ? 'time') then
          first_at := ((req0 ->> 'date') || ' ' || (req0 ->> 'time'))::timestamp at time zone 'Africa/Cairo';
        elsif req0 ? 'scheduled_at' then
          first_at := (req0 ->> 'scheduled_at')::timestamptz;
        end if;
      exception when others then
        first_at := null;
      end;
    end if;
  end if;

  first_day := s.start_date + case when (s.end_date - s.start_date) >= 6 then 3 else 1 end;
  if first_at is not null then
    first_day := (first_at at time zone 'Africa/Cairo')::date;
  end if;
  if first_day > s.end_date then first_day := s.start_date; end if;
  step := case when n > 1 then greatest(floor((s.end_date - first_day)::numeric / (n - 1))::integer, 1) else 0 end;
  for i in 1..n loop
    d := first_day + (i - 1) * step;
    if i = 1 and first_at is not null then
      wash_at := first_at;
    else
      wash_at := ((d::text || ' 10:00:00')::timestamp at time zone 'Africa/Cairo');
    end if;
    insert into public.employee_tasks(
      title, wash_type, employee_id, subscription_id, customer_name, customer_phone, customer_email,
      package_name, total_washes, used_washes, remaining_washes, location_text, latitude, longitude,
      scheduled_at, status, created_by, serial_number)
    values (
      coalesce(pk.title_ar, pk.title_en, 'باقة') || ' - ' || i || '/' || n, 'car_wash', null, s.id,
      coalesce(pr.full_name, ''), pr.phone, pr.email,
      coalesce(pk.title_ar, pk.title_en), s.total_washes, s.used_washes, n - i + 1,
      coalesce(s.service_address, ''), s.service_latitude, s.service_longitude,
      wash_at, 'pending',
      coalesce(auth.uid(), s.customer_id), 'SUB-' || upper(left(s.id::text, 6)) || '-' || i);
    made := made + 1;
  end loop;
  return made;
end;
$$;
revoke all on function public.create_subscription_wash_orders(uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';

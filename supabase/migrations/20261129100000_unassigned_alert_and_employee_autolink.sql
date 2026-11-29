-- Stage 6c. Safe to run more than once. Nothing existing is changed or deleted.
-- 1) Alert to the admin when an order has NO employee and its execution time is within 15 minutes (or already passed). Sent once per order.
-- 2) When someone signs up with the email of an employee the admin already added, link them automatically.

create or replace function public.notify_unassigned_orders()
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications(customer_id, title, message, is_read)
  select null, 'أوردر بدون موظف',
         'الأوردر ' || coalesce(t.serial_number, t.id::text) || E'\n' ||
         'العميل: ' || coalesce(nullif(t.customer_name, ''), 'غير معروف') || E'\n' ||
         'الموعد: ' || to_char(t.scheduled_at at time zone 'Africa/Cairo', 'YYYY-MM-DD HH24:MI') || E'\n' ||
         'لم يتم تعيين موظف له.',
         false
  from public.employee_tasks t
  where t.employee_id is null
    and t.scheduled_at is not null
    and t.status = 'pending'
    and t.scheduled_at <= now() + interval '15 minutes'
    and t.scheduled_at >= now() - interval '1 day'
    and not exists (
      select 1 from public.notifications n
      where n.customer_id is null and n.title = 'أوردر بدون موظف'
        and n.message like 'الأوردر ' || coalesce(t.serial_number, t.id::text) || E'\n%'
    );
end;
$$;
revoke execute on function public.notify_unassigned_orders() from public, anon, authenticated;

do $$ begin perform cron.unschedule(jobid) from cron.job where jobname = 'tapwash-unassigned-orders-alert'; exception when others then null; end $$;
select cron.schedule('tapwash-unassigned-orders-alert', '*/5 * * * *', 'select public.notify_unassigned_orders();');

create or replace function public.link_employee_on_signup()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email is not null then
    update public.employees set email = email
    where user_id is null and lower(email) = lower(new.email);
  end if;
  return new;
end;
$$;
revoke execute on function public.link_employee_on_signup() from public, anon, authenticated;

drop trigger if exists link_employee_on_signup on public.profiles;
create trigger link_employee_on_signup
after insert on public.profiles
for each row execute function public.link_employee_on_signup();

-- One-time: link employees whose account already exists but was never linked.
update public.employees set email = email where user_id is null and email is not null;
notify pgrst, 'reload schema';

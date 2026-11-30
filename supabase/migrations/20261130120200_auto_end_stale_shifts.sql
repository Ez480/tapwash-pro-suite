-- Bug fix 8: a shift left open from a previous day ends automatically.
-- Every 15 minutes, any open shift whose start day (Cairo time) is before today
-- is closed at 23:59:59 of the day it started (Cairo time).
-- Safe to run more than once. No existing row is changed or deleted except
-- old shifts that were never ended (they only get their ended_at filled).

create or replace function public.auto_end_stale_shifts()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.employee_shifts
     set ended_at = ((((started_at at time zone 'Africa/Cairo')::date + 1)::text || ' 00:00:00')::timestamp at time zone 'Africa/Cairo') - interval '1 second'
   where ended_at is null
     and (started_at at time zone 'Africa/Cairo')::date < (now() at time zone 'Africa/Cairo')::date;
end;
$$;
revoke execute on function public.auto_end_stale_shifts() from public, anon, authenticated;

do $$ begin perform cron.unschedule(jobid) from cron.job where jobname = 'tapwash-auto-end-stale-shifts'; exception when others then null; end $$;
select cron.schedule('tapwash-auto-end-stale-shifts', '*/15 * * * *', 'select public.auto_end_stale_shifts();');

notify pgrst, 'reload schema';

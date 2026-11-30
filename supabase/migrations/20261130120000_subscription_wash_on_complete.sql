-- Bug fix 2: completing a subscription order now counts a wash from the package.
-- When an employee task linked to a subscription becomes "completed":
--   one wash is recorded (washes row) and the subscription's used_washes goes up by 1.
--   the order's own used/remaining wash counters follow.
-- It runs once per order: only when the status changes TO completed from another status.
-- Safe to run more than once. No existing row is changed or deleted.

create or replace function public.count_wash_on_task_complete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'completed'
     and old.status is distinct from 'completed'
     and new.subscription_id is not null then
    if new.customer_id is not null then
      insert into public.washes(customer_id, subscription_id)
      values (new.customer_id, new.subscription_id);
    end if;
    update public.subscriptions
       set used_washes = coalesce(used_washes, 0) + 1
     where id = new.subscription_id;
    new.used_washes := coalesce(new.used_washes, 0) + 1;
    new.remaining_washes := greatest(coalesce(new.remaining_washes, 1) - 1, 0);
  end if;
  return new;
end;
$$;
revoke all on function public.count_wash_on_task_complete() from public, anon, authenticated;

drop trigger if exists count_wash_on_task_complete on public.employee_tasks;
create trigger count_wash_on_task_complete
before update of status on public.employee_tasks
for each row execute function public.count_wash_on_task_complete();

notify pgrst, 'reload schema';

-- Stage 4: payments. Safe to run more than once. No existing row is deleted or changed.
-- 1) A payment reference can be used once (cancelled payments do not count).
-- 2) A rejected manual payment puts the order on hold. Paid releases it. Both are logged in order_events.
-- The customer is already notified on rejected / paid by notify_booking_payment_status.

do $$
begin
  if exists (
    select 1 from public.payments
    where reference is not null and btrim(reference) <> '' and status <> 'cancelled'
    group by lower(btrim(reference)) having count(*) > 1
  ) then
    raise notice 'Duplicate payment references already exist: unique index NOT created. Review them in the Payments page.';
  else
    create unique index if not exists payments_reference_unique
      on public.payments (lower(btrim(reference)))
      where reference is not null and btrim(reference) <> '' and status <> 'cancelled';
  end if;
end $$;

alter table public.employee_tasks add column if not exists payment_hold boolean not null default false;

create or replace function public.guard_payment_hold()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.payment_hold
     and new.status in ('accepted', 'in_progress', 'completed')
     and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    raise exception 'order is on payment hold and cannot be %', new.status;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_payment_hold on public.employee_tasks;
create trigger guard_payment_hold
before insert or update of status on public.employee_tasks
for each row execute function public.guard_payment_hold();

create or replace function public.sync_payment_hold()
returns trigger language plpgsql security definer set search_path = public as $$
declare t record;
begin
  if new.payment_status is not distinct from old.payment_status then return new; end if;
  if new.payment_status = 'rejected' then
    for t in update public.employee_tasks set payment_hold = true
             where booking_request_id = new.id and payment_hold = false
               and status not in ('completed', 'cancelled')
             returning id loop
      insert into public.order_events(task_id, action, to_value, actor, note)
      values (t.id, 'payment_hold', 'on', auth.uid(), 'payment rejected');
    end loop;
  elsif new.payment_status in ('paid', 'unpaid', 'awaiting_proof') and old.payment_status = 'rejected' then
    for t in update public.employee_tasks set payment_hold = false
             where booking_request_id = new.id and payment_hold = true
             returning id loop
      insert into public.order_events(task_id, action, to_value, actor, note)
      values (t.id, 'payment_hold', 'off', auth.uid(), 'payment ' || new.payment_status);
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists sync_payment_hold on public.booking_requests;
create trigger sync_payment_hold
after update of payment_status on public.booking_requests
for each row execute function public.sync_payment_hold();

revoke execute on function public.sync_payment_hold() from public, anon, authenticated;
revoke execute on function public.guard_payment_hold() from public, anon, authenticated;
notify pgrst, 'reload schema';

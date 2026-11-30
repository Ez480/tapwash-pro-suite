-- Bug fix 7: stop duplicate notifications.
-- Before any notification is saved, skip it when an identical one (same recipient,
-- same title, same message) was already saved in the last 5 minutes.
-- Safe to run more than once. No existing row is changed or deleted.

create or replace function public.dedupe_notifications()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.notifications n
    where n.customer_id is not distinct from new.customer_id
      and n.title = new.title
      and n.message = new.message
      and n.created_at > now() - interval '5 minutes'
  ) then
    return null;
  end if;
  return new;
end;
$$;
revoke all on function public.dedupe_notifications() from public, anon, authenticated;

drop trigger if exists dedupe_notifications on public.notifications;
create trigger dedupe_notifications
before insert on public.notifications
for each row execute function public.dedupe_notifications();

notify pgrst, 'reload schema';

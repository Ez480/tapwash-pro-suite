-- Stage 6b: cash handover. Safe to run more than once. Nothing existing is changed or deleted.
-- Cash collected by an employee = collection_amount of his COMPLETED cash orders (online-paid orders are not counted).
-- Handed over = rows in cash_handovers. Balance = collected - handed over. Admin only.

create table if not exists public.cash_handovers (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  note text,
  received_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists cash_handovers_employee_idx on public.cash_handovers(employee_id, created_at desc);

alter table public.cash_handovers enable row level security;
revoke all on public.cash_handovers from anon, authenticated;
grant select on public.cash_handovers to authenticated;
drop policy if exists cash_handovers_admin_select on public.cash_handovers;
create policy cash_handovers_admin_select on public.cash_handovers
  for select to authenticated using (public.has_role((select auth.uid()), 'admin'::app_role));

create or replace function public.cash_handover_summary()
returns table(employee_id uuid, employee_name text, collected numeric, handed_over numeric, balance numeric, cash_orders integer, online_orders integer, last_handover timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then raise exception 'admin only'; end if;
  return query
  select p.id, coalesce(p.full_name, p.email, p.id::text),
         coalesce(c.collected, 0), coalesce(h.handed, 0), coalesce(c.collected, 0) - coalesce(h.handed, 0),
         coalesce(c.cash_n, 0)::integer, coalesce(c.online_n, 0)::integer, h.last_at
  from public.profiles p
  left join (
    select t.employee_id as eid,
           sum(case when lower(coalesce(t.payment_method, 'cash')) = 'cash' then coalesce(t.collection_amount, 0) else 0 end) as collected,
           count(*) filter (where lower(coalesce(t.payment_method, 'cash')) = 'cash') as cash_n,
           count(*) filter (where lower(coalesce(t.payment_method, 'cash')) <> 'cash') as online_n
    from public.employee_tasks t
    where t.status = 'completed' and t.employee_id is not null
    group by t.employee_id
  ) c on c.eid = p.id
  left join (
    select ch.employee_id as eid, sum(ch.amount) as handed, max(ch.created_at) as last_at
    from public.cash_handovers ch group by ch.employee_id
  ) h on h.eid = p.id
  where c.eid is not null or h.eid is not null
  order by 5 desc;
end;
$$;

create or replace function public.record_cash_handover(p_employee uuid, p_amount numeric, p_note text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare bal numeric;
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then raise exception 'admin only'; end if;
  if p_amount is null or p_amount <= 0 then return 'bad_amount'; end if;
  select s.balance into bal from public.cash_handover_summary() s where s.employee_id = p_employee;
  if bal is null then return 'no_cash'; end if;
  if p_amount > bal then return 'more_than_balance'; end if;
  insert into public.cash_handovers(employee_id, amount, note, received_by) values (p_employee, p_amount, nullif(btrim(p_note), ''), auth.uid());
  return 'ok';
end;
$$;

revoke execute on function public.cash_handover_summary() from public, anon;
revoke execute on function public.record_cash_handover(uuid, numeric, text) from public, anon;
grant execute on function public.cash_handover_summary() to authenticated;
grant execute on function public.record_cash_handover(uuid, numeric, text) to authenticated;
notify pgrst, 'reload schema';

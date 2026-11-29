-- Stage 7a: admin edits price and order data. Every change is logged in order_events.
-- Adds one function. No table, column or policy is changed. Safe to run more than once.

create or replace function public.edit_order(p_task uuid, p_fields jsonb)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.employee_tasks%rowtype;
  k text;
  newv text;
  oldv text;
  changed integer := 0;
  allowed text[] := array['collection_amount','location_text','notes','car_brand','car_model','car_color','plate_number'];
begin
  if not public.has_role(auth.uid(), 'admin'::app_role) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into t from public.employee_tasks where id = p_task for update;
  if not found then return 'not_found'; end if;

  for k in select jsonb_object_keys(coalesce(p_fields, '{}'::jsonb)) loop
    if not (k = any(allowed)) then
      raise exception 'field not editable: %', k;
    end if;
    newv := nullif(trim(p_fields ->> k), '');
    oldv := nullif(trim(to_jsonb(t) ->> k), '');
    if k = 'collection_amount' then
      if newv is null then newv := '0'; end if;
      if newv !~ '^[0-9]+(\.[0-9]+)?$' then return 'bad_amount'; end if;
      if oldv is null then oldv := '0'; end if;
      if newv::numeric = oldv::numeric then continue; end if;
      update public.employee_tasks set collection_amount = newv::numeric, updated_at = now() where id = p_task;
    else
      if newv is not distinct from oldv then continue; end if;
      if k = 'location_text' then
        update public.employee_tasks set location_text = coalesce(newv, ''), updated_at = now() where id = p_task;
      elsif k = 'notes' then
        update public.employee_tasks set notes = newv, updated_at = now() where id = p_task;
      elsif k = 'car_brand' then
        update public.employee_tasks set car_brand = newv, updated_at = now() where id = p_task;
      elsif k = 'car_model' then
        update public.employee_tasks set car_model = newv, updated_at = now() where id = p_task;
      elsif k = 'car_color' then
        update public.employee_tasks set car_color = newv, updated_at = now() where id = p_task;
      elsif k = 'plate_number' then
        update public.employee_tasks set plate_number = newv, updated_at = now() where id = p_task;
      end if;
    end if;
    insert into public.order_events(task_id, action, from_value, to_value, actor, note)
    values (p_task, 'edited', oldv, newv, auth.uid(), k);
    changed := changed + 1;
  end loop;

  if changed = 0 then return 'no_change'; end if;
  return 'ok';
end;
$$;
revoke all on function public.edit_order(uuid, jsonb) from public, anon;
grant execute on function public.edit_order(uuid, jsonb) to authenticated;

create or replace function public.assign_voucher_passengers(
  p_voucher_id uuid,
  p_passenger_ids uuid[]
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_booking_id uuid;
  v_guest_count integer;
  v_assigned_count integer;
  v_added integer;
  v_input_count integer;
  v_unique_count integer;
begin
  if auth.uid() is null or private.crm_role() not in ('admin','staff') then
    raise exception 'Only active Admin or Staff can assign passengers' using errcode = '42501';
  end if;
  if p_voucher_id is null or p_passenger_ids is null or cardinality(p_passenger_ids) = 0 then
    raise exception 'Choose a voucher and at least one passenger';
  end if;
  select count(*), count(distinct x) into v_input_count, v_unique_count
    from unnest(p_passenger_ids) as x;
  if v_input_count <> v_unique_count or array_position(p_passenger_ids, null) is not null then
    raise exception 'Passenger selection contains duplicates or empty values';
  end if;
  select v.booking_id, v.guest_count into v_booking_id, v_guest_count
    from public.vouchers v where v.id = p_voucher_id for update;
  if not found then raise exception 'Voucher not found'; end if;
  if exists (
    select 1 from unnest(p_passenger_ids) as selected(id)
    left join public.booking_passengers bp on bp.id = selected.id
    where bp.id is null or (v_booking_id is not null and bp.booking_id <> v_booking_id)
  ) then
    raise exception 'Every passenger must belong to the booking linked to this voucher';
  end if;
  if exists (
    select 1 from public.voucher_passengers vp
    where vp.voucher_id = p_voucher_id and vp.passenger_id = any(p_passenger_ids)
  ) then
    raise exception 'One or more selected passengers are already assigned to this voucher';
  end if;
  select count(*) into v_assigned_count from public.voucher_passengers vp where vp.voucher_id = p_voucher_id;
  if v_assigned_count + v_input_count > v_guest_count then
    raise exception 'Voucher guest capacity exceeded. Remaining places: %', greatest(v_guest_count - v_assigned_count, 0);
  end if;
  insert into public.voucher_passengers(voucher_id, passenger_id, assigned_by)
  select p_voucher_id, selected.id, auth.uid() from unnest(p_passenger_ids) as selected(id);
  get diagnostics v_added = row_count;
  return v_added;
end;
$function$;

create or replace function private.guard_voucher_passenger_assignment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_booking_id uuid;
  v_guest_count integer;
  v_assigned_count integer;
  v_passenger_booking_id uuid;
begin
  if auth.uid() is null or private.crm_role() not in ('admin','staff') then
    raise exception 'Only active Admin or Staff can assign passengers' using errcode = '42501';
  end if;
  select v.booking_id, v.guest_count into v_booking_id, v_guest_count
    from public.vouchers v where v.id = new.voucher_id for update;
  if not found then raise exception 'Voucher not found'; end if;
  select bp.booking_id into v_passenger_booking_id from public.booking_passengers bp where bp.id = new.passenger_id;
  if not found then raise exception 'Passenger not found'; end if;
  if v_booking_id is not null and v_passenger_booking_id <> v_booking_id then
    raise exception 'Passenger does not belong to the booking linked to this voucher';
  end if;
  select count(*) into v_assigned_count from public.voucher_passengers vp where vp.voucher_id = new.voucher_id;
  if v_assigned_count >= v_guest_count then raise exception 'Voucher guest capacity exceeded'; end if;
  if new.assigned_by is not null and new.assigned_by <> auth.uid() then
    raise exception 'Assigned-by user must match the signed-in user' using errcode = '42501';
  end if;
  new.assigned_by := auth.uid();
  return new;
end;
$function$;

drop trigger if exists guard_voucher_passenger_assignment on public.voucher_passengers;
create trigger guard_voucher_passenger_assignment
before insert on public.voucher_passengers
for each row execute function private.guard_voucher_passenger_assignment();

revoke all on function public.assign_voucher_passengers(uuid, uuid[]) from public, anon;
grant execute on function public.assign_voucher_passengers(uuid, uuid[]) to authenticated;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values
  ('meeqan-brand-assets', 'meeqan-brand-assets', true, 5242880, array['image/png','image/jpeg','image/webp']),
  ('meeqan-private-documents', 'meeqan-private-documents', false, 10485760, array['application/pdf','image/png','image/jpeg','image/webp']);

create policy "meeqan_brand_admin_read" on storage.objects
for select to authenticated using (bucket_id = 'meeqan-brand-assets' and private.crm_role() = 'admin');
create policy "meeqan_brand_admin_insert" on storage.objects
for insert to authenticated with check (bucket_id = 'meeqan-brand-assets' and private.crm_role() = 'admin');
create policy "meeqan_brand_admin_update" on storage.objects
for update to authenticated using (bucket_id = 'meeqan-brand-assets' and private.crm_role() = 'admin')
with check (bucket_id = 'meeqan-brand-assets' and private.crm_role() = 'admin');
create policy "meeqan_brand_admin_delete" on storage.objects
for delete to authenticated using (bucket_id = 'meeqan-brand-assets' and private.crm_role() = 'admin');

create policy "meeqan_private_docs_read" on storage.objects
for select to authenticated using (bucket_id = 'meeqan-private-documents' and private.crm_role() in ('admin','staff'));
create policy "meeqan_private_docs_insert" on storage.objects
for insert to authenticated with check (bucket_id = 'meeqan-private-documents' and private.crm_role() in ('admin','staff'));
create policy "meeqan_private_docs_update" on storage.objects
for update to authenticated using (bucket_id = 'meeqan-private-documents' and private.crm_role() in ('admin','staff'))
with check (bucket_id = 'meeqan-private-documents' and private.crm_role() in ('admin','staff'));
create policy "meeqan_private_docs_delete" on storage.objects
for delete to authenticated using (bucket_id = 'meeqan-private-documents' and private.crm_role() in ('admin','staff'));

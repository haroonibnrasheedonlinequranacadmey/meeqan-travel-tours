alter table public.vouchers
  add column if not exists assigned_guest_count integer not null default 0;

update public.vouchers v
set assigned_guest_count = (
  select count(*)::integer from public.voucher_passengers vp where vp.voucher_id = v.id
);

alter table public.vouchers
  drop constraint if exists vouchers_assigned_guest_count_check;
alter table public.vouchers
  add constraint vouchers_assigned_guest_count_check
  check (assigned_guest_count >= 0 and assigned_guest_count <= guest_count);

create or replace function private.guard_voucher_passenger_assignment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_booking_id uuid;
  v_passenger_booking_id uuid;
begin
  if auth.uid() is null or private.crm_role() not in ('admin','staff') then
    raise exception 'Only active Admin or Staff can assign passengers' using errcode = '42501';
  end if;
  select bp.booking_id into v_passenger_booking_id
    from public.booking_passengers bp where bp.id = new.passenger_id;
  if not found then raise exception 'Passenger not found'; end if;
  update public.vouchers v
     set assigned_guest_count = v.assigned_guest_count + 1
   where v.id = new.voucher_id and v.assigned_guest_count < v.guest_count
   returning v.booking_id into v_booking_id;
  if not found then
    if not exists(select 1 from public.vouchers v where v.id = new.voucher_id) then
      raise exception 'Voucher not found';
    end if;
    raise exception 'Voucher guest capacity exceeded';
  end if;
  if v_booking_id is not null and v_passenger_booking_id <> v_booking_id then
    raise exception 'Passenger does not belong to the booking linked to this voucher';
  end if;
  if new.assigned_by is not null and new.assigned_by <> auth.uid() then
    raise exception 'Assigned-by user must match the signed-in user' using errcode = '42501';
  end if;
  new.assigned_by := auth.uid();
  return new;
end;
$function$;

create or replace function private.release_voucher_passenger_capacity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  update public.vouchers
     set assigned_guest_count = greatest(assigned_guest_count - 1, 0)
   where id = old.voucher_id;
  return old;
end;
$function$;

create or replace function private.prevent_voucher_passenger_reassignment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if new.voucher_id <> old.voucher_id or new.passenger_id <> old.passenger_id then
    raise exception 'Voucher passenger assignments cannot be edited; delete and reassign instead';
  end if;
  return new;
end;
$function$;

drop trigger if exists guard_voucher_passenger_assignment on public.voucher_passengers;
create trigger guard_voucher_passenger_assignment
before insert on public.voucher_passengers
for each row execute function private.guard_voucher_passenger_assignment();

drop trigger if exists release_voucher_passenger_capacity on public.voucher_passengers;
create trigger release_voucher_passenger_capacity
after delete on public.voucher_passengers
for each row execute function private.release_voucher_passenger_capacity();

drop trigger if exists prevent_voucher_passenger_reassignment on public.voucher_passengers;
create trigger prevent_voucher_passenger_reassignment
before update on public.voucher_passengers
for each row execute function private.prevent_voucher_passenger_reassignment();

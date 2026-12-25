-- Meeqan Travel Operations Foundation (additive; preserves existing data)
create table if not exists public.booking_passengers (
 id uuid primary key default gen_random_uuid(), booking_id uuid not null references public.bookings(id) on delete cascade,
 customer_id uuid references public.customers(id) on delete set null, passenger_type text not null default 'mutamer',
 full_name text not null, passport_name text, passport_number text, passport_expiry date, date_of_birth date,
 gender text, nationality text, phone text, room_group text, family_head boolean not null default false,
 visa_status text not null default 'pending' check(visa_status in ('pending','submitted','approved','rejected','not_required')),
 travel_status text not null default 'planned' check(travel_status in ('planned','arrived','checked_in','departed','cancelled')),
 notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists booking_passengers_booking_idx on public.booking_passengers(booking_id);
create table if not exists public.voucher_accommodation_segments (
 id uuid primary key default gen_random_uuid(), voucher_id uuid not null references public.vouchers(id) on delete cascade,
 hotel_id uuid references public.hotels(id) on delete set null, city text not null, hotel_name text not null,
 check_in date, check_out date, room_type text, rooms integer not null default 1 check(rooms>0),
 guests integer not null default 1 check(guests>0), meal_plan text, supplier_reference text,
 amount numeric(14,2) not null default 0 check(amount>=0), currency text not null default 'SAR',
 segment_order integer not null default 1, notes text,
 created_at timestamptz not null default now(), check(check_out is null or check_in is null or check_out>=check_in)
);
create index if not exists voucher_accommodation_segments_voucher_idx on public.voucher_accommodation_segments(voucher_id,segment_order);
create table if not exists public.voucher_transport_segments (
 id uuid primary key default gen_random_uuid(), voucher_id uuid not null references public.vouchers(id) on delete cascade,
 supplier_id uuid references public.suppliers(id) on delete set null, service_date date, pickup_at timestamptz,
 pickup_location text not null, dropoff_location text not null, vehicle_type text, vehicle_number text,
 driver_name text, driver_phone text, passengers integer not null default 1 check(passengers>0),
 amount numeric(14,2) not null default 0 check(amount>=0), currency text not null default 'SAR',
 segment_order integer not null default 1, status text not null default 'planned' check(status in ('planned','confirmed','completed','cancelled')),
 notes text, created_at timestamptz not null default now()
);
create index if not exists voucher_transport_segments_voucher_idx on public.voucher_transport_segments(voucher_id,segment_order);
create table if not exists public.voucher_passengers (
 voucher_id uuid not null references public.vouchers(id) on delete cascade,
 passenger_id uuid not null references public.booking_passengers(id) on delete cascade,
 assigned_at timestamptz not null default now(), assigned_by uuid references auth.users(id) on delete set null,
 primary key(voucher_id,passenger_id)
);
create table if not exists public.mutamer_transfer_history (
 id uuid primary key default gen_random_uuid(), passenger_id uuid not null references public.booking_passengers(id) on delete restrict,
 from_booking_id uuid not null references public.bookings(id) on delete restrict,
 to_booking_id uuid not null references public.bookings(id) on delete restrict,
 reason text, transferred_by uuid references auth.users(id) on delete set null, transferred_at timestamptz not null default now(),
 check(from_booking_id<>to_booking_id)
);
create index if not exists mutamer_transfer_passenger_idx on public.mutamer_transfer_history(passenger_id,transferred_at desc);
create table if not exists public.hotel_room_allocations (
 id uuid primary key default gen_random_uuid(), hotel_id uuid not null references public.hotels(id) on delete restrict,
 booking_id uuid references public.bookings(id) on delete set null, voucher_id uuid references public.vouchers(id) on delete set null,
 passenger_id uuid references public.booking_passengers(id) on delete set null, room_type text not null, room_number text,
 check_in date not null, check_out date not null, guests integer not null default 1 check(guests>0),
 status text not null default 'reserved' check(status in ('reserved','checked_in','checked_out','cancelled')),
 supplier_reference text, amount numeric(14,2) not null default 0 check(amount>=0), currency text not null default 'SAR',
 notes text, created_at timestamptz not null default now(), check(check_out>check_in)
);
create index if not exists hotel_room_allocations_hotel_dates_idx on public.hotel_room_allocations(hotel_id,check_in,check_out);
create table if not exists public.travel_checkpoints (
 id uuid primary key default gen_random_uuid(), booking_id uuid not null references public.bookings(id) on delete cascade,
 passenger_id uuid references public.booking_passengers(id) on delete set null,
 checkpoint_type text not null check(checkpoint_type in ('arrival','departure','makkah_checkin','makkah_checkout','madinah_checkin','madinah_checkout','airport_pickup','airport_dropoff')),
 checkpoint_at timestamptz not null, location text, flight_number text, transport_reference text,
 status text not null default 'planned' check(status in ('planned','confirmed','completed','missed','cancelled')),
 notes text, recorded_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create index if not exists travel_checkpoints_booking_idx on public.travel_checkpoints(booking_id,checkpoint_at);
create table if not exists public.travel_advances (
 id uuid primary key default gen_random_uuid(),
 advance_number text not null unique default ('ADV-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
 booking_id uuid references public.bookings(id) on delete set null, supplier_id uuid references public.suppliers(id) on delete set null,
 passenger_id uuid references public.booking_passengers(id) on delete set null,
 advance_type text not null default 'supplier' check(advance_type in ('supplier','staff','mutamer','other')),
 recipient_name text not null, amount numeric(14,2) not null check(amount>0), currency text not null default 'PKR',
 advance_date date not null default current_date, due_date date,
 status text not null default 'pending' check(status in ('pending','approved','paid','settled','cancelled')),
 payment_reference text, notes text, created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create index if not exists travel_advances_booking_idx on public.travel_advances(booking_id,advance_date desc);
do $$ declare t text; begin
 foreach t in array array['booking_passengers','voucher_accommodation_segments','voucher_transport_segments','voucher_passengers','mutamer_transfer_history','hotel_room_allocations','travel_checkpoints','travel_advances'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists %I on public.%I',t||'_read_active_crm',t);
  execute format('create policy %I on public.%I for select to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in (''admin'',''staff'',''accounts'')))',t||'_read_active_crm',t);
  execute format('drop policy if exists %I on public.%I',t||'_write_operations',t);
  execute format('drop policy if exists %I on public.%I',t||'_insert_operations',t);
  execute format('drop policy if exists %I on public.%I',t||'_update_operations',t);
  execute format('drop policy if exists %I on public.%I',t||'_delete_admin',t);
  execute format('create policy %I on public.%I for insert to authenticated with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in (''admin'',''staff'')))',t||'_insert_operations',t);
  execute format('create policy %I on public.%I for update to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in (''admin'',''staff''))) with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in (''admin'',''staff'')))',t||'_update_operations',t);
  execute format('create policy %I on public.%I for delete to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role=''admin''))',t||'_delete_admin',t);
 end loop;
end $$;
drop policy if exists booking_passengers_read_active_crm on public.booking_passengers;
create policy booking_passengers_read_staff_only on public.booking_passengers for select to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff')));
create index if not exists booking_passengers_customer_idx on public.booking_passengers(customer_id);
create index if not exists voucher_transport_segments_supplier_idx on public.voucher_transport_segments(supplier_id);
create index if not exists voucher_passengers_passenger_idx on public.voucher_passengers(passenger_id);
create index if not exists voucher_passengers_assigned_by_idx on public.voucher_passengers(assigned_by);
create index if not exists mutamer_transfer_from_booking_idx on public.mutamer_transfer_history(from_booking_id);
create index if not exists mutamer_transfer_to_booking_idx on public.mutamer_transfer_history(to_booking_id);
create index if not exists mutamer_transfer_actor_idx on public.mutamer_transfer_history(transferred_by);
create index if not exists hotel_room_allocations_booking_idx on public.hotel_room_allocations(booking_id);
create index if not exists hotel_room_allocations_voucher_idx on public.hotel_room_allocations(voucher_id);
create index if not exists hotel_room_allocations_passenger_idx on public.hotel_room_allocations(passenger_id);
create index if not exists travel_checkpoints_passenger_idx on public.travel_checkpoints(passenger_id);
create index if not exists travel_checkpoints_actor_idx on public.travel_checkpoints(recorded_by);
create index if not exists travel_advances_supplier_idx on public.travel_advances(supplier_id);
create index if not exists travel_advances_passenger_idx on public.travel_advances(passenger_id);
create index if not exists travel_advances_actor_idx on public.travel_advances(created_by);
create index if not exists voucher_accommodation_segments_hotel_idx on public.voucher_accommodation_segments(hotel_id);
grant select,insert,update,delete on public.booking_passengers,public.voucher_accommodation_segments,public.voucher_transport_segments,public.voucher_passengers,public.mutamer_transfer_history,public.hotel_room_allocations,public.travel_checkpoints,public.travel_advances to authenticated;
create or replace function public.transfer_booking_passenger(p_passenger_id uuid,p_to_booking_id uuid,p_reason text default null)
returns void language plpgsql security invoker set search_path=public as $$
declare old_booking uuid;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and active=true and role in ('admin','staff')) then
  raise exception 'You are not allowed to transfer passengers';
 end if;
 select booking_id into old_booking from public.booking_passengers where id=p_passenger_id for update;
 if old_booking is null then raise exception 'Passenger not found'; end if;
 if old_booking=p_to_booking_id then raise exception 'Passenger is already in this booking'; end if;
 if not exists(select 1 from public.bookings where id=p_to_booking_id) then raise exception 'Target booking not found'; end if;
 update public.booking_passengers set booking_id=p_to_booking_id,updated_at=now() where id=p_passenger_id;
 insert into public.mutamer_transfer_history(passenger_id,from_booking_id,to_booking_id,reason,transferred_by)
 values(p_passenger_id,old_booking,p_to_booking_id,p_reason,auth.uid());
end $$;
revoke all on function public.transfer_booking_passenger(uuid,uuid,text) from public,anon;
grant execute on function public.transfer_booking_passenger(uuid,uuid,text) to authenticated;

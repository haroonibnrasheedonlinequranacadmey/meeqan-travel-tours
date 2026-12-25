alter table public.hotel_room_allocations add column if not exists rooms integer not null default 1 check(rooms>0);
create or replace function public.reserve_hotel_rooms(p_hotel_id uuid,p_booking_id uuid,p_voucher_id uuid,p_passenger_id uuid,p_room_type text,p_room_number text,p_check_in date,p_check_out date,p_guests integer,p_rooms integer,p_amount numeric,p_currency text,p_status text)
returns uuid language plpgsql security invoker set search_path=public as $$
declare capacity integer; occupied integer; new_id uuid;
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and active=true and role in ('admin','staff')) then raise exception 'Not allowed'; end if;
 if p_check_out<=p_check_in then raise exception 'Check-out must be after check-in'; end if;
 if p_rooms<1 or p_guests<1 then raise exception 'Rooms and guests must be positive'; end if;
 perform pg_advisory_xact_lock(hashtext(p_hotel_id::text||':'||lower(trim(p_room_type))));
 select total_rooms into capacity from public.hotel_room_inventory where hotel_id=p_hotel_id and lower(trim(room_type))=lower(trim(p_room_type)) and active=true for update;
 if capacity is null then raise exception 'Add active room inventory for this hotel and room type first'; end if;
 select coalesce(sum(rooms),0)::integer into occupied from public.hotel_room_allocations where hotel_id=p_hotel_id and lower(trim(room_type))=lower(trim(p_room_type)) and status in ('reserved','checked_in') and check_in<p_check_out and check_out>p_check_in;
 if occupied+p_rooms>capacity then raise exception 'Not enough rooms available for these dates. Available: %',greatest(capacity-occupied,0); end if;
 insert into public.hotel_room_allocations(hotel_id,booking_id,voucher_id,passenger_id,room_type,room_number,check_in,check_out,guests,rooms,amount,currency,status)
 values(p_hotel_id,p_booking_id,p_voucher_id,p_passenger_id,p_room_type,nullif(p_room_number,''),p_check_in,p_check_out,p_guests,p_rooms,p_amount,p_currency,p_status) returning id into new_id;
 return new_id;
end $$;
revoke all on function public.reserve_hotel_rooms(uuid,uuid,uuid,uuid,text,text,date,date,integer,integer,numeric,text,text) from public,anon;
grant execute on function public.reserve_hotel_rooms(uuid,uuid,uuid,uuid,text,text,date,date,integer,integer,numeric,text,text) to authenticated;
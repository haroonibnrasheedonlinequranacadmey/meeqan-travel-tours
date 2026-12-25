create or replace function private.enforce_active_pilgrim_booking()
returns trigger
language plpgsql
set search_path=''
as $$
begin
 if new.status='active' then
  if new.booking_id is null then
   raise exception 'An active pilgrim portal account must be linked to a booking.';
  end if;
  if new.expires_at is null or new.expires_at<=now() then
   raise exception 'An active pilgrim portal account must have a future expiry date.';
  end if;
 end if;
 return new;
end;
$$;
drop trigger if exists enforce_active_pilgrim_booking on public.customer_accounts;
create trigger enforce_active_pilgrim_booking
before insert or update of status,booking_id,expires_at
on public.customer_accounts
for each row execute function private.enforce_active_pilgrim_booking();

alter table public.vouchers
  add column if not exists airline text,
  add column if not exists flight_number text,
  add column if not exists departure_time text,
  add column if not exists pickup_time text,
  add column if not exists pickup_location text,
  add column if not exists dropoff_location text,
  add column if not exists hotel_address text,
  add column if not exists room_type text,
  add column if not exists lead_guest_name text,
  add column if not exists service_details jsonb not null default '{}'::jsonb;

create sequence if not exists public.meeqan_voucher_number_seq start with 1;
grant usage, select on sequence public.meeqan_voucher_number_seq to authenticated;

create or replace function public.set_meeqan_voucher_number()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.voucher_number := 'MQN-VCH-' || lpad(nextval('public.meeqan_voucher_number_seq')::text, 6, '0');
    if new.verification_code is null or btrim(new.verification_code) = '' then
      new.verification_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 14));
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists set_meeqan_voucher_number on public.vouchers;
create trigger set_meeqan_voucher_number
before insert or update on public.vouchers
for each row execute function public.set_meeqan_voucher_number();

create unique index if not exists vouchers_voucher_number_uidx on public.vouchers(voucher_number);
create unique index if not exists vouchers_verification_code_uidx on public.vouchers(verification_code);
create index if not exists vouchers_booking_id_idx on public.vouchers(booking_id);
create index if not exists vouchers_customer_id_idx on public.vouchers(customer_id);
create index if not exists vouchers_status_idx on public.vouchers(status);

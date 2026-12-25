drop index if exists public.vouchers_verification_code_uidx;
drop index if exists public.vouchers_voucher_number_uidx;
create or replace function public.set_meeqan_voucher_number()
returns trigger
language plpgsql
set search_path = pg_catalog, public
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
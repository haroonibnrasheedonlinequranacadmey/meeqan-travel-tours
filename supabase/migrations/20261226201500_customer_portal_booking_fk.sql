do $$ begin
 if not exists(select 1 from pg_constraint where conrelid='public.customer_accounts'::regclass and conname='customer_accounts_booking_id_fkey') then
  alter table public.customer_accounts add constraint customer_accounts_booking_id_fkey foreign key (booking_id) references public.bookings(id) on delete set null;
 end if;
end $$;
create index if not exists customer_accounts_booking_id_idx on public.customer_accounts(booking_id);

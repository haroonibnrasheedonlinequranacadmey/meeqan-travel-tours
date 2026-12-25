alter table public.customer_accounts drop constraint if exists customer_accounts_booking_id_fkey;
alter table public.customer_accounts add constraint customer_accounts_booking_id_fkey foreign key (booking_id) references public.bookings(id) on delete restrict;

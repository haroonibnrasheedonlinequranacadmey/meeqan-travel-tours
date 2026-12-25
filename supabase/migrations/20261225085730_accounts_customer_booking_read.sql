-- Accounts users need read-only customer and booking context to reconcile finance records.
drop policy if exists customers_accounts_read on public.customers;
create policy customers_accounts_read on public.customers
for select to authenticated
using ((select private.crm_role()) = 'accounts');

drop policy if exists bookings_accounts_read on public.bookings;
create policy bookings_accounts_read on public.bookings
for select to authenticated
using ((select private.crm_role()) = 'accounts');
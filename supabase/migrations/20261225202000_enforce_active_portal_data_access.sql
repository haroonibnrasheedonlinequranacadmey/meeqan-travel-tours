-- Make portal suspension, completion, archive and expiry revoke every customer data read.
-- Existing Admin/Staff/Accounts policies are left unchanged.
drop policy if exists customers_portal_read_self on public.customers;
create policy customers_portal_read_self on public.customers
for select to authenticated using (exists (
 select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=customers.id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now())
));

drop policy if exists bookings_portal_read_self on public.bookings;
create policy bookings_portal_read_self on public.bookings
for select to authenticated using (exists (
 select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=bookings.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now())
));

drop policy if exists payments_portal_read_self on public.payments;
create policy payments_portal_read_self on public.payments
for select to authenticated using (exists (
 select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=payments.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now())
));

drop policy if exists visa_cases_portal_read_self on public.visa_cases;
create policy visa_cases_portal_read_self on public.visa_cases
for select to authenticated using (exists (
 select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=visa_cases.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now())
));

drop policy if exists flight_requests_portal_read_self on public.flight_requests;
create policy flight_requests_portal_read_self on public.flight_requests
for select to authenticated using (exists (
 select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=flight_requests.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now())
));

drop policy if exists transport_requests_portal_read_self on public.transport_requests;
create policy transport_requests_portal_read_self on public.transport_requests
for select to authenticated using (exists (
 select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=transport_requests.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now())
));

drop policy if exists quotations_portal_read_self on public.quotations;
create policy quotations_portal_read_self on public.quotations
for select to authenticated using (exists (
 select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=quotations.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now())
));

drop policy if exists invoices_portal_read_self on public.invoices;
create policy invoices_portal_read_self on public.invoices
for select to authenticated using (exists (
 select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=invoices.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now())
));

drop policy if exists vouchers_portal_read_final on public.vouchers;
create policy vouchers_portal_read_final on public.vouchers
for select to authenticated using (
 status in ('Final','Confirmed','Used','Expired')
 and exists (
  select 1 from public.customer_accounts ca
  where ca.user_id=(select auth.uid())
  and ca.customer_id=vouchers.customer_id
  and ca.status='active'
  and (ca.expires_at is null or ca.expires_at>now())
 )
);

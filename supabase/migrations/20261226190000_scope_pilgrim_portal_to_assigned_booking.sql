-- Enforce the optional trip assignment at the database boundary.
-- When a portal login is assigned one booking, it can only read that trip's records.
drop policy if exists bookings_portal_read_self on public.bookings;
create policy bookings_portal_read_self on public.bookings for select to authenticated using (
 exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=bookings.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=bookings.id))
);
drop policy if exists vouchers_portal_read_final on public.vouchers;
create policy vouchers_portal_read_final on public.vouchers for select to authenticated using (
 status in ('Final','Confirmed','Used','Expired') and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=vouchers.customer_id and ca.status='active' and (ca.expires_at is null or ca.expires_at>now())
 and (ca.booking_id is null or ca.booking_id=vouchers.booking_id))
);
drop policy if exists invoices_portal_read_self on public.invoices;
create policy invoices_portal_read_self on public.invoices for select to authenticated using (
 exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=invoices.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=invoices.booking_id))
);
drop policy if exists payments_portal_read_self on public.payments;
create policy payments_portal_read_self on public.payments for select to authenticated using (
 exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=payments.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=payments.booking_id))
);
drop policy if exists quotations_portal_read_self on public.quotations;
create policy quotations_portal_read_self on public.quotations for select to authenticated using (
 exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=quotations.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=quotations.booking_id))
);
drop policy if exists visa_cases_portal_read_self on public.visa_cases;
create policy visa_cases_portal_read_self on public.visa_cases for select to authenticated using (
 exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=visa_cases.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=visa_cases.booking_id))
);
drop policy if exists flight_requests_portal_read_self on public.flight_requests;
create policy flight_requests_portal_read_self on public.flight_requests for select to authenticated using (
 exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=flight_requests.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=flight_requests.booking_id))
);
drop policy if exists transport_requests_portal_read_self on public.transport_requests;
create policy transport_requests_portal_read_self on public.transport_requests for select to authenticated using (
 exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=transport_requests.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=transport_requests.booking_id))
);
drop policy if exists pilgrim_submissions_customer_read on public.pilgrim_submissions;
create policy pilgrim_submissions_customer_read on public.pilgrim_submissions for select to authenticated using (
 user_id=(select auth.uid()) and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=pilgrim_submissions.customer_id and ca.status='active' and (ca.expires_at is null or ca.expires_at>now())
 and (ca.booking_id is null or ca.booking_id=pilgrim_submissions.booking_id))
);
drop policy if exists pilgrim_submissions_customer_insert on public.pilgrim_submissions;
create policy pilgrim_submissions_customer_insert on public.pilgrim_submissions for insert to authenticated with check (
 user_id=(select auth.uid()) and status in ('draft','submitted') and exists(select 1 from public.customer_accounts ca
 where ca.user_id=(select auth.uid()) and ca.customer_id=pilgrim_submissions.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=pilgrim_submissions.booking_id))
);
drop policy if exists pilgrim_submissions_customer_update on public.pilgrim_submissions;
create policy pilgrim_submissions_customer_update on public.pilgrim_submissions for update to authenticated
using (user_id=(select auth.uid()) and status in ('draft','correction_requested') and exists(select 1 from public.customer_accounts ca
 where ca.user_id=(select auth.uid()) and ca.customer_id=pilgrim_submissions.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=pilgrim_submissions.booking_id)))
with check (user_id=(select auth.uid()) and status in ('draft','submitted','correction_requested') and exists(select 1 from public.customer_accounts ca
 where ca.user_id=(select auth.uid()) and ca.customer_id=pilgrim_submissions.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=pilgrim_submissions.booking_id)));

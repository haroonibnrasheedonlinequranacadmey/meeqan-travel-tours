drop policy if exists pilgrim_travel_documents_customer_read on public.pilgrim_travel_documents;
create policy pilgrim_travel_documents_customer_read on public.pilgrim_travel_documents for select to authenticated using (
 user_id=(select auth.uid()) and is_published=true and exists(select 1 from public.customer_accounts ca
 where ca.user_id=(select auth.uid()) and ca.customer_id=pilgrim_travel_documents.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now())
 and ca.booking_id is not null and ca.booking_id=pilgrim_travel_documents.booking_id)
);

drop policy if exists pilgrim_customer_private_docs_insert on storage.objects;
create policy pilgrim_customer_private_docs_insert on storage.objects for insert to authenticated with check (
 bucket_id='meeqan-private-documents' and (storage.foldername(name))[1]=(select auth.uid())::text
 and (storage.foldername(name))[2] in ('pilgrim','payments')
 and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()))
);
drop policy if exists pilgrim_customer_private_docs_update on storage.objects;
create policy pilgrim_customer_private_docs_update on storage.objects for update to authenticated
using (
 bucket_id='meeqan-private-documents' and (storage.foldername(name))[1]=(select auth.uid())::text
 and (storage.foldername(name))[2] in ('pilgrim','payments')
 and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()))
)
with check (
 bucket_id='meeqan-private-documents' and (storage.foldername(name))[1]=(select auth.uid())::text
 and (storage.foldername(name))[2] in ('pilgrim','payments')
 and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.status='active' and (ca.expires_at is null or ca.expires_at>now()))
);
drop policy if exists pilgrim_customer_private_docs_read on storage.objects;
create policy pilgrim_customer_private_docs_read on storage.objects for select to authenticated using (
 bucket_id='meeqan-private-documents' and exists(
  select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.status='active'
  and (ca.expires_at is null or ca.expires_at>now())
  and (
   ((storage.foldername(name))[1]=(select auth.uid())::text and (storage.foldername(name))[2] in ('pilgrim','payments'))
   or
   ((storage.foldername(name))[1]=(select auth.uid())::text and (storage.foldername(name))[2]=ca.booking_id::text and (storage.foldername(name))[3]='published' and ca.booking_id is not null)
  )
 )
);

-- Extend the read-only customer portal to quotations and invoices.
drop policy if exists quotations_portal_read_self on public.quotations;
create policy quotations_portal_read_self on public.quotations
for select to authenticated
using (exists (select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=quotations.customer_id));

drop policy if exists invoices_portal_read_self on public.invoices;
create policy invoices_portal_read_self on public.invoices
for select to authenticated
using (exists (select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid()) and ca.customer_id=invoices.customer_id));

drop policy if exists quotation_items_portal_read_self on public.quotation_items;
create policy quotation_items_portal_read_self on public.quotation_items
for select to authenticated
using (exists (
  select 1 from public.quotations q
  join public.customer_accounts ca on ca.customer_id=q.customer_id
  where q.id=quotation_items.quotation_id and ca.user_id=(select auth.uid())
));

drop policy if exists invoice_items_portal_read_self on public.invoice_items;
create policy invoice_items_portal_read_self on public.invoice_items
for select to authenticated
using (exists (
  select 1 from public.invoices i
  join public.customer_accounts ca on ca.customer_id=i.customer_id
  where i.id=invoice_items.invoice_id and ca.user_id=(select auth.uid())
));
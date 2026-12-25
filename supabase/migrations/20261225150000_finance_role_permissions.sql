-- Align database authorization with the CRM role matrix:
-- Finance records are accessible to Admin and Accounts only; customer self-read policies remain additive.
drop policy if exists quotations_read on public.quotations;
create policy quotations_read on public.quotations for select to authenticated
using ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists quotations_insert on public.quotations;
create policy quotations_insert on public.quotations for insert to authenticated
with check ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists quotations_update on public.quotations;
create policy quotations_update on public.quotations for update to authenticated
using ((select private.crm_role()) = any (array['admin','accounts']))
with check ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists invoices_read on public.invoices;
create policy invoices_read on public.invoices for select to authenticated
using ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists invoices_insert on public.invoices;
create policy invoices_insert on public.invoices for insert to authenticated
with check ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists invoices_update on public.invoices;
create policy invoices_update on public.invoices for update to authenticated
using ((select private.crm_role()) = any (array['admin','accounts']))
with check ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists suppliers_read on public.suppliers;
create policy suppliers_read on public.suppliers for select to authenticated
using ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists suppliers_insert on public.suppliers;
create policy suppliers_insert on public.suppliers for insert to authenticated
with check ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists suppliers_update on public.suppliers;
create policy suppliers_update on public.suppliers for update to authenticated
using ((select private.crm_role()) = any (array['admin','accounts']))
with check ((select private.crm_role()) = any (array['admin','accounts']));

drop policy if exists quotation_items_read on public.quotation_items;
create policy quotation_items_read on public.quotation_items for select to authenticated
using (exists (select 1 from public.quotations q where q.id=quotation_items.quotation_id and (select private.crm_role())=any(array['admin','accounts'])));

drop policy if exists quotation_items_insert on public.quotation_items;
create policy quotation_items_insert on public.quotation_items for insert to authenticated
with check (exists (select 1 from public.quotations q where q.id=quotation_items.quotation_id and (select private.crm_role())=any(array['admin','accounts'])));

drop policy if exists quotation_items_update on public.quotation_items;
create policy quotation_items_update on public.quotation_items for update to authenticated
using (exists (select 1 from public.quotations q where q.id=quotation_items.quotation_id and (select private.crm_role())=any(array['admin','accounts'])))
with check (exists (select 1 from public.quotations q where q.id=quotation_items.quotation_id and (select private.crm_role())=any(array['admin','accounts'])));

drop policy if exists invoice_items_read on public.invoice_items;
create policy invoice_items_read on public.invoice_items for select to authenticated
using (exists (select 1 from public.invoices i where i.id=invoice_items.invoice_id and (select private.crm_role())=any(array['admin','accounts'])));

drop policy if exists invoice_items_insert on public.invoice_items;
create policy invoice_items_insert on public.invoice_items for insert to authenticated
with check (exists (select 1 from public.invoices i where i.id=invoice_items.invoice_id and (select private.crm_role())=any(array['admin','accounts'])));

drop policy if exists invoice_items_update on public.invoice_items;
create policy invoice_items_update on public.invoice_items for update to authenticated
using (exists (select 1 from public.invoices i where i.id=invoice_items.invoice_id and (select private.crm_role())=any(array['admin','accounts'])))
with check (exists (select 1 from public.invoices i where i.id=invoice_items.invoice_id and (select private.crm_role())=any(array['admin','accounts'])));
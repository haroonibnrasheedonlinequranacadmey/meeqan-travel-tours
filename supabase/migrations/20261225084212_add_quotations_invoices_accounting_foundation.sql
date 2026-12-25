-- Meeqan CRM accounting foundation.
-- Creates quotation, invoice, supplier and expense records without touching existing business data.

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  supplier_code text not null unique default ('SUP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  name text not null,
  contact_person text,
  phone text,
  email text,
  country text,
  service_type text,
  notes text,
  status text not null default 'Active' check (status in ('Active','Inactive')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  quotation_number text not null unique default ('QTN-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  customer_id uuid references public.customers(id) on delete set null,
  booking_id uuid references public.bookings(id) on delete set null,
  issue_date date not null default current_date,
  valid_until date,
  status text not null default 'draft' check (status in ('draft','sent','accepted','rejected','expired','converted')),
  currency text not null default 'PKR',
  subtotal numeric not null default 0 check (subtotal >= 0),
  discount numeric not null default 0 check (discount >= 0),
  tax numeric not null default 0 check (tax >= 0),
  total numeric not null default 0 check (total >= 0),
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  description text not null,
  quantity numeric not null default 1 check (quantity > 0),
  unit_price numeric not null default 0 check (unit_price >= 0),
  line_total numeric not null default 0 check (line_total >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique default ('INV-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  quotation_id uuid references public.quotations(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  booking_id uuid references public.bookings(id) on delete set null,
  issue_date date not null default current_date,
  due_date date,
  status text not null default 'draft' check (status in ('draft','sent','partial','paid','overdue','cancelled')),
  currency text not null default 'PKR',
  subtotal numeric not null default 0 check (subtotal >= 0),
  discount numeric not null default 0 check (discount >= 0),
  tax numeric not null default 0 check (tax >= 0),
  total numeric not null default 0 check (total >= 0),
  paid_amount numeric not null default 0 check (paid_amount >= 0),
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null,
  quantity numeric not null default 1 check (quantity > 0),
  unit_price numeric not null default 0 check (unit_price >= 0),
  line_total numeric not null default 0 check (line_total >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_number text not null unique default ('EXP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  supplier_id uuid references public.suppliers(id) on delete set null,
  booking_id uuid references public.bookings(id) on delete set null,
  category text not null default 'General',
  description text not null,
  amount numeric not null check (amount > 0),
  currency text not null default 'PKR',
  expense_date date not null default current_date,
  payment_method text,
  reference_number text,
  status text not null default 'paid' check (status in ('pending','paid','void')),
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.supplier_transactions (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  transaction_type text not null check (transaction_type in ('bill','payment','refund')),
  amount numeric not null check (amount > 0),
  currency text not null default 'PKR',
  transaction_date date not null default current_date,
  reference_number text,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_quotations_customer_status on public.quotations(customer_id,status);
create index if not exists idx_quotation_items_quotation on public.quotation_items(quotation_id);
create index if not exists idx_invoices_customer_status_due on public.invoices(customer_id,status,due_date);
create index if not exists idx_invoice_items_invoice on public.invoice_items(invoice_id);
create index if not exists idx_expenses_date_supplier on public.expenses(expense_date,supplier_id);
create index if not exists idx_supplier_transactions_supplier_date on public.supplier_transactions(supplier_id,transaction_date);

alter table public.suppliers enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.expenses enable row level security;
alter table public.supplier_transactions enable row level security;

grant select, insert, update, delete on public.suppliers, public.quotations, public.quotation_items, public.invoices, public.invoice_items, public.expenses, public.supplier_transactions to authenticated;
revoke all on public.suppliers, public.quotations, public.quotation_items, public.invoices, public.invoice_items, public.expenses, public.supplier_transactions from anon;

drop policy if exists suppliers_read on public.suppliers;
create policy suppliers_read on public.suppliers for select to authenticated using ((select private.crm_role()) in ('admin','staff','accounts'));
drop policy if exists suppliers_insert on public.suppliers;
create policy suppliers_insert on public.suppliers for insert to authenticated with check ((select private.crm_role()) in ('admin','staff'));
drop policy if exists suppliers_update on public.suppliers;
create policy suppliers_update on public.suppliers for update to authenticated using ((select private.crm_role()) in ('admin','staff')) with check ((select private.crm_role()) in ('admin','staff'));
drop policy if exists suppliers_delete on public.suppliers;
create policy suppliers_delete on public.suppliers for delete to authenticated using ((select private.crm_role()) = 'admin');

drop policy if exists quotations_read on public.quotations;
create policy quotations_read on public.quotations for select to authenticated using ((select private.crm_role()) in ('admin','staff','accounts'));
drop policy if exists quotations_insert on public.quotations;
create policy quotations_insert on public.quotations for insert to authenticated with check ((select private.crm_role()) in ('admin','staff'));
drop policy if exists quotations_update on public.quotations;
create policy quotations_update on public.quotations for update to authenticated using ((select private.crm_role()) in ('admin','staff','accounts')) with check ((select private.crm_role()) in ('admin','staff','accounts'));
drop policy if exists quotations_delete on public.quotations;
create policy quotations_delete on public.quotations for delete to authenticated using ((select private.crm_role()) = 'admin');

drop policy if exists quotation_items_read on public.quotation_items;
create policy quotation_items_read on public.quotation_items for select to authenticated using (exists(select 1 from public.quotations q where q.id=quotation_id and (select private.crm_role()) in ('admin','staff','accounts')));
drop policy if exists quotation_items_insert on public.quotation_items;
create policy quotation_items_insert on public.quotation_items for insert to authenticated with check (exists(select 1 from public.quotations q where q.id=quotation_id and (select private.crm_role()) in ('admin','staff')));
drop policy if exists quotation_items_update on public.quotation_items;
create policy quotation_items_update on public.quotation_items for update to authenticated using (exists(select 1 from public.quotations q where q.id=quotation_id and (select private.crm_role()) in ('admin','staff','accounts'))) with check (exists(select 1 from public.quotations q where q.id=quotation_id and (select private.crm_role()) in ('admin','staff','accounts')));
drop policy if exists quotation_items_delete on public.quotation_items;
create policy quotation_items_delete on public.quotation_items for delete to authenticated using ((select private.crm_role()) = 'admin');

drop policy if exists invoices_read on public.invoices;
create policy invoices_read on public.invoices for select to authenticated using ((select private.crm_role()) in ('admin','staff','accounts'));
drop policy if exists invoices_insert on public.invoices;
create policy invoices_insert on public.invoices for insert to authenticated with check ((select private.crm_role()) in ('admin','staff','accounts'));
drop policy if exists invoices_update on public.invoices;
create policy invoices_update on public.invoices for update to authenticated using ((select private.crm_role()) in ('admin','staff','accounts')) with check ((select private.crm_role()) in ('admin','staff','accounts'));
drop policy if exists invoices_delete on public.invoices;
create policy invoices_delete on public.invoices for delete to authenticated using ((select private.crm_role()) = 'admin');

drop policy if exists invoice_items_read on public.invoice_items;
create policy invoice_items_read on public.invoice_items for select to authenticated using (exists(select 1 from public.invoices i where i.id=invoice_id and (select private.crm_role()) in ('admin','staff','accounts')));
drop policy if exists invoice_items_insert on public.invoice_items;
create policy invoice_items_insert on public.invoice_items for insert to authenticated with check (exists(select 1 from public.invoices i where i.id=invoice_id and (select private.crm_role()) in ('admin','staff','accounts')));
drop policy if exists invoice_items_update on public.invoice_items;
create policy invoice_items_update on public.invoice_items for update to authenticated using (exists(select 1 from public.invoices i where i.id=invoice_id and (select private.crm_role()) in ('admin','staff','accounts'))) with check (exists(select 1 from public.invoices i where i.id=invoice_id and (select private.crm_role()) in ('admin','staff','accounts')));
drop policy if exists invoice_items_delete on public.invoice_items;
create policy invoice_items_delete on public.invoice_items for delete to authenticated using ((select private.crm_role()) = 'admin');

drop policy if exists expenses_read on public.expenses;
create policy expenses_read on public.expenses for select to authenticated using ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists expenses_insert on public.expenses;
create policy expenses_insert on public.expenses for insert to authenticated with check ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists expenses_update on public.expenses;
create policy expenses_update on public.expenses for update to authenticated using ((select private.crm_role()) in ('admin','accounts')) with check ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists expenses_delete on public.expenses;
create policy expenses_delete on public.expenses for delete to authenticated using ((select private.crm_role()) = 'admin');

drop policy if exists supplier_transactions_read on public.supplier_transactions;
create policy supplier_transactions_read on public.supplier_transactions for select to authenticated using ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists supplier_transactions_insert on public.supplier_transactions;
create policy supplier_transactions_insert on public.supplier_transactions for insert to authenticated with check ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists supplier_transactions_update on public.supplier_transactions;
create policy supplier_transactions_update on public.supplier_transactions for update to authenticated using ((select private.crm_role()) in ('admin','accounts')) with check ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists supplier_transactions_delete on public.supplier_transactions;
create policy supplier_transactions_delete on public.supplier_transactions for delete to authenticated using ((select private.crm_role()) = 'admin');

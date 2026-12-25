-- Hotel supplier contracts and date-bounded seasonal room rates.
-- Prepared on the feature branch only; do not apply to production without approval.
begin;

create table if not exists public.hotel_contracts (
  id uuid primary key default gen_random_uuid(),
  contract_number text not null unique,
  hotel_id uuid not null references public.hotels(id) on delete restrict,
  supplier_id uuid references public.suppliers(id) on delete set null,
  start_date date not null,
  end_date date not null,
  currency text not null default 'SAR',
  status text not null default 'draft'
    check (status in ('draft','active','expired','terminated')),
  payment_terms text,
  cancellation_terms text,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table if not exists public.hotel_seasonal_rates (
  id uuid primary key default gen_random_uuid(),
  hotel_id uuid not null references public.hotels(id) on delete restrict,
  contract_id uuid references public.hotel_contracts(id) on delete set null,
  season_name text not null,
  room_type text not null,
  start_date date not null,
  end_date date not null,
  nightly_rate numeric(14,2) not null check (nightly_rate >= 0),
  currency text not null default 'SAR',
  meal_plan text not null default 'R/O',
  min_nights integer not null default 1 check (min_nights > 0),
  is_active boolean not null default true,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index if not exists hotel_contracts_hotel_dates_idx
  on public.hotel_contracts(hotel_id, start_date, end_date);
create index if not exists hotel_contracts_supplier_idx
  on public.hotel_contracts(supplier_id);
create index if not exists hotel_seasonal_rates_hotel_dates_idx
  on public.hotel_seasonal_rates(hotel_id, room_type, start_date, end_date)
  where is_active = true;
create index if not exists hotel_seasonal_rates_contract_idx
  on public.hotel_seasonal_rates(contract_id);

alter table public.hotel_contracts enable row level security;
alter table public.hotel_seasonal_rates enable row level security;

drop policy if exists hotel_contracts_read_crm on public.hotel_contracts;
create policy hotel_contracts_read_crm on public.hotel_contracts
  for select to authenticated
  using ((select private.crm_role()) in ('admin','staff','accounts'));

drop policy if exists hotel_contracts_write_operations on public.hotel_contracts;
create policy hotel_contracts_write_operations on public.hotel_contracts
  for insert to authenticated
  with check ((select private.crm_role()) in ('admin','staff'));

drop policy if exists hotel_contracts_update_operations on public.hotel_contracts;
create policy hotel_contracts_update_operations on public.hotel_contracts
  for update to authenticated
  using ((select private.crm_role()) in ('admin','staff'))
  with check ((select private.crm_role()) in ('admin','staff'));

drop policy if exists hotel_contracts_delete_admin on public.hotel_contracts;
create policy hotel_contracts_delete_admin on public.hotel_contracts
  for delete to authenticated
  using ((select private.crm_role()) = 'admin');

drop policy if exists hotel_seasonal_rates_read_crm on public.hotel_seasonal_rates;
create policy hotel_seasonal_rates_read_crm on public.hotel_seasonal_rates
  for select to authenticated
  using ((select private.crm_role()) in ('admin','staff','accounts'));

drop policy if exists hotel_seasonal_rates_write_operations on public.hotel_seasonal_rates;
create policy hotel_seasonal_rates_write_operations on public.hotel_seasonal_rates
  for insert to authenticated
  with check ((select private.crm_role()) in ('admin','staff'));

drop policy if exists hotel_seasonal_rates_update_operations on public.hotel_seasonal_rates;
create policy hotel_seasonal_rates_update_operations on public.hotel_seasonal_rates
  for update to authenticated
  using ((select private.crm_role()) in ('admin','staff'))
  with check ((select private.crm_role()) in ('admin','staff'));

drop policy if exists hotel_seasonal_rates_delete_admin on public.hotel_seasonal_rates;
create policy hotel_seasonal_rates_delete_admin on public.hotel_seasonal_rates
  for delete to authenticated
  using ((select private.crm_role()) = 'admin');

commit;

-- Historical manual exchange rates, kept separate by currency pair and effective date.
create table if not exists public.exchange_rates (
  id uuid primary key default gen_random_uuid(),
  base_currency text not null check (base_currency ~ '^[A-Z]{3}$'),
  quote_currency text not null check (quote_currency ~ '^[A-Z]{3}$'),
  rate numeric(20,10) not null check (rate > 0),
  effective_date date not null,
  source text not null default 'Manual',
  notes text,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint exchange_rates_distinct_currencies check (base_currency <> quote_currency),
  constraint exchange_rates_pair_date_unique unique (base_currency, quote_currency, effective_date)
);
create index if not exists exchange_rates_pair_effective_idx
  on public.exchange_rates (base_currency, quote_currency, effective_date desc);
alter table public.exchange_rates enable row level security;
drop policy if exists exchange_rates_read_finance on public.exchange_rates;
create policy exchange_rates_read_finance on public.exchange_rates
  for select to authenticated using ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists exchange_rates_insert_admin on public.exchange_rates;
create policy exchange_rates_insert_admin on public.exchange_rates
  for insert to authenticated with check ((select private.crm_role()) = 'admin' and created_by = (select auth.uid()));
drop policy if exists exchange_rates_update_admin on public.exchange_rates;
create policy exchange_rates_update_admin on public.exchange_rates
  for update to authenticated using ((select private.crm_role()) = 'admin')
  with check ((select private.crm_role()) = 'admin');
comment on table public.exchange_rates is
  'Admin-maintained historical exchange rates. Rates are informational until explicitly applied to a financial document.';

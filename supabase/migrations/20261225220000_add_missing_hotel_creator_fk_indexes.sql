-- Cover creator foreign keys reported by the Supabase performance advisor.
-- These indexes are additive and do not alter existing data or constraints.
create index if not exists hotel_contracts_created_by_idx
  on public.hotel_contracts (created_by);
create index if not exists hotel_seasonal_rates_created_by_idx
  on public.hotel_seasonal_rates (created_by);
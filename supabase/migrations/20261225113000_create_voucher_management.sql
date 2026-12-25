create table if not exists public.vouchers (
  id uuid primary key default gen_random_uuid(),
  voucher_number text not null unique default ('VCH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  verification_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 14)),
  customer_id uuid references public.customers(id) on delete set null,
  booking_id uuid references public.bookings(id) on delete set null,
  customer_name text not null,
  customer_phone text,
  voucher_type text not null check (voucher_type in ('Hotel','Flight/Ticket','Transport','Umrah Package','Tour/Ziyarat','Other')),
  service_name text,
  supplier_name text,
  supplier_reference text,
  destination text,
  start_date date,
  end_date date,
  guest_count integer not null default 1 check (guest_count > 0),
  room_or_vehicle text,
  currency text not null default 'PKR',
  total_amount numeric(14,2) not null default 0 check (total_amount >= 0),
  issue_date date not null default current_date,
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Cancelled','Used','Expired')),
  notes text,
  terms text,
  issued_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vouchers_created_at_idx on public.vouchers(created_at desc);
create index if not exists vouchers_customer_id_idx on public.vouchers(customer_id);
create index if not exists vouchers_booking_id_idx on public.vouchers(booking_id);
create index if not exists vouchers_verification_code_idx on public.vouchers(verification_code);
alter table public.vouchers enable row level security;
grant select, insert, update, delete on public.vouchers to authenticated;
revoke all on public.vouchers from anon;
drop policy if exists vouchers_read_staff_accounts on public.vouchers;
create policy vouchers_read_staff_accounts on public.vouchers for select to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.active = true and p.role in ('admin','staff','accounts')));
drop policy if exists vouchers_insert_admin_staff on public.vouchers;
create policy vouchers_insert_admin_staff on public.vouchers for insert to authenticated
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.active = true and p.role in ('admin','staff')) and (issued_by is null or issued_by = (select auth.uid())));
drop policy if exists vouchers_update_admin_staff on public.vouchers;
create policy vouchers_update_admin_staff on public.vouchers for update to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.active = true and p.role in ('admin','staff')))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.active = true and p.role in ('admin','staff')));
drop policy if exists vouchers_delete_admin on public.vouchers;
create policy vouchers_delete_admin on public.vouchers for delete to authenticated
using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.active = true and p.role = 'admin'));

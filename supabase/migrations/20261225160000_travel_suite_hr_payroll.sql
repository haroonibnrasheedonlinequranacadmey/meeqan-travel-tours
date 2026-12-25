-- Meeqan Travel Suite: booking variants and HR/payroll foundation
alter table public.bookings
  add column if not exists booking_type text not null default 'general',
  add column if not exists visa_company text,
  add column if not exists flight_origin text,
  add column if not exists flight_destination text,
  add column if not exists airline text,
  add column if not exists pnr text;
alter table public.bookings drop constraint if exists bookings_booking_type_check;
alter table public.bookings add constraint bookings_booking_type_check
  check (booking_type in ('only_visa','visa_air_ticket','visa_package','general'));

create table if not exists public.hr_employees (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  employee_code text not null unique default ('EMP-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  full_name text not null, email text, phone text, job_title text, department text,
  employment_type text not null default 'full_time' check (employment_type in ('full_time','part_time','contract','temporary')),
  joining_date date, base_salary numeric(14,2) not null default 0 check (base_salary >= 0),
  salary_currency text not null default 'PKR',
  status text not null default 'active' check (status in ('active','on_leave','inactive','terminated')),
  notes text, created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  payroll_number text not null unique default ('PAY-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  period_start date not null, period_end date not null, payment_date date, currency text not null default 'PKR',
  status text not null default 'draft' check (status in ('draft','approved','paid','cancelled')),
  total_gross numeric(14,2) not null default 0, total_deductions numeric(14,2) not null default 0,
  total_net numeric(14,2) not null default 0, notes text,
  created_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), check (period_end >= period_start)
);
create table if not exists public.payroll_items (
  id uuid primary key default gen_random_uuid(),
  payroll_run_id uuid not null references public.payroll_runs(id) on delete cascade,
  employee_id uuid not null references public.hr_employees(id) on delete restrict,
  basic_salary numeric(14,2) not null default 0, allowances numeric(14,2) not null default 0,
  overtime numeric(14,2) not null default 0, bonus numeric(14,2) not null default 0,
  deductions numeric(14,2) not null default 0,
  net_salary numeric(14,2) generated always as (basic_salary + allowances + overtime + bonus - deductions) stored,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid','on_hold')),
  payment_reference text, notes text, created_at timestamptz not null default now(),
  unique(payroll_run_id,employee_id),
  check (basic_salary >= 0 and allowances >= 0 and overtime >= 0 and bonus >= 0 and deductions >= 0)
);
create index if not exists hr_employees_auth_user_idx on public.hr_employees(auth_user_id);
create index if not exists hr_employees_status_idx on public.hr_employees(status);
create index if not exists payroll_runs_period_idx on public.payroll_runs(period_start,period_end);
create index if not exists payroll_items_employee_idx on public.payroll_items(employee_id);
create index if not exists payroll_items_run_idx on public.payroll_items(payroll_run_id);
alter table public.hr_employees enable row level security;
alter table public.payroll_runs enable row level security;
alter table public.payroll_items enable row level security;
drop policy if exists hr_employees_admin_all on public.hr_employees;
create policy hr_employees_admin_all on public.hr_employees for all to authenticated
using ((select private.crm_role()) = 'admin') with check ((select private.crm_role()) = 'admin');
drop policy if exists hr_employees_staff_self_read on public.hr_employees;
create policy hr_employees_staff_self_read on public.hr_employees for select to authenticated
using (auth_user_id = (select auth.uid()));
drop policy if exists payroll_runs_admin_manage on public.payroll_runs;
create policy payroll_runs_admin_manage on public.payroll_runs for all to authenticated
using ((select private.crm_role()) = 'admin') with check ((select private.crm_role()) = 'admin');
drop policy if exists payroll_runs_accounts_read on public.payroll_runs;
create policy payroll_runs_accounts_read on public.payroll_runs for select to authenticated
using ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists payroll_items_admin_manage on public.payroll_items;
create policy payroll_items_admin_manage on public.payroll_items for all to authenticated
using ((select private.crm_role()) = 'admin') with check ((select private.crm_role()) = 'admin');
drop policy if exists payroll_items_accounts_read on public.payroll_items;
create policy payroll_items_accounts_read on public.payroll_items for select to authenticated
using ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists payroll_items_employee_self_read on public.payroll_items;
create policy payroll_items_employee_self_read on public.payroll_items for select to authenticated
using (exists (select 1 from public.hr_employees e where e.id = payroll_items.employee_id and e.auth_user_id = (select auth.uid())));

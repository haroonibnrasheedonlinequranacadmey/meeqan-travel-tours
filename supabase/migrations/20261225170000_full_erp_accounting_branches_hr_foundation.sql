create table if not exists public.branches (
 id uuid primary key default gen_random_uuid(),
 branch_code text not null unique,
 name text not null,
 country text not null default 'Pakistan',
 city text,
 address text,
 phone text,
 email text,
 is_active boolean not null default true,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.user_branch_access (
 user_id uuid not null references auth.users(id) on delete cascade,
 branch_id uuid not null references public.branches(id) on delete cascade,
 access_role text not null default 'member' check(access_role in ('manager','member','read_only')),
 created_at timestamptz not null default now(),
 primary key(user_id,branch_id)
);
create table if not exists public.employee_attendance (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null references public.hr_employees(id) on delete cascade,
 attendance_date date not null,
 status text not null check(status in ('present','absent','late','half_day','leave','holiday','off')),
 check_in time,
 check_out time,
 notes text,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 unique(employee_id,attendance_date),
 check(check_out is null or check_in is null or check_out>=check_in)
);
create table if not exists public.employee_leave_requests (
 id uuid primary key default gen_random_uuid(),
 employee_id uuid not null references public.hr_employees(id) on delete cascade,
 leave_type text not null check(leave_type in ('annual','sick','casual','unpaid','maternity','other')),
 start_date date not null,
 end_date date not null,
 reason text,
 status text not null default 'pending' check(status in ('pending','approved','rejected','cancelled')),
 approved_by uuid references auth.users(id),
 approved_at timestamptz,
 created_at timestamptz not null default now(),
 check(end_date>=start_date)
);
create table if not exists public.chart_of_accounts (
 id uuid primary key default gen_random_uuid(),
 account_code text not null unique,
 account_name text not null,
 account_type text not null check(account_type in ('asset','liability','equity','income','expense')),
 parent_id uuid references public.chart_of_accounts(id),
 is_active boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.bank_accounts (
 id uuid primary key default gen_random_uuid(),
 bank_name text not null,
 account_title text not null,
 account_number text,
 iban text,
 currency text not null default 'PKR',
 opening_balance numeric(14,2) not null default 0,
 is_active boolean not null default true,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create table if not exists public.journal_entries (
 id uuid primary key default gen_random_uuid(),
 entry_number text not null unique,
 entry_date date not null default current_date,
 description text not null,
 reference text,
 status text not null default 'draft' check(status in ('draft','posted','reversed')),
 created_by uuid references auth.users(id),
 posted_by uuid references auth.users(id),
 posted_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.journal_lines (
 id uuid primary key default gen_random_uuid(),
 journal_entry_id uuid not null references public.journal_entries(id) on delete cascade,
 account_id uuid not null references public.chart_of_accounts(id),
 description text,
 debit numeric(14,2) not null default 0 check(debit>=0),
 credit numeric(14,2) not null default 0 check(credit>=0),
 created_at timestamptz not null default now(),
 check((debit=0 and credit>0) or (credit=0 and debit>0))
);
create table if not exists public.bank_transactions (
 id uuid primary key default gen_random_uuid(),
 bank_account_id uuid not null references public.bank_accounts(id),
 transaction_date date not null default current_date,
 transaction_type text not null check(transaction_type in ('deposit','withdrawal','transfer_in','transfer_out','fee','adjustment')),
 reference text,
 description text not null,
 amount numeric(14,2) not null check(amount>0),
 currency text not null default 'PKR',
 journal_entry_id uuid references public.journal_entries(id),
 reconciliation_status text not null default 'unreconciled' check(reconciliation_status in ('unreconciled','reconciled','void')),
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists attendance_date_idx on public.employee_attendance(attendance_date);
create index if not exists attendance_employee_idx on public.employee_attendance(employee_id);
create index if not exists leave_employee_dates_idx on public.employee_leave_requests(employee_id,start_date,end_date);
create index if not exists journal_entries_date_idx on public.journal_entries(entry_date);
create index if not exists journal_lines_account_idx on public.journal_lines(account_id);
create index if not exists journal_lines_entry_idx on public.journal_lines(journal_entry_id);
create index if not exists bank_transactions_account_date_idx on public.bank_transactions(bank_account_id,transaction_date);
alter table public.branches enable row level security;
alter table public.user_branch_access enable row level security;
alter table public.employee_attendance enable row level security;
alter table public.employee_leave_requests enable row level security;
alter table public.chart_of_accounts enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_lines enable row level security;
alter table public.bank_transactions enable row level security;
drop policy if exists branches_admin_all on public.branches;
create policy branches_admin_all on public.branches for all using ((select private.crm_role())='admin') with check ((select private.crm_role())='admin');
drop policy if exists user_branch_access_admin_all on public.user_branch_access;
create policy user_branch_access_admin_all on public.user_branch_access for all using ((select private.crm_role())='admin') with check ((select private.crm_role())='admin');
drop policy if exists employee_attendance_admin_all on public.employee_attendance;
create policy employee_attendance_admin_all on public.employee_attendance for all using ((select private.crm_role())='admin') with check ((select private.crm_role())='admin');
drop policy if exists employee_attendance_self_read on public.employee_attendance;
create policy employee_attendance_self_read on public.employee_attendance for select using (exists(select 1 from public.hr_employees e where e.id=employee_id and e.auth_user_id=(select auth.uid())));
drop policy if exists employee_leave_admin_all on public.employee_leave_requests;
create policy employee_leave_admin_all on public.employee_leave_requests for all using ((select private.crm_role())='admin') with check ((select private.crm_role())='admin');
drop policy if exists employee_leave_self_read on public.employee_leave_requests;
create policy employee_leave_self_read on public.employee_leave_requests for select using (exists(select 1 from public.hr_employees e where e.id=employee_id and e.auth_user_id=(select auth.uid())));
drop policy if exists employee_leave_self_insert on public.employee_leave_requests;
create policy employee_leave_self_insert on public.employee_leave_requests for insert with check (status='pending' and approved_by is null and exists(select 1 from public.hr_employees e where e.id=employee_id and e.auth_user_id=(select auth.uid())));
drop policy if exists chart_accounts_finance_read on public.chart_of_accounts;
create policy chart_accounts_finance_read on public.chart_of_accounts for select using ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists chart_accounts_admin_manage on public.chart_of_accounts;
create policy chart_accounts_admin_manage on public.chart_of_accounts for all using ((select private.crm_role())='admin') with check ((select private.crm_role())='admin');
drop policy if exists bank_accounts_finance_all on public.bank_accounts;
create policy bank_accounts_finance_all on public.bank_accounts for all using ((select private.crm_role()) in ('admin','accounts')) with check ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists journal_entries_finance_all on public.journal_entries;
create policy journal_entries_finance_all on public.journal_entries for all using ((select private.crm_role()) in ('admin','accounts')) with check ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists journal_lines_finance_all on public.journal_lines;
create policy journal_lines_finance_all on public.journal_lines for all using ((select private.crm_role()) in ('admin','accounts')) with check ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists bank_transactions_finance_all on public.bank_transactions;
create policy bank_transactions_finance_all on public.bank_transactions for all using ((select private.crm_role()) in ('admin','accounts')) with check ((select private.crm_role()) in ('admin','accounts'));
create or replace function public.post_journal_entry(p_entry_id uuid)
returns void
language plpgsql
security definer
set search_path=''
as $$
declare v_role text; v_debit numeric(14,2); v_credit numeric(14,2); v_status text;
begin
 v_role:=private.crm_role();
 if v_role not in ('admin','accounts') then raise exception 'Not authorized'; end if;
 select status into v_status from public.journal_entries where id=p_entry_id for update;
 if not found then raise exception 'Journal entry not found'; end if;
 if v_status<>'draft' then raise exception 'Only draft journal entries can be posted'; end if;
 select coalesce(sum(debit),0),coalesce(sum(credit),0) into v_debit,v_credit from public.journal_lines where journal_entry_id=p_entry_id;
 if v_debit<=0 or v_debit<>v_credit then raise exception 'Journal entry must balance: debit % and credit %',v_debit,v_credit; end if;
 if (select count(*) from public.journal_lines where journal_entry_id=p_entry_id)<2 then raise exception 'At least two journal lines are required'; end if;
 update public.journal_entries set status='posted',posted_by=auth.uid(),posted_at=now() where id=p_entry_id;
end;
$$;
revoke all on function public.post_journal_entry(uuid) from public;
grant execute on function public.post_journal_entry(uuid) to authenticated;
create table if not exists public.pilgrim_payment_submissions (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.customers(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete cascade,
 booking_id uuid references public.bookings(id) on delete set null,
 amount numeric(14,2) not null check (amount>0),
 currency text not null default 'PKR' check (currency ~ '^[A-Z]{3}$'),
 payment_method text not null default 'bank_transfer' check (payment_method in ('bank_transfer','cash','card','online','other')),
 payment_date date not null,
 reference_number text,
 proof_path text,
 status text not null default 'submitted' check (status in ('submitted','approved','rejected','correction_requested')),
 customer_note text,
 admin_note text,
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists pilgrim_payment_submissions_user_created_idx on public.pilgrim_payment_submissions(user_id,created_at desc);
create index if not exists pilgrim_payment_submissions_customer_idx on public.pilgrim_payment_submissions(customer_id);
alter table public.pilgrim_payment_submissions enable row level security;
drop policy if exists pilgrim_payment_customer_read on public.pilgrim_payment_submissions;
create policy pilgrim_payment_customer_read on public.pilgrim_payment_submissions for select to authenticated using (
 user_id=(select auth.uid()) and exists(select 1 from public.customer_accounts ca where ca.user_id=(select auth.uid())
 and ca.customer_id=pilgrim_payment_submissions.customer_id and ca.status='active' and (ca.expires_at is null or ca.expires_at>now())
 and (ca.booking_id is null or ca.booking_id=pilgrim_payment_submissions.booking_id))
);
drop policy if exists pilgrim_payment_customer_insert on public.pilgrim_payment_submissions;
create policy pilgrim_payment_customer_insert on public.pilgrim_payment_submissions for insert to authenticated with check (
 user_id=(select auth.uid()) and status='submitted' and exists(select 1 from public.customer_accounts ca
 where ca.user_id=(select auth.uid()) and ca.customer_id=pilgrim_payment_submissions.customer_id and ca.status='active'
 and (ca.expires_at is null or ca.expires_at>now()) and (ca.booking_id is null or ca.booking_id=pilgrim_payment_submissions.booking_id))
);
drop policy if exists pilgrim_payment_admin_accounts_read on public.pilgrim_payment_submissions;
create policy pilgrim_payment_admin_accounts_read on public.pilgrim_payment_submissions for select to authenticated using (
 (select private.crm_role()) in ('admin','accounts')
);
drop policy if exists pilgrim_payment_admin_accounts_update on public.pilgrim_payment_submissions;
create policy pilgrim_payment_admin_accounts_update on public.pilgrim_payment_submissions for update to authenticated
using ((select private.crm_role()) in ('admin','accounts'))
with check ((select private.crm_role()) in ('admin','accounts'));

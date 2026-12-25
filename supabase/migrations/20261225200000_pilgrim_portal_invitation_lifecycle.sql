-- Meeqan Pilgrim Portal: invitation-only access, trip lifecycle and customer-submitted details.
-- Additive migration; existing CRM customers, bookings, vouchers and finance records are preserved.

alter table public.customer_accounts
  add column if not exists status text not null default 'active',
  add column if not exists expires_at timestamptz,
  add column if not exists booking_id uuid references public.bookings(id) on delete set null,
  add column if not exists invited_by uuid references auth.users(id) on delete set null,
  add column if not exists invited_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists archived_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table public.customer_accounts
  drop constraint if exists customer_accounts_status_check;
alter table public.customer_accounts
  add constraint customer_accounts_status_check
  check (status in ('invited','active','suspended','expired','completed','archived'));

create index if not exists customer_accounts_status_expiry_idx
  on public.customer_accounts(status, expires_at);
create index if not exists customer_accounts_booking_id_idx
  on public.customer_accounts(booking_id);

-- Keep portal access management restricted to the CRM Admin. A customer can only
-- read their own mapping; they cannot change status, expiry, booking or identity.
drop policy if exists customer_accounts_admin_manage on public.customer_accounts;
create policy customer_accounts_admin_manage
  on public.customer_accounts for all to authenticated
  using ((select private.crm_role()) = 'admin')
  with check ((select private.crm_role()) = 'admin');

create table if not exists public.pilgrim_submissions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  submission_type text not null default 'traveller_details'
    check (submission_type in ('traveller_details','family_group','document_update','correction_request')),
  full_name text,
  date_of_birth date,
  nationality text,
  phone text,
  address text,
  passport_number text,
  passport_issue_date date,
  passport_expiry_date date,
  family_members jsonb not null default '[]'::jsonb
    check (jsonb_typeof(family_members) = 'array'),
  document_paths jsonb not null default '[]'::jsonb
    check (jsonb_typeof(document_paths) = 'array'),
  status text not null default 'draft'
    check (status in ('draft','submitted','correction_requested','approved','rejected')),
  customer_note text,
  admin_note text,
  submitted_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pilgrim_submissions_user_created_idx
  on public.pilgrim_submissions(user_id, created_at desc);
create index if not exists pilgrim_submissions_customer_created_idx
  on public.pilgrim_submissions(customer_id, created_at desc);
create index if not exists pilgrim_submissions_booking_idx
  on public.pilgrim_submissions(booking_id);

alter table public.pilgrim_submissions enable row level security;
revoke all on public.pilgrim_submissions from anon;
grant select, insert, update on public.pilgrim_submissions to authenticated;

drop policy if exists pilgrim_submissions_customer_read on public.pilgrim_submissions;
create policy pilgrim_submissions_customer_read
  on public.pilgrim_submissions for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = pilgrim_submissions.customer_id
        and ca.status = 'active'
        and (ca.expires_at is null or ca.expires_at > now())
    )
  );

drop policy if exists pilgrim_submissions_customer_insert on public.pilgrim_submissions;
create policy pilgrim_submissions_customer_insert
  on public.pilgrim_submissions for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status in ('draft','submitted')
    and exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = pilgrim_submissions.customer_id
        and ca.status = 'active'
        and (ca.expires_at is null or ca.expires_at > now())
    )
  );

drop policy if exists pilgrim_submissions_customer_update on public.pilgrim_submissions;
create policy pilgrim_submissions_customer_update
  on public.pilgrim_submissions for update to authenticated
  using (
    user_id = (select auth.uid())
    and status in ('draft','correction_requested')
    and exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = pilgrim_submissions.customer_id
        and ca.status = 'active'
        and (ca.expires_at is null or ca.expires_at > now())
    )
  )
  with check (
    user_id = (select auth.uid())
    and status in ('draft','submitted','correction_requested')
    and exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = pilgrim_submissions.customer_id
        and ca.status = 'active'
        and (ca.expires_at is null or ca.expires_at > now())
    )
  );

drop policy if exists pilgrim_submissions_staff_review on public.pilgrim_submissions;
create policy pilgrim_submissions_staff_review
  on public.pilgrim_submissions for all to authenticated
  using ((select private.crm_role()) in ('admin','staff'))
  with check ((select private.crm_role()) in ('admin','staff'));

-- Private passenger documents: customers may access only objects stored under
-- their own Auth UUID folder, and only while their portal account is active.
drop policy if exists pilgrim_customer_private_docs_read on storage.objects;
create policy pilgrim_customer_private_docs_read
  on storage.objects for select to authenticated
  using (
    bucket_id = 'meeqan-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.status = 'active'
        and (ca.expires_at is null or ca.expires_at > now())
    )
  );

drop policy if exists pilgrim_customer_private_docs_insert on storage.objects;
create policy pilgrim_customer_private_docs_insert
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'meeqan-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.status = 'active'
        and (ca.expires_at is null or ca.expires_at > now())
    )
  );

drop policy if exists pilgrim_customer_private_docs_update on storage.objects;
create policy pilgrim_customer_private_docs_update
  on storage.objects for update to authenticated
  using (
    bucket_id = 'meeqan-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.status = 'active'
        and (ca.expires_at is null or ca.expires_at > now())
    )
  )
  with check (
    bucket_id = 'meeqan-private-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.status = 'active'
        and (ca.expires_at is null or ca.expires_at > now())
    )
  );

comment on table public.pilgrim_submissions is
  'Customer-submitted Umrah/Hajj traveller and family details. Customer submissions never create or issue official vouchers.';
comment on column public.customer_accounts.expires_at is
  'Optional trip access expiry. Financial and travel records remain retained after portal access expires.';

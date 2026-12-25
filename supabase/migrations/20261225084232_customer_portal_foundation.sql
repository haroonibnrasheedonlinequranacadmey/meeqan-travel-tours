-- Customer Portal foundation for Meeqan Travel & Tours.
-- Additive only: preserves all existing CRM rows and role policies.
create table if not exists public.customer_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  customer_id uuid not null unique references public.customers(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists customer_accounts_customer_id_idx
  on public.customer_accounts(customer_id);

alter table public.customer_accounts enable row level security;
revoke all on public.customer_accounts from anon;
grant select on public.customer_accounts to authenticated;

drop policy if exists customer_accounts_read_self on public.customer_accounts;
create policy customer_accounts_read_self
  on public.customer_accounts
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Customer users may read only their own customer master row.
drop policy if exists customers_portal_read_self on public.customers;
create policy customers_portal_read_self
  on public.customers
  for select to authenticated
  using (
    exists (
      select 1
      from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = customers.id
    )
  );

-- Customer users receive read-only access to records explicitly linked by customer_id.
drop policy if exists bookings_portal_read_self on public.bookings;
create policy bookings_portal_read_self
  on public.bookings
  for select to authenticated
  using (
    exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = bookings.customer_id
    )
  );

drop policy if exists payments_portal_read_self on public.payments;
create policy payments_portal_read_self
  on public.payments
  for select to authenticated
  using (
    exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = payments.customer_id
    )
  );

drop policy if exists visa_cases_portal_read_self on public.visa_cases;
create policy visa_cases_portal_read_self
  on public.visa_cases
  for select to authenticated
  using (
    exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = visa_cases.customer_id
    )
  );

drop policy if exists flight_requests_portal_read_self on public.flight_requests;
create policy flight_requests_portal_read_self
  on public.flight_requests
  for select to authenticated
  using (
    exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = flight_requests.customer_id
    )
  );

drop policy if exists transport_requests_portal_read_self on public.transport_requests;
create policy transport_requests_portal_read_self
  on public.transport_requests
  for select to authenticated
  using (
    exists (
      select 1 from public.customer_accounts ca
      where ca.user_id = (select auth.uid())
        and ca.customer_id = transport_requests.customer_id
    )
  );

-- The existing auth trigger creates inactive staff profiles for all new Auth users.
-- Keep that protection, while creating a separate customer record only when a user
-- explicitly signs up through the customer portal. User metadata is never used in RLS.
create or replace function public.handle_new_crm_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_customer_id uuid;
  v_full_name text;
  v_phone text;
  v_country text;
begin
  v_full_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'Meeqan Customer'
  );
  v_phone := nullif(btrim(new.raw_user_meta_data ->> 'phone'), '');
  v_country := nullif(btrim(new.raw_user_meta_data ->> 'country'), '');

  insert into public.profiles (id, full_name, email, role, active, status)
  values (new.id, v_full_name, new.email, 'staff', false, 'Inactive')
  on conflict (id) do nothing;

  if new.raw_user_meta_data ->> 'account_type' = 'customer' then
    if new.email is null then
      raise exception 'A verified email address is required for a customer portal account.';
    end if;

    if exists (
      select 1 from public.customers c
      where lower(c.email) = lower(new.email)
    ) then
      raise exception 'This email is already associated with an existing customer. Please contact Meeqan to link your account securely.';
    end if;

    insert into public.customers (full_name, name, email, phone, whatsapp, country, status)
    values (v_full_name, v_full_name, new.email, v_phone, v_phone, v_country, 'Active')
    returning id into v_customer_id;

    insert into public.customer_accounts (user_id, customer_id)
    values (new.id, v_customer_id);
  end if;

  return new;
end;
$function$;

comment on table public.customer_accounts is
  'Trusted mapping between a Supabase Auth user and exactly one Meeqan customer record. Portal ownership is enforced with RLS.';

create table if not exists public.ticket_groups (
 id uuid primary key default gen_random_uuid(), group_code text not null unique default ('TGR-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
 group_name text not null, airline text, origin text, destination text, departure_date date, return_date date,
 seat_capacity integer not null default 1 check(seat_capacity>0),
 status text not null default 'open' check(status in ('open','confirmed','closed','cancelled')),
 notes text, created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(return_date is null or departure_date is null or return_date>=departure_date)
);
create table if not exists public.ticket_sales (
 id uuid primary key default gen_random_uuid(), ticket_number text not null unique default ('TKT-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
 booking_id uuid references public.bookings(id) on delete set null, customer_id uuid references public.customers(id) on delete set null,
 passenger_id uuid references public.booking_passengers(id) on delete set null, flight_request_id uuid references public.flight_requests(id) on delete set null,
 group_id uuid references public.ticket_groups(id) on delete set null, supplier_id uuid references public.suppliers(id) on delete set null,
 airline text, pnr text, origin text not null, destination text not null, departure_at timestamptz, return_at timestamptz,
 issue_date date not null default current_date, fare numeric(14,2) not null default 0 check(fare>=0),
 taxes numeric(14,2) not null default 0 check(taxes>=0), markup numeric(14,2) not null default 0 check(markup>=0),
 supplier_cost numeric(14,2) not null default 0 check(supplier_cost>=0), currency text not null default 'PKR',
 status text not null default 'reserved' check(status in ('reserved','issued','void','refunded')),
 supplier_reference text, notes text, created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists ticket_sales_booking_idx on public.ticket_sales(booking_id);
create index if not exists ticket_sales_customer_idx on public.ticket_sales(customer_id);
create index if not exists ticket_sales_passenger_idx on public.ticket_sales(passenger_id);
create index if not exists ticket_sales_group_idx on public.ticket_sales(group_id);
create index if not exists ticket_sales_supplier_idx on public.ticket_sales(supplier_id);
create index if not exists ticket_sales_issue_date_idx on public.ticket_sales(issue_date desc);
create table if not exists public.ticket_group_members (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.ticket_groups(id) on delete cascade,
 booking_id uuid references public.bookings(id) on delete set null, passenger_id uuid references public.booking_passengers(id) on delete set null,
 ticket_sale_id uuid references public.ticket_sales(id) on delete set null, seat_number text,
 status text not null default 'assigned' check(status in ('assigned','confirmed','cancelled')),
 created_at timestamptz not null default now(), unique(group_id,passenger_id), check(passenger_id is not null or booking_id is not null)
);
create index if not exists ticket_group_members_booking_idx on public.ticket_group_members(booking_id);
create index if not exists ticket_group_members_ticket_idx on public.ticket_group_members(ticket_sale_id);
do $$ declare t text; begin foreach t in array array['ticket_groups','ticket_sales','ticket_group_members'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('drop policy if exists %I on public.%I',t||'_read_active_crm',t);
 execute format('create policy %I on public.%I for select to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in (''admin'',''staff'',''accounts'')))',t||'_read_active_crm',t);
 execute format('drop policy if exists %I on public.%I',t||'_insert_operations',t);
 execute format('create policy %I on public.%I for insert to authenticated with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in (''admin'',''staff'')))',t||'_insert_operations',t);
 execute format('drop policy if exists %I on public.%I',t||'_update_operations',t);
 execute format('create policy %I on public.%I for update to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in (''admin'',''staff''))) with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in (''admin'',''staff'')))',t||'_update_operations',t);
 execute format('drop policy if exists %I on public.%I',t||'_delete_admin',t);
 execute format('create policy %I on public.%I for delete to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role=''admin''))',t||'_delete_admin',t);
end loop; end $$;
grant select,insert,update,delete on public.ticket_groups,public.ticket_sales,public.ticket_group_members to authenticated;
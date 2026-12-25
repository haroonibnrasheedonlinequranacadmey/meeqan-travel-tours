create table if not exists public.pilgrim_travel_documents (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.customers(id) on delete restrict,
 user_id uuid not null references auth.users(id) on delete cascade,
 booking_id uuid not null references public.bookings(id) on delete restrict,
 document_type text not null check(document_type in ('visa','flight_ticket','hotel_voucher','transport_voucher','itinerary','insurance','other')),
 title text not null check(length(trim(title)) between 2 and 160),
 description text,
 storage_path text not null unique,
 file_name text not null,
 mime_type text not null check(mime_type in ('application/pdf','image/jpeg','image/png','image/webp')),
 file_size bigint not null check(file_size>0 and file_size<=10485760),
 is_published boolean not null default false,
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists pilgrim_travel_documents_user_booking_idx on public.pilgrim_travel_documents(user_id,booking_id,created_at desc);
alter table public.pilgrim_travel_documents enable row level security;
drop policy if exists pilgrim_travel_documents_customer_read on public.pilgrim_travel_documents;
create policy pilgrim_travel_documents_customer_read on public.pilgrim_travel_documents for select to authenticated using (
 user_id=(select auth.uid()) and is_published=true and exists(select 1 from public.customer_accounts ca
 where ca.user_id=(select auth.uid()) and ca.customer_id=pilgrim_travel_documents.customer_id
 and ca.status='active' and (ca.expires_at is null or ca.expires_at>now())
 and (ca.booking_id is null or ca.booking_id=pilgrim_travel_documents.booking_id))
);
drop policy if exists pilgrim_travel_documents_staff_manage on public.pilgrim_travel_documents;
create policy pilgrim_travel_documents_staff_manage on public.pilgrim_travel_documents for all to authenticated
using ((select private.crm_role()) in ('admin','staff'))
with check ((select private.crm_role()) in ('admin','staff') and created_by=(select auth.uid()));

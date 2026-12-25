alter table public.vouchers
 add column if not exists group_name text, add column if not exists family_head text, add column if not exists branch text,
 add column if not exists visa_company text, add column if not exists makkah_hotel_id uuid references public.hotels(id) on delete set null,
 add column if not exists madinah_hotel_id uuid references public.hotels(id) on delete set null,
 add column if not exists voucher_date date not null default current_date;
create index if not exists vouchers_group_name_idx on public.vouchers(group_name);
create index if not exists vouchers_branch_idx on public.vouchers(branch);
create index if not exists vouchers_visa_company_idx on public.vouchers(visa_company);
create index if not exists vouchers_makkah_hotel_idx on public.vouchers(makkah_hotel_id);
create index if not exists vouchers_madinah_hotel_idx on public.vouchers(madinah_hotel_id);
create table if not exists public.hotel_room_inventory (
 id uuid primary key default gen_random_uuid(), hotel_id uuid not null references public.hotels(id) on delete cascade,
 room_type text not null, total_rooms integer not null check(total_rooms>0), default_rate numeric(14,2) not null default 0 check(default_rate>=0),
 currency text not null default 'SAR', active boolean not null default true, notes text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(hotel_id,room_type)
);
alter table public.hotel_room_inventory enable row level security;
drop policy if exists hotel_room_inventory_read_active_crm on public.hotel_room_inventory;
create policy hotel_room_inventory_read_active_crm on public.hotel_room_inventory for select to authenticated using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff','accounts')));
drop policy if exists hotel_room_inventory_insert_operations on public.hotel_room_inventory;
create policy hotel_room_inventory_insert_operations on public.hotel_room_inventory for insert to authenticated with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff')));
drop policy if exists hotel_room_inventory_update_operations on public.hotel_room_inventory;
create policy hotel_room_inventory_update_operations on public.hotel_room_inventory for update to authenticated using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff'))) with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff')));
drop policy if exists hotel_room_inventory_delete_admin on public.hotel_room_inventory;
create policy hotel_room_inventory_delete_admin on public.hotel_room_inventory for delete to authenticated using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role='admin'));
grant select,insert,update,delete on public.hotel_room_inventory to authenticated;
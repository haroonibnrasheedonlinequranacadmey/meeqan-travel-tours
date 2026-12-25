create table if not exists public.ticket_status_history (
 id uuid primary key default gen_random_uuid(), ticket_sale_id uuid not null references public.ticket_sales(id) on delete cascade,
 old_status text, new_status text not null, changed_by uuid references auth.users(id) on delete set null,
 changed_at timestamptz not null default now(), notes text
);
alter table public.ticket_status_history enable row level security;
drop policy if exists ticket_status_history_read_active_crm on public.ticket_status_history;
create policy ticket_status_history_read_active_crm on public.ticket_status_history for select to authenticated
using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff','accounts')));
drop policy if exists ticket_status_history_insert_operations on public.ticket_status_history;
create policy ticket_status_history_insert_operations on public.ticket_status_history for insert to authenticated
with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff')));
grant select,insert on public.ticket_status_history to authenticated;
create or replace function public.log_ticket_status_change()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
 if new.status is distinct from old.status then
  if new.status='issued' and (nullif(trim(coalesce(new.pnr,'')),'') is null or nullif(trim(coalesce(new.airline,'')),'') is null) then
   raise exception 'Airline and PNR are required before issuing a ticket';
  end if;
  insert into public.ticket_status_history(ticket_sale_id,old_status,new_status,changed_by) values(new.id,old.status,new.status,auth.uid());
  new.updated_at=now();
 end if;
 return new;
end $$;
drop trigger if exists ticket_status_audit on public.ticket_sales;
create trigger ticket_status_audit before update of status on public.ticket_sales for each row execute function public.log_ticket_status_change();
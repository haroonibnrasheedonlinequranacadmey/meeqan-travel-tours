create table if not exists public.ticket_supplier_links (
 id uuid primary key default gen_random_uuid(), ticket_sale_id uuid not null unique references public.ticket_sales(id) on delete cascade,
 supplier_transaction_id uuid not null unique references public.supplier_transactions(id) on delete restrict,
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
alter table public.ticket_supplier_links enable row level security;
drop policy if exists ticket_supplier_links_read_ops_finance on public.ticket_supplier_links;
create policy ticket_supplier_links_read_ops_finance on public.ticket_supplier_links for select to authenticated using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff','accounts')));
drop policy if exists ticket_supplier_links_insert_finance on public.ticket_supplier_links;
create policy ticket_supplier_links_insert_finance on public.ticket_supplier_links for insert to authenticated with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','accounts')));
grant select,insert on public.ticket_supplier_links to authenticated;
create index if not exists ticket_supplier_links_transaction_idx on public.ticket_supplier_links(supplier_transaction_id);
create index if not exists ticket_supplier_links_created_by_idx on public.ticket_supplier_links(created_by);
create or replace function public.post_ticket_supplier_bill(p_ticket_sale_id uuid)
returns uuid language plpgsql security invoker set search_path=public as $$
declare ts public.ticket_sales%rowtype; tx_id uuid; current_role text;
begin
 select role into current_role from public.profiles where id=auth.uid() and active=true;
 if current_role is null or current_role not in ('admin','accounts') then raise exception 'Only Admin or Accounts can post supplier bills'; end if;
 perform pg_advisory_xact_lock(hashtext('supplier:'||p_ticket_sale_id::text));
 select supplier_transaction_id into tx_id from public.ticket_supplier_links where ticket_sale_id=p_ticket_sale_id;
 if tx_id is not null then return tx_id; end if;
 select * into ts from public.ticket_sales where id=p_ticket_sale_id for update;
 if not found then raise exception 'Ticket record not found'; end if;
 if ts.status in ('void','refunded') then raise exception 'Void or refunded tickets cannot create supplier bills'; end if;
 if ts.supplier_id is null or coalesce(ts.supplier_cost,0)<=0 then raise exception 'Select a supplier and enter a supplier cost first'; end if;
 insert into public.supplier_transactions(supplier_id,booking_id,transaction_type,amount,currency,transaction_date,reference_number,notes,created_by)
 values(ts.supplier_id,ts.booking_id,'bill',ts.supplier_cost,ts.currency,coalesce(ts.issue_date,current_date),ts.ticket_number,'Air ticket supplier cost · '||coalesce(ts.airline,'')||' · PNR '||coalesce(ts.pnr,''),auth.uid()) returning id into tx_id;
 insert into public.ticket_supplier_links(ticket_sale_id,supplier_transaction_id,created_by) values(ts.id,tx_id,auth.uid());
 return tx_id;
end $$;
revoke all on function public.post_ticket_supplier_bill(uuid) from public,anon;
grant execute on function public.post_ticket_supplier_bill(uuid) to authenticated;
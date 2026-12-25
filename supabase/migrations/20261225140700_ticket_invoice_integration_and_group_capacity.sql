create table if not exists public.ticket_invoice_links (
 id uuid primary key default gen_random_uuid(), ticket_sale_id uuid not null unique references public.ticket_sales(id) on delete cascade,
 invoice_id uuid not null unique references public.invoices(id) on delete restrict,
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
alter table public.ticket_invoice_links enable row level security;
drop policy if exists ticket_invoice_links_read_finance_ops on public.ticket_invoice_links;
create policy ticket_invoice_links_read_finance_ops on public.ticket_invoice_links for select to authenticated using(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','staff','accounts')));
drop policy if exists ticket_invoice_links_insert_finance on public.ticket_invoice_links;
create policy ticket_invoice_links_insert_finance on public.ticket_invoice_links for insert to authenticated with check(exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.active=true and p.role in ('admin','accounts')));
grant select,insert on public.ticket_invoice_links to authenticated;
create index if not exists ticket_invoice_links_invoice_idx on public.ticket_invoice_links(invoice_id);
create or replace function public.create_ticket_invoice_from_sale(p_ticket_sale_id uuid)
returns uuid language plpgsql security invoker set search_path=public as $$
declare ts public.ticket_sales%rowtype; inv_id uuid; amount_total numeric(14,2); current_role text;
begin
 select role into current_role from public.profiles where id=auth.uid() and active=true;
 if current_role not in ('admin','accounts') then raise exception 'Only Admin or Accounts can create ticket invoices'; end if;
 perform pg_advisory_xact_lock(hashtext(p_ticket_sale_id::text));
 select invoice_id into inv_id from public.ticket_invoice_links where ticket_sale_id=p_ticket_sale_id;
 if inv_id is not null then return inv_id; end if;
 select * into ts from public.ticket_sales where id=p_ticket_sale_id for update;
 if not found then raise exception 'Ticket record not found'; end if;
 if ts.status in ('void','refunded') then raise exception 'Void or refunded tickets cannot be invoiced'; end if;
 amount_total:=coalesce(ts.fare,0)+coalesce(ts.taxes,0)+coalesce(ts.markup,0);
 if amount_total<=0 then raise exception 'Ticket sale total must be greater than zero'; end if;
 insert into public.invoices(customer_id,booking_id,issue_date,status,currency,subtotal,discount,tax,total,paid_amount,notes,created_by)
 values(ts.customer_id,ts.booking_id,coalesce(ts.issue_date,current_date),'sent',ts.currency,0,0,0,0,0,'Ticket '||ts.ticket_number||' · '||coalesce(ts.airline,'')||' · PNR '||coalesce(ts.pnr,''),auth.uid()) returning id into inv_id;
 insert into public.invoice_items(invoice_id,description,quantity,unit_price,line_total)
 values(inv_id,'Air ticket '||ts.ticket_number||' · '||ts.origin||' → '||ts.destination,1,amount_total,amount_total);
 insert into public.ticket_invoice_links(ticket_sale_id,invoice_id,created_by) values(ts.id,inv_id,auth.uid());
 return inv_id;
end $$;
revoke all on function public.create_ticket_invoice_from_sale(uuid) from public,anon;
grant execute on function public.create_ticket_invoice_from_sale(uuid) to authenticated;
create or replace function public.guard_ticket_group_capacity()
returns trigger language plpgsql security invoker set search_path=public as $$
declare cap integer; used integer;
begin
 perform pg_advisory_xact_lock(hashtext(new.group_id::text));
 select seat_capacity into cap from public.ticket_groups where id=new.group_id for update;
 if cap is null then raise exception 'Ticket group not found'; end if;
 select count(*)::integer into used from public.ticket_group_members where group_id=new.group_id and status<>'cancelled' and (TG_OP='INSERT' or id<>new.id);
 if new.status<>'cancelled' and used>=cap then raise exception 'Ticket group is full. Capacity: %',cap; end if;
 return new;
end $$;
drop trigger if exists ticket_group_capacity_guard on public.ticket_group_members;
create trigger ticket_group_capacity_guard before insert or update of group_id,status on public.ticket_group_members for each row execute function public.guard_ticket_group_capacity();
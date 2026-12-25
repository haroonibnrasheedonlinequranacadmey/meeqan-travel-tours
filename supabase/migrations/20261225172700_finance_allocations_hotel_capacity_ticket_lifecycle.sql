-- Enforce hotel room capacity for every write path, including direct table writes.
create or replace function private.guard_hotel_room_allocation_capacity()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare v_capacity integer; v_occupied integer;
begin
  if new.status not in ('reserved','checked_in') then return new; end if;
  if new.check_out <= new.check_in or new.rooms < 1 or new.guests < 1 then raise exception 'Hotel allocation dates, rooms and guests are invalid'; end if;
  perform 1 from public.hotel_room_inventory i where i.hotel_id=new.hotel_id and lower(btrim(i.room_type))=lower(btrim(new.room_type)) and i.active=true for update;
  select i.total_rooms into v_capacity from public.hotel_room_inventory i where i.hotel_id=new.hotel_id and lower(btrim(i.room_type))=lower(btrim(new.room_type)) and i.active=true;
  if v_capacity is null then raise exception 'No active room inventory exists for this hotel and room type'; end if;
  select coalesce(sum(a.rooms),0)::integer into v_occupied from public.hotel_room_allocations a
   where a.hotel_id=new.hotel_id and lower(btrim(a.room_type))=lower(btrim(new.room_type))
     and a.status in ('reserved','checked_in') and a.check_in<new.check_out and a.check_out>new.check_in
     and (tg_op='INSERT' or a.id<>new.id);
  if v_occupied+new.rooms>v_capacity then raise exception 'Hotel room capacity exceeded. Available rooms for these dates: %',greatest(v_capacity-v_occupied,0); end if;
  return new;
end;
$function$;
drop trigger if exists hotel_room_allocation_capacity_guard on public.hotel_room_allocations;
create trigger hotel_room_allocation_capacity_guard before insert or update of hotel_id,room_type,check_in,check_out,rooms,status on public.hotel_room_allocations for each row execute function private.guard_hotel_room_allocation_capacity();

create or replace function private.guard_hotel_inventory_capacity()
returns trigger language plpgsql security invoker set search_path = '' as $function$
declare v_occupied integer;
begin
  if new.total_rooms<1 then raise exception 'Room inventory must be at least one room'; end if;
  select coalesce(sum(a.rooms),0)::integer into v_occupied from public.hotel_room_allocations a
   where a.hotel_id=old.hotel_id and lower(btrim(a.room_type))=lower(btrim(old.room_type))
     and a.status in ('reserved','checked_in') and a.check_in<current_date+36500 and a.check_out>current_date;
  if new.total_rooms<v_occupied then raise exception 'Inventory cannot be reduced below % currently active/future allocated rooms',v_occupied; end if;
  if old.active and not new.active and v_occupied>0 then raise exception 'Inventory cannot be deactivated while active/future rooms are allocated'; end if;
  return new;
end;
$function$;
drop trigger if exists hotel_inventory_capacity_guard on public.hotel_room_inventory;
create trigger hotel_inventory_capacity_guard before update of total_rooms,active on public.hotel_room_inventory for each row execute function private.guard_hotel_inventory_capacity();

create table if not exists public.invoice_payment_allocations(id uuid primary key default gen_random_uuid(),invoice_id uuid not null references public.invoices(id) on delete restrict,payment_id uuid not null references public.payments(id) on delete restrict,amount numeric(14,2) not null check(amount>0),currency text not null,allocated_by uuid references auth.users(id),allocated_at timestamptz not null default now());
create index if not exists invoice_payment_allocations_invoice_idx on public.invoice_payment_allocations(invoice_id);
create index if not exists invoice_payment_allocations_payment_idx on public.invoice_payment_allocations(payment_id);
alter table public.invoice_payment_allocations enable row level security;
revoke all on public.invoice_payment_allocations from anon,public;
grant select,insert on public.invoice_payment_allocations to authenticated;
drop policy if exists invoice_payment_allocations_read_finance on public.invoice_payment_allocations;
create policy invoice_payment_allocations_read_finance on public.invoice_payment_allocations for select to authenticated using(private.crm_role() in ('admin','accounts'));
drop policy if exists invoice_payment_allocations_insert_finance on public.invoice_payment_allocations;
create policy invoice_payment_allocations_insert_finance on public.invoice_payment_allocations for insert to authenticated with check(private.crm_role() in ('admin','accounts') and allocated_by=auth.uid());

create or replace function public.allocate_customer_payment(p_payment_id uuid,p_invoice_id uuid,p_amount numeric)
returns uuid language plpgsql security invoker set search_path = '' as $function$
declare v_payment public.payments%rowtype; v_invoice public.invoices%rowtype; v_payment_allocated numeric(14,2); v_id uuid;
begin
  if auth.uid() is null or private.crm_role() not in ('admin','accounts') then raise exception 'Only active Admin or Accounts can allocate customer payments' using errcode='42501'; end if;
  if p_amount is null or p_amount<=0 then raise exception 'Allocation amount must be greater than zero'; end if;
  select * into v_invoice from public.invoices where id=p_invoice_id for update;
  if not found then raise exception 'Invoice not found'; end if;
  select * into v_payment from public.payments where id=p_payment_id for update;
  if not found then raise exception 'Payment not found'; end if;
  if v_payment.status<>'verified' then raise exception 'Only verified payments can be allocated'; end if;
  if v_payment.invoice_id is not null then raise exception 'This payment already uses the legacy invoice link. Clear/review that link before allocating it here.'; end if;
  if v_invoice.status in ('draft','cancelled') then raise exception 'Only sent or active invoices can receive allocations'; end if;
  if upper(v_payment.currency)<>upper(v_invoice.currency) then raise exception 'Payment and invoice currencies must match'; end if;
  select coalesce(sum(a.amount),0) into v_payment_allocated from public.invoice_payment_allocations a where a.payment_id=p_payment_id;
  if v_payment_allocated+p_amount>v_payment.amount then raise exception 'Allocation exceeds the unallocated payment balance of %',v_payment.amount-v_payment_allocated; end if;
  if v_invoice.paid_amount+p_amount>v_invoice.total then raise exception 'Allocation exceeds the invoice outstanding balance of %',v_invoice.total-v_invoice.paid_amount; end if;
  insert into public.invoice_payment_allocations(invoice_id,payment_id,amount,currency,allocated_by) values(p_invoice_id,p_payment_id,p_amount,v_invoice.currency,auth.uid()) returning id into v_id;
  update public.invoices set paid_amount=paid_amount+p_amount,status=case when paid_amount+p_amount>=total then 'paid' else 'partial' end,updated_at=now() where id=p_invoice_id;
  return v_id;
end;
$function$;
revoke all on function public.allocate_customer_payment(uuid,uuid,numeric) from public,anon;
grant execute on function public.allocate_customer_payment(uuid,uuid,numeric) to authenticated;

create table if not exists public.supplier_transaction_allocations(id uuid primary key default gen_random_uuid(),bill_transaction_id uuid not null references public.supplier_transactions(id) on delete restrict,payment_transaction_id uuid not null references public.supplier_transactions(id) on delete restrict,amount numeric(14,2) not null check(amount>0),currency text not null,allocated_by uuid references auth.users(id),allocated_at timestamptz not null default now(),check(bill_transaction_id<>payment_transaction_id));
create index if not exists supplier_allocations_bill_idx on public.supplier_transaction_allocations(bill_transaction_id);
create index if not exists supplier_allocations_payment_idx on public.supplier_transaction_allocations(payment_transaction_id);
alter table public.supplier_transaction_allocations enable row level security;
revoke all on public.supplier_transaction_allocations from anon,public;
grant select,insert on public.supplier_transaction_allocations to authenticated;
drop policy if exists supplier_allocations_read_finance on public.supplier_transaction_allocations;
create policy supplier_allocations_read_finance on public.supplier_transaction_allocations for select to authenticated using(private.crm_role() in ('admin','accounts'));
drop policy if exists supplier_allocations_insert_finance on public.supplier_transaction_allocations;
create policy supplier_allocations_insert_finance on public.supplier_transaction_allocations for insert to authenticated with check(private.crm_role() in ('admin','accounts') and allocated_by=auth.uid());

create or replace function public.allocate_supplier_payment(p_payment_transaction_id uuid,p_bill_transaction_id uuid,p_amount numeric)
returns uuid language plpgsql security invoker set search_path = '' as $function$
declare v_bill public.supplier_transactions%rowtype; v_payment public.supplier_transactions%rowtype; v_payment_allocated numeric(14,2); v_bill_allocated numeric(14,2); v_id uuid;
begin
  if auth.uid() is null or private.crm_role() not in ('admin','accounts') then raise exception 'Only active Admin or Accounts can allocate supplier payments' using errcode='42501'; end if;
  if p_amount is null or p_amount<=0 then raise exception 'Allocation amount must be greater than zero'; end if;
  select * into v_bill from public.supplier_transactions where id=p_bill_transaction_id for update;
  if not found then raise exception 'Supplier bill not found'; end if;
  select * into v_payment from public.supplier_transactions where id=p_payment_transaction_id for update;
  if not found then raise exception 'Supplier payment not found'; end if;
  if v_bill.transaction_type<>'bill' or v_payment.transaction_type<>'payment' then raise exception 'Allocation requires one bill and one supplier payment'; end if;
  if v_bill.supplier_id<>v_payment.supplier_id then raise exception 'Bill and payment must belong to the same supplier'; end if;
  if upper(v_bill.currency)<>upper(v_payment.currency) then raise exception 'Bill and payment currencies must match'; end if;
  select coalesce(sum(a.amount),0) into v_payment_allocated from public.supplier_transaction_allocations a where a.payment_transaction_id=p_payment_transaction_id;
  select coalesce(sum(a.amount),0) into v_bill_allocated from public.supplier_transaction_allocations a where a.bill_transaction_id=p_bill_transaction_id;
  if v_payment_allocated+p_amount>v_payment.amount then raise exception 'Allocation exceeds supplier payment unallocated balance of %',v_payment.amount-v_payment_allocated; end if;
  if v_bill_allocated+p_amount>v_bill.amount then raise exception 'Allocation exceeds supplier bill outstanding balance of %',v_bill.amount-v_bill_allocated; end if;
  insert into public.supplier_transaction_allocations(bill_transaction_id,payment_transaction_id,amount,currency,allocated_by) values(p_bill_transaction_id,p_payment_transaction_id,p_amount,v_bill.currency,auth.uid()) returning id into v_id;
  return v_id;
end;
$function$;
revoke all on function public.allocate_supplier_payment(uuid,uuid,numeric) from public,anon;
grant execute on function public.allocate_supplier_payment(uuid,uuid,numeric) to authenticated;

alter table public.bank_transactions add column if not exists statement_reference text,add column if not exists reconciled_at timestamptz,add column if not exists reconciled_by uuid references auth.users(id);
create or replace function public.set_bank_transaction_reconciliation(p_bank_transaction_id uuid,p_reconciliation_status text,p_statement_reference text default null)
returns void language plpgsql security invoker set search_path = '' as $function$
begin
  if auth.uid() is null or private.crm_role() not in ('admin','accounts') then raise exception 'Only active Admin or Accounts can reconcile bank transactions' using errcode='42501'; end if;
  if p_reconciliation_status not in ('reconciled','unreconciled') then raise exception 'Choose reconciled or unreconciled'; end if;
  perform 1 from public.bank_transactions where id=p_bank_transaction_id for update;
  if not found then raise exception 'Bank transaction not found'; end if;
  if p_reconciliation_status='reconciled' then
    update public.bank_transactions set reconciliation_status='reconciled',statement_reference=nullif(btrim(p_statement_reference),''),reconciled_at=now(),reconciled_by=auth.uid() where id=p_bank_transaction_id;
  else
    if private.crm_role()<>'admin' then raise exception 'Only Admin can undo a bank reconciliation' using errcode='42501'; end if;
    update public.bank_transactions set reconciliation_status='unreconciled',statement_reference=null,reconciled_at=null,reconciled_by=null where id=p_bank_transaction_id;
  end if;
end;
$function$;
revoke all on function public.set_bank_transaction_reconciliation(uuid,text,text) from public,anon;
grant execute on function public.set_bank_transaction_reconciliation(uuid,text,text) to authenticated;

create or replace function public.log_ticket_status_change()
returns trigger language plpgsql security invoker set search_path = '' as $function$
declare v_role text;
begin
  v_role:=private.crm_role();
  if auth.uid() is null or v_role not in ('admin','staff') then raise exception 'Only active Admin or Staff can create or change ticket records' using errcode='42501'; end if;
  if tg_op='INSERT' then
    if new.status not in ('reserved','issued') then raise exception 'New tickets must start as reserved or issued'; end if;
    if new.status='issued' and (nullif(btrim(coalesce(new.pnr,'')),'') is null or nullif(btrim(coalesce(new.airline,'')),'') is null) then raise exception 'Airline and PNR are required before issuing a ticket'; end if;
    return new;
  end if;
  if new.status is distinct from old.status then
    if old.status='reserved' and new.status in ('issued','void') then null;
    elsif old.status='issued' and new.status in ('void','refunded') and v_role='admin' then null;
    else raise exception 'Invalid ticket status transition from % to %',old.status,new.status;
    end if;
    if new.status='issued' and (nullif(btrim(coalesce(new.pnr,'')),'') is null or nullif(btrim(coalesce(new.airline,'')),'') is null) then raise exception 'Airline and PNR are required before issuing a ticket'; end if;
    insert into public.ticket_status_history(ticket_sale_id,old_status,new_status,changed_by) values(new.id,old.status,new.status,auth.uid());
    new.updated_at:=now();
  end if;
  return new;
end;
$function$;

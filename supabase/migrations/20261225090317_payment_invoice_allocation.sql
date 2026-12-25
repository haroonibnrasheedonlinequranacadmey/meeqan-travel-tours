-- Link payments to invoices and maintain invoice paid balances from verified payments.
alter table public.payments
  add column if not exists invoice_id uuid references public.invoices(id) on delete set null;
create index if not exists payments_invoice_id_idx on public.payments(invoice_id);

create or replace function private.sync_payment_invoice_reference()
returns trigger language plpgsql set search_path = ''
as $$
declare v_customer_id uuid; v_booking_id uuid; v_currency text;
begin
  if new.invoice_id is null then return new; end if;
  select i.customer_id,i.booking_id,i.currency
    into v_customer_id,v_booking_id,v_currency
    from public.invoices i where i.id=new.invoice_id;
  if not found then raise exception 'Selected invoice does not exist or is not accessible.'; end if;
  if new.currency is distinct from v_currency then
    raise exception 'Payment currency must match the linked invoice currency (%).',v_currency;
  end if;
  if new.customer_id is not null and new.customer_id is distinct from v_customer_id then
    raise exception 'Payment customer must match the linked invoice customer.';
  end if;
  if new.booking_id is not null and new.booking_id is distinct from v_booking_id then
    raise exception 'Payment booking must match the linked invoice booking.';
  end if;
  new.customer_id := coalesce(new.customer_id,v_customer_id);
  new.booking_id := coalesce(new.booking_id,v_booking_id);
  return new;
end;
$$;

create or replace function private.recalculate_invoice_paid_amount()
returns trigger language plpgsql set search_path = ''
as $$
declare v_old_id uuid; v_new_id uuid;
begin
  if tg_op <> 'INSERT' then v_old_id := old.invoice_id; end if;
  if tg_op <> 'DELETE' then v_new_id := new.invoice_id; end if;
  if v_old_id is not null then
    update public.invoices i
      set paid_amount=coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_old_id and lower(p.status)='verified'),0),
          status=case
            when coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_old_id and lower(p.status)='verified'),0) >= i.total and i.total > 0 then 'paid'
            when coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_old_id and lower(p.status)='verified'),0) > 0 then 'partial'
            when i.status in ('paid','partial') then 'sent'
            else i.status end,
          updated_at=now()
      where i.id=v_old_id;
  end if;
  if v_new_id is not null and v_new_id is distinct from v_old_id then
    update public.invoices i
      set paid_amount=coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_new_id and lower(p.status)='verified'),0),
          status=case
            when coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_new_id and lower(p.status)='verified'),0) >= i.total and i.total > 0 then 'paid'
            when coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_new_id and lower(p.status)='verified'),0) > 0 then 'partial'
            when i.status in ('paid','partial') then 'sent'
            else i.status end,
          updated_at=now()
      where i.id=v_new_id;
  elsif v_new_id is not null and v_old_id is null then
    update public.invoices i
      set paid_amount=coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_new_id and lower(p.status)='verified'),0),
          status=case
            when coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_new_id and lower(p.status)='verified'),0) >= i.total and i.total > 0 then 'paid'
            when coalesce((select sum(p.amount) from public.payments p where p.invoice_id=v_new_id and lower(p.status)='verified'),0) > 0 then 'partial'
            when i.status in ('paid','partial') then 'sent'
            else i.status end,
          updated_at=now()
      where i.id=v_new_id;
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end;
$$;

drop trigger if exists payments_sync_invoice_link on public.payments;
create trigger payments_sync_invoice_link before insert or update on public.payments
for each row execute function private.sync_payment_invoice_reference();

drop trigger if exists payments_recalculate_invoice on public.payments;
create trigger payments_recalculate_invoice after insert or update or delete on public.payments
for each row execute function private.recalculate_invoice_paid_amount();
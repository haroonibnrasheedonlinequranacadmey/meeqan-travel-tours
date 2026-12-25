-- Server-calculated line totals and parent document totals.
-- Trigger functions live in the non-exposed private schema and run as invoker.
create or replace function private.set_quotation_item_line_total()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.quantity <= 0 or new.unit_price < 0 then
    raise exception 'Quantity must be greater than zero and unit price cannot be negative.';
  end if;
  new.line_total := round(new.quantity * new.unit_price, 2);
  return new;
end;
$$;

create or replace function private.recalculate_quotation_totals()
returns trigger language plpgsql set search_path = ''
as $$
declare v_old_id uuid; v_new_id uuid;
begin
  if tg_op <> 'INSERT' then v_old_id := old.quotation_id; end if;
  if tg_op <> 'DELETE' then v_new_id := new.quotation_id; end if;
  if v_old_id is not null then
    update public.quotations q
      set subtotal = coalesce((select sum(qi.line_total) from public.quotation_items qi where qi.quotation_id=v_old_id),0),
          total = greatest(coalesce((select sum(qi.line_total) from public.quotation_items qi where qi.quotation_id=v_old_id),0)-q.discount+q.tax,0),
          updated_at = now()
      where q.id=v_old_id;
  end if;
  if v_new_id is not null and v_new_id is distinct from v_old_id then
    update public.quotations q
      set subtotal = coalesce((select sum(qi.line_total) from public.quotation_items qi where qi.quotation_id=v_new_id),0),
          total = greatest(coalesce((select sum(qi.line_total) from public.quotation_items qi where qi.quotation_id=v_new_id),0)-q.discount+q.tax,0),
          updated_at = now()
      where q.id=v_new_id;
  elsif v_new_id is not null and v_old_id is null then
    update public.quotations q
      set subtotal = coalesce((select sum(qi.line_total) from public.quotation_items qi where qi.quotation_id=v_new_id),0),
          total = greatest(coalesce((select sum(qi.line_total) from public.quotation_items qi where qi.quotation_id=v_new_id),0)-q.discount+q.tax,0),
          updated_at = now()
      where q.id=v_new_id;
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end;
$$;

create or replace function private.set_invoice_item_line_total()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.quantity <= 0 or new.unit_price < 0 then
    raise exception 'Quantity must be greater than zero and unit price cannot be negative.';
  end if;
  new.line_total := round(new.quantity * new.unit_price, 2);
  return new;
end;
$$;

create or replace function private.recalculate_invoice_totals()
returns trigger language plpgsql set search_path = ''
as $$
declare v_old_id uuid; v_new_id uuid;
begin
  if tg_op <> 'INSERT' then v_old_id := old.invoice_id; end if;
  if tg_op <> 'DELETE' then v_new_id := new.invoice_id; end if;
  if v_old_id is not null then
    update public.invoices i
      set subtotal = coalesce((select sum(ii.line_total) from public.invoice_items ii where ii.invoice_id=v_old_id),0),
          total = greatest(coalesce((select sum(ii.line_total) from public.invoice_items ii where ii.invoice_id=v_old_id),0)-i.discount+i.tax,0),
          updated_at = now()
      where i.id=v_old_id;
  end if;
  if v_new_id is not null and v_new_id is distinct from v_old_id then
    update public.invoices i
      set subtotal = coalesce((select sum(ii.line_total) from public.invoice_items ii where ii.invoice_id=v_new_id),0),
          total = greatest(coalesce((select sum(ii.line_total) from public.invoice_items ii where ii.invoice_id=v_new_id),0)-i.discount+i.tax,0),
          updated_at = now()
      where i.id=v_new_id;
  elsif v_new_id is not null and v_old_id is null then
    update public.invoices i
      set subtotal = coalesce((select sum(ii.line_total) from public.invoice_items ii where ii.invoice_id=v_new_id),0),
          total = greatest(coalesce((select sum(ii.line_total) from public.invoice_items ii where ii.invoice_id=v_new_id),0)-i.discount+i.tax,0),
          updated_at = now()
      where i.id=v_new_id;
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end;
$$;

drop trigger if exists quotation_items_set_line_total on public.quotation_items;
create trigger quotation_items_set_line_total before insert or update of quantity,unit_price on public.quotation_items
for each row execute function private.set_quotation_item_line_total();
drop trigger if exists quotation_items_recalculate_parent on public.quotation_items;
create trigger quotation_items_recalculate_parent after insert or update or delete on public.quotation_items
for each row execute function private.recalculate_quotation_totals();

drop trigger if exists invoice_items_set_line_total on public.invoice_items;
create trigger invoice_items_set_line_total before insert or update of quantity,unit_price on public.invoice_items
for each row execute function private.set_invoice_item_line_total();
drop trigger if exists invoice_items_recalculate_parent on public.invoice_items;
create trigger invoice_items_recalculate_parent after insert or update or delete on public.invoice_items
for each row execute function private.recalculate_invoice_totals();
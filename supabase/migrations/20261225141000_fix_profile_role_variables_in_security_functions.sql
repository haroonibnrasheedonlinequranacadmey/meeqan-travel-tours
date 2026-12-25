create or replace function public.create_ticket_invoice_from_sale(p_ticket_sale_id uuid)
returns uuid language plpgsql security invoker set search_path=public as $$
declare ts public.ticket_sales%rowtype; inv_id uuid; amount_total numeric(14,2); v_profile_role text;
begin
 select p.role into v_profile_role from public.profiles p where p.id=auth.uid() and p.active=true;
 if v_profile_role is null or v_profile_role not in ('admin','accounts') then raise exception 'Only Admin or Accounts can create ticket invoices'; end if;
 perform pg_advisory_xact_lock(hashtext(p_ticket_sale_id::text));
 select l.invoice_id into inv_id from public.ticket_invoice_links l where l.ticket_sale_id=p_ticket_sale_id;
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
create or replace function public.guard_voucher_lifecycle()
returns trigger language plpgsql security invoker set search_path=public as $$
declare v_profile_role text;
begin
 select p.role into v_profile_role from public.profiles p where p.id=auth.uid() and p.active=true;
 if v_profile_role is null or v_profile_role not in ('admin','staff') then raise exception 'Not allowed to manage vouchers'; end if;
 if TG_OP='INSERT' then
  if new.status in ('Final','Void') and v_profile_role<>'admin' then raise exception 'Only an Admin can create a Final or Void voucher'; end if;
  return new;
 end if;
 if old.status='Final' and v_profile_role<>'admin' then raise exception 'Final vouchers can only be edited by an Admin'; end if;
 if old.status='Void' and v_profile_role<>'admin' then raise exception 'Void vouchers are locked'; end if;
 if new.status='Void' and v_profile_role<>'admin' then raise exception 'Only an Admin can void a voucher'; end if;
 if new.status is distinct from old.status then insert into public.voucher_status_history(voucher_id,old_status,new_status,changed_by) values(new.id,old.status,new.status,auth.uid()); end if;
 new.updated_at=now(); return new;
end $$;
create or replace function public.post_ticket_supplier_bill(p_ticket_sale_id uuid)
returns uuid language plpgsql security invoker set search_path=public as $$
declare ts public.ticket_sales%rowtype; tx_id uuid; v_profile_role text;
begin
 select p.role into v_profile_role from public.profiles p where p.id=auth.uid() and p.active=true;
 if v_profile_role is null or v_profile_role not in ('admin','accounts') then raise exception 'Only Admin or Accounts can post supplier bills'; end if;
 perform pg_advisory_xact_lock(hashtext('supplier:'||p_ticket_sale_id::text));
 select l.supplier_transaction_id into tx_id from public.ticket_supplier_links l where l.ticket_sale_id=p_ticket_sale_id;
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
create or replace function public.log_ticket_status_change()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
 if new.status='issued' and (nullif(trim(coalesce(new.pnr,'')),'') is null or nullif(trim(coalesce(new.airline,'')),'') is null) then raise exception 'Airline and PNR are required before issuing a ticket'; end if;
 if TG_OP='UPDATE' and new.status is distinct from old.status then
  insert into public.ticket_status_history(ticket_sale_id,old_status,new_status,changed_by) values(new.id,old.status,new.status,auth.uid());
  new.updated_at=now();
 end if;
 return new;
end $$;
drop trigger if exists ticket_status_audit on public.ticket_sales;
create trigger ticket_status_audit before insert or update of status on public.ticket_sales for each row execute function public.log_ticket_status_change();
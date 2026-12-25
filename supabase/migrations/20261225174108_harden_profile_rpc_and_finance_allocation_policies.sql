create or replace function private.update_my_profile_contact(p_address text,p_mobile text,p_phone text)
returns void language plpgsql security definer set search_path = '' as $function$
begin
 if auth.uid() is null then raise exception 'Authentication required' using errcode='42501'; end if;
 if length(coalesce(p_address,''))>500 or length(coalesce(p_mobile,''))>40 or length(coalesce(p_phone,''))>40 then raise exception 'Profile contact details exceed the allowed length'; end if;
 update public.profiles set address=nullif(btrim(p_address),''),mobile=nullif(btrim(p_mobile),''),phone=nullif(btrim(p_phone),'') where id=auth.uid();
 if not found then raise exception 'Signed-in profile was not found'; end if;
end;
$function$;
revoke all on function private.update_my_profile_contact(text,text,text) from public,anon;
grant usage on schema private to authenticated;
grant execute on function private.update_my_profile_contact(text,text,text) to authenticated;
create or replace function public.update_my_profile_contact(p_address text,p_mobile text,p_phone text)
returns void language plpgsql security invoker set search_path = '' as $function$
begin perform private.update_my_profile_contact(p_address,p_mobile,p_phone); end;
$function$;
revoke all on function public.update_my_profile_contact(text,text,text) from public,anon;
grant execute on function public.update_my_profile_contact(text,text,text) to authenticated;
drop policy if exists invoice_payment_allocations_read_finance on public.invoice_payment_allocations;
create policy invoice_payment_allocations_read_finance on public.invoice_payment_allocations for select to authenticated using ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists invoice_payment_allocations_insert_finance on public.invoice_payment_allocations;
create policy invoice_payment_allocations_insert_finance on public.invoice_payment_allocations for insert to authenticated with check ((select private.crm_role()) in ('admin','accounts') and allocated_by=(select auth.uid()));
drop policy if exists supplier_allocations_read_finance on public.supplier_transaction_allocations;
create policy supplier_allocations_read_finance on public.supplier_transaction_allocations for select to authenticated using ((select private.crm_role()) in ('admin','accounts'));
drop policy if exists supplier_allocations_insert_finance on public.supplier_transaction_allocations;
create policy supplier_allocations_insert_finance on public.supplier_transaction_allocations for insert to authenticated with check ((select private.crm_role()) in ('admin','accounts') and allocated_by=(select auth.uid()));
create index if not exists bank_transactions_reconciled_by_idx on public.bank_transactions(reconciled_by);
create index if not exists invoice_payment_allocations_allocated_by_idx on public.invoice_payment_allocations(allocated_by);
create index if not exists supplier_allocations_allocated_by_idx on public.supplier_transaction_allocations(allocated_by);

create or replace function private.notify_pilgrim_document_published()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  if new.is_published then
   insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
   values(new.customer_id,new.user_id,new.booking_id,'document','A new travel document is ready',new.title||' is now available in your Meeqan portal.');
  end if;
 elsif tg_op='UPDATE' then
  if new.is_published and old.is_published is distinct from true then
   insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
   values(new.customer_id,new.user_id,new.booking_id,'document','A new travel document is ready',new.title||' is now available in your Meeqan portal.');
  end if;
 end if;
 return new;
end;
$$;
create or replace function private.notify_pilgrim_voucher_final()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_user_id uuid;
begin
 if tg_op='INSERT' then
  if new.status in ('Final','Confirmed') then
   select ca.user_id into v_user_id from public.customer_accounts ca where ca.customer_id=new.customer_id and ca.booking_id=new.booking_id limit 1;
   if v_user_id is not null then
    insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
    values(new.customer_id,v_user_id,new.booking_id,'voucher','Your official voucher is ready','Voucher '||coalesce(new.voucher_number,'')||' is available in your Meeqan portal.');
   end if;
  end if;
 elsif tg_op='UPDATE' then
  if new.status in ('Final','Confirmed') and old.status is distinct from new.status then
   select ca.user_id into v_user_id from public.customer_accounts ca where ca.customer_id=new.customer_id and ca.booking_id=new.booking_id limit 1;
   if v_user_id is not null then
    insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
    values(new.customer_id,v_user_id,new.booking_id,'voucher','Your official voucher is ready','Voucher '||coalesce(new.voucher_number,'')||' is available in your Meeqan portal.');
   end if;
  end if;
 end if;
 return new;
end;
$$;

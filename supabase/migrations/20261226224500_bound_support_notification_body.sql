create or replace function private.notify_pilgrim_support_reply()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.admin_reply is distinct from old.admin_reply or new.status is distinct from old.status then
  insert into public.pilgrim_notifications(customer_id,user_id,booking_id,category,title,body)
  values(new.customer_id,new.user_id,new.booking_id,'support','Meeqan support updated your request',
   left(coalesce(nullif(new.admin_reply,''),'Your request status is now '||new.status||'.'),1000));
 end if;
 return new;
end;
$$;

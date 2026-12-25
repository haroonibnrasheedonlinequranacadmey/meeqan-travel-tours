alter table public.profiles
  add column if not exists address text,
  add column if not exists mobile text,
  add column if not exists phone text;

create or replace function public.update_my_profile_contact(
  p_address text,
  p_mobile text,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if length(coalesce(p_address,'')) > 500
     or length(coalesce(p_mobile,'')) > 40
     or length(coalesce(p_phone,'')) > 40 then
    raise exception 'Profile contact details exceed the allowed length';
  end if;
  update public.profiles
     set address = nullif(btrim(p_address),''),
         mobile = nullif(btrim(p_mobile),''),
         phone = nullif(btrim(p_phone),'')
   where id = auth.uid();
  if not found then raise exception 'Signed-in profile was not found'; end if;
end;
$function$;

revoke all on function public.update_my_profile_contact(text,text,text) from public, anon;
grant execute on function public.update_my_profile_contact(text,text,text) to authenticated;

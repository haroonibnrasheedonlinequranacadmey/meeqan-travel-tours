-- Enforce invitation-only customer portal access at the database trigger boundary.
-- User-editable Auth metadata must never create a customer identity or portal mapping.
create or replace function public.handle_new_crm_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_full_name text;
begin
  v_full_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'Meeqan User'
  );

  insert into public.profiles (id, full_name, email, role, active, status)
  values (new.id, v_full_name, new.email, 'staff', false, 'Inactive')
  on conflict (id) do nothing;

  -- Deliberately do not read account_type or any user-editable metadata to
  -- create/link customers. Only the Admin-verified Edge Function using the
  -- service role can create customer_accounts mappings.
  return new;
end;
$function$;

comment on function public.handle_new_crm_user() is
  'Creates only an inactive staff profile for new Auth users. Customer portal access is granted exclusively by the Admin invitation Edge Function.';

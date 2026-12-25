create or replace function public.handle_new_crm_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role, active, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    'staff',
    false,
    'Inactive'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_crm_user() from public;
revoke all on function public.handle_new_crm_user() from anon, authenticated;

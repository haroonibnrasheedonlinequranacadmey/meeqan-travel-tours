drop policy if exists profile_admin_manage on public.profiles;

create policy profile_admin_insert
on public.profiles
for insert
to authenticated
with check ((select private.crm_role()) = 'admin');

create policy profile_admin_update
on public.profiles
for update
to authenticated
using ((select private.crm_role()) = 'admin')
with check ((select private.crm_role()) = 'admin');

create policy profile_admin_delete
on public.profiles
for delete
to authenticated
using ((select private.crm_role()) = 'admin');

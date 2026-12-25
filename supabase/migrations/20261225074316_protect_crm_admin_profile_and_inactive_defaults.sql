drop policy if exists profile_admin_insert on public.profiles;
create policy profile_admin_insert
on public.profiles
for insert
to authenticated
with check (
  (select private.crm_role()) = 'admin'
  and role in ('staff','accounts')
  and active = false
);

drop policy if exists profile_admin_update on public.profiles;
create policy profile_admin_update
on public.profiles
for update
to authenticated
using (
  (select private.crm_role()) = 'admin'
  and role <> 'admin'
)
with check (
  (select private.crm_role()) = 'admin'
  and role in ('staff','accounts')
);

drop policy if exists profile_admin_delete on public.profiles;
create policy profile_admin_delete
on public.profiles
for delete
to authenticated
using (
  (select private.crm_role()) = 'admin'
  and role <> 'admin'
);

alter table public.profiles alter column active set default false;
alter table public.profiles alter column status set default 'Inactive';

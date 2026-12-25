-- Restrict company-wide CRM settings to active administrators.
-- The previous policy allowed staff to write settings through the Data API.
drop policy if exists "meeqan_crm_access" on public.crm_settings;

create policy "crm_settings_admin_all"
on public.crm_settings
for all
to authenticated
using ((select private.crm_role()) = 'admin')
with check ((select private.crm_role()) = 'admin');

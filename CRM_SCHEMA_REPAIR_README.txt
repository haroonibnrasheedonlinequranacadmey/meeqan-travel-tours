MEEQAN CRM — LIVE DATABASE COMPATIBILITY NOTE

The existing Meeqan Travel & Tours Supabase project is connected to the CRM frontend. The project already has its own live schema and RLS policies.

IMPORTANT:
- Do not run the legacy SQL scripts in crm-meeqan/sql/00_core.sql through 04_payments_notifications_settings.sql against the live project. They describe an older schema and may create conflicting/duplicate tables.
- Do not run older repair scripts that create replacement tables.
- Existing public tables have RLS enabled. Preserve the current policies and data unless a reviewed change is specifically required.
- Browser code must use only the Supabase publishable key. Never expose service_role or secret keys.

Authentication:
- CRM login and password recovery use Supabase Auth.
- CRM routes require a valid session and an active public.profiles record.
- Existing database roles are admin, staff, and accounts.
- New Auth users receive an Inactive default staff profile through the on_auth_user_created_crm trigger. Only the verified Admin invitation function activates an invited account.
- The trigger function cannot be invoked directly by anon or authenticated API roles.

Production items still requiring dashboard configuration or testing:
- Enable leaked-password protection in Supabase Auth settings.
- Verify email and password-reset delivery/redirect URLs.
- Test sign-in, recovery, staff provisioning, and each role's access before storing real customer/passport/visa/payment data.
- Admin-only audit logging and automatic inquiry, booking, payment, and visa status notifications are configured.

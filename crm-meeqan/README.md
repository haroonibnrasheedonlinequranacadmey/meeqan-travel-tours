# Meeqan Travel & Tours — CRM

This is the private CRM workspace. It is separate from the public marketing website.

## Pages and modules
- `crm-login.html` — staff login and password recovery
- `dashboard.html`, `notifications.html`
- `customers.html`, `inquiries.html`, `bookings.html`
- `packages.html` (includes the live-data Package Pricing Calculator), `hotels.html`, `flights.html`, `transport.html`, `visas.html`, `tours.html`
- `payments.html`, `staff.html`, `reports.html`, `operations-reports.html` (including six KSA report modes), `travel-operations.html`, `ticketing.html`, `admin-center.html`, `employee-portal.html`, `accounts.html`, `vouchers.html`, `website-content.html`, `settings.html`
- Shared styles and scripts are under `assets/`.

## Authentication and protected routes
- Supabase Auth email/password login and password reset are connected.
- Every CRM page checks for a valid Supabase session and an active `public.profiles` row before initializing.
- Logout clears the Supabase session.
- Public self-registration is intentionally not available; this is an authorized-staff CRM.
- Admins can invite Staff or Accounts from Staff Management. The `invite-crm-staff` Edge Function validates the caller's JWT and active Admin profile before sending an Auth invitation; the `on_auth_user_created_crm` trigger creates an Inactive profile and the function activates it with the requested non-admin role.
- Existing database roles are `admin`, `staff`, and `accounts`. The current owner profile is admin.
- Role checks in the browser are convenience controls only; Supabase RLS policies enforce access to database rows.

## Existing Supabase project
Project ref: `jrzxymykwcelpxxkbwlz`

The project already contains the CRM schema. Do not run the old `sql/00_core.sql` through `sql/04_payments_notifications_settings.sql` files against this live project: those scripts describe an older, incompatible schema and include duplicate table names. Do not run any legacy repair script that creates replacement tables.

## Security and production checklist
- Keep only the publishable key in `assets/js/supabase-config.js`. Never expose a secret/service-role key in browser code.
- Production audit on 2026-12-25: RLS enabled on all 55 public tables (188 policies). The only anonymous SELECT policy is the published-only public Website CMS policy; public inquiry INSERT remains intentional.
- Profile creation runs through a database trigger; the trigger function is not directly executable by anon/authenticated API roles.
- Enable leaked-password protection in Supabase Auth settings (currently disabled; shown as Action required in CRM Settings).
- Verify email confirmation and password-reset redirect URLs in the Supabase Dashboard.
- Admin-only audit logging and automatic notifications for inquiry, booking, payment, and visa status changes are configured. Audit entries record changed column names, not sensitive field values.
- Test each role and every CRM workflow before entering real customer, passport, visa, or payment data.

## Deployment
GitHub Pages hosts the static frontend. The public website links to `/crm-login.html`; successful login redirects to this protected CRM directory.

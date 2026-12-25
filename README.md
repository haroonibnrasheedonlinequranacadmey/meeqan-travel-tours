# Meeqan Travel & Tours

Public travel website and private staff CRM for Meeqan Travel & Tours.

## Public website
The marketing website is a static GitHub Pages site. Main pages include Home, About, Hajj & Umrah packages, hotels, flights, tours, services, visa information, transport, companies, careers, and contact.

## Customer portal (in development on feature branch)\n- Customer entry: `customer-portal.html`\n- Customer sign-up creates a separate customer record and trusted Auth-to-customer mapping through the database trigger.\n- Customer data is read-only and scoped by RLS to the signed-in customer's linked record.\n- The portal foundation migration is `supabase/migrations/20261225133000_customer_portal_foundation.sql`; it has been applied to the existing Supabase project. The page is on the feature branch and is not yet deployed to the public GitHub Pages site.\n- Existing customers whose email already exists in CRM are not auto-linked by email; they must be linked through a secure staff-controlled workflow to prevent account takeover.\n\n## Private CRM
- Public CRM entry: `crm-login.html`
- Protected CRM workspace: `crm-meeqan/dashboard.html`
- CRM modules: customers, inquiries, bookings, packages, hotels, flight requests, transport requests, visa cases, tours, payments, staff, reports, website content, notifications, and settings.
- Authentication and password recovery use Supabase Auth.
- Protected CRM pages require a valid Supabase session and an active row in `public.profiles`.
- Public self-registration is not exposed in the UI. Any Auth user created outside the Admin invitation flow receives an Inactive `staff` profile; only the Admin-only invitation function activates an invited account.
- Roles in the existing database are `admin`, `staff`, and `accounts`. The existing owner profile is `admin`.
- All 24 public tables have Row Level Security enabled. Database policies remain the final access-control boundary.
- The database includes quotations, invoices, invoice/quotation items, expenses, suppliers, and supplier transactions; their complete admin UI workflows still need integration and verification.

## Existing Supabase connection
The CRM uses the existing Supabase project `jrzxymykwcelpxxkbwlz` (Meeqan Travel & Tours). Browser code uses only the publishable key. Never place a Supabase secret/service-role key in frontend code.

## Current limitations to complete before full commercial production
- No live airline inventory, hotel availability feed, visa-processing provider, or payment gateway is connected.
- Public enquiry forms guide visitors to contact the business; they do not create confirmed third-party reservations.
- Admin-only audit logging and automatic inquiry, booking, payment, and visa status notifications are configured.
- Enable Supabase leaked-password protection and verify email/password reset delivery in the project Auth settings.
- Test sign-in, password recovery, staff invitations, and every CRM module with separate admin, staff, and accounts users before handling real customer/passport/payment information.
- Verify all travel rates, hotel details, and visa requirements with providers before publishing or confirming bookings.

## Deploy
GitHub Pages serves the static website. Keep `index.html` in the repository root and preserve the `assets/` folder structure. CRM pages are served from the `crm-meeqan/` directory.

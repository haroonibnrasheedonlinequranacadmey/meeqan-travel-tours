# Meeqan Travel & Tours

Public travel website and private staff CRM for Meeqan Travel & Tours.

## Public website
The marketing website is a static GitHub Pages site. Main pages include Home, About, Hajj & Umrah packages, hotels, flights, tours, services, visa information, transport, companies, careers, and contact.

## Private CRM
- Public CRM entry: `crm-login.html`
- Protected CRM workspace: `crm-meeqan/dashboard.html`
- CRM modules: customers, inquiries, bookings, packages, hotels, flight requests, transport requests, visa cases, tours, payments, suppliers, quotations, invoices, expenses, supplier ledger, staff, reports, website content, notifications, and settings.
- Authentication and password recovery use Supabase Auth.
- Protected CRM pages require a valid Supabase session and an active row in `public.profiles`.
- Public self-registration is not exposed in the UI. Any Auth user created outside the Admin invitation flow receives an Inactive `staff` profile; only the Admin-only invitation function activates an invited account.
- Roles in the existing database are `admin`, `staff`, and `accounts`. The existing owner profile is `admin`.
- All exposed public tables have Row Level Security enabled. The accounting foundation adds suppliers, quotations, quotation items, invoices, invoice items, expenses and supplier transactions. Database policies remain the final access-control boundary.
- The homepage travel enquiry and flight enquiry forms submit new leads to `public.inquiries`. Anonymous access is limited to INSERT of new enquiries; public visitors cannot read or update CRM records.

## Existing Supabase connection
The CRM uses the existing Supabase project `jrzxymykwcelpxxkbwlz` (Meeqan Travel & Tours). Browser code uses only the publishable key. Never place a Supabase secret/service-role key in frontend code.

## Current limitations to complete before full commercial production
- No live airline inventory, hotel availability feed, visa-processing provider, or payment gateway is connected.
- Public enquiry forms create CRM leads, not confirmed third-party reservations. Staff must review the request and confirm provider availability and pricing.
- Admin-only audit logging and automatic inquiry, booking, payment, and visa status notifications are configured.
- Quotation/invoice pages currently provide record-level forms; itemized quote/invoice lines, quote-to-invoice conversion, payment allocation and printable PDF templates still need completion.
- The Website Content module currently stores CMS content in Supabase; publishing those records dynamically onto public pages is not yet connected.
- Enable Supabase leaked-password protection and verify email/password reset delivery in the project Auth settings.
- Test sign-in, password recovery, staff invitations, and every CRM module with separate admin, staff, and accounts users before handling real customer/passport/payment information.
- Verify all travel rates, hotel details, and visa requirements with providers before publishing or confirming bookings.

## Deploy
GitHub Pages serves the static website. Keep `index.html` in the repository root and preserve the `assets/` folder structure. CRM pages are served from the `crm-meeqan/` directory.

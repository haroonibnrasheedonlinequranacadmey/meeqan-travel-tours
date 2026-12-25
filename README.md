# Meeqan Travel & Tours

Public travel website and private CRM/ERP for Meeqan Travel & Tours.

## Public website
The static GitHub Pages website contains the Meeqan marketing pages and customer enquiry forms.

## Private CRM
- CRM login: `crm-login.html`
- Protected dashboard: `crm-meeqan/dashboard.html`
- Customer operations: customers, leads, bookings, packages, hotels, flights, transport, visas and tours.
- Documents and finance: vouchers, payments, quotations, quotation line items, invoices, invoice line items, expenses, suppliers and supplier ledger.
- Business administration: staff, reports, website content, notifications and settings.
- Voucher Management remains integrated with the existing CRM and supports linked customers/bookings, service-specific details, print/PDF, WhatsApp sharing and public verification.

## Customer portal
- Customer portal entry: `customer-portal.html`
- Customer sign-up, email verification, sign-in and password recovery use Supabase Auth.
- Portal data access is enforced by Row Level Security and a trusted Auth-to-customer mapping in `public.customer_accounts`.
- New customers can be created and linked at sign-up. Existing CRM customers are deliberately not auto-linked by matching email; a verified portal account must be linked by an active CRM Admin in the Customer Portal Accounts screen.
- Admin-only Edge Functions: `admin-list-customer-links` and `admin-link-customer`. Both require a valid user JWT and verify the caller's active Admin profile server-side.

## Existing Supabase project
The CRM uses the existing Meeqan project `jrzxymykwcelpxxkbwlz`. Browser code must use only the publishable key. Never place a secret/service-role key in browser code or source control.

## Roles and data security
- Existing roles: `admin`, `staff`, and `accounts`.
- All exposed public tables must retain Row Level Security.
- Staff access is limited to operational workflows; finance and portal-account linking are restricted to Admin/Accounts as appropriate.
- Customer portal reads are scoped to the linked customer ID. Do not use user-editable Auth metadata for authorization.
- Passport and visa identity-document storage must not be enabled until private Storage buckets and policies are configured and tested.

## Finance rules
- Quotation and invoice line totals are calculated by database triggers.
- Verified payments are allocated to invoices; rejected, pending and refunded payments do not count as paid balances.
- Reports must not add amounts across different currencies without an explicit exchange-rate conversion.
- Invoices, quotations and payment receipts can be printed or saved as PDF from their CRM records. Unverified payments are visibly marked as unverified and are not presented as confirmed receipts.
- Financial reports include date/currency filters, verified payment receipts, paid expenses, invoice balances, supplier ledger balances and operational counts. Totals remain grouped by currency; no cross-currency addition or conversion is implied.
- Full browser end-to-end testing remains part of the production-readiness checklist.

## Deployment and branch safety
- GitHub Pages deploys from `main`.
- Current integration work is on `feature/meeqan-erp-reconciled` and is not deployed to the public website.
- Keep the pull request in Draft until the latest-main integration, automated checks, role tests and browser journeys are reviewed.
- Do not merge the older divergent `feature/meeqan-advanced-erp` branch into `main`.

## Remaining production checks
- Verify email confirmation and password-reset delivery.
- Test customer A cannot read customer B's bookings, quotations, invoices, payments, visa, flight or transport records.
- Test Admin, Staff and Accounts permissions separately.
- Configure and audit private Storage before handling passports or visa documents.
- Enable Supabase leaked-password protection.
- Verify provider rates, flight/hotel availability and visa requirements before confirming travel services.

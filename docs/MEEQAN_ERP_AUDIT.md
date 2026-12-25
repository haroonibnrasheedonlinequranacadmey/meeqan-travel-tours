# Meeqan Travel & Tours — Baseline Audit
Date: 2026-12-25
Target: existing repository, `main`, and existing Supabase project `jrzxymykwcelpxxkbwlz`.
Working branch: `feature/meeqan-advanced-erp`.

## Executive summary
The current project is a functioning single-agency static website + Supabase-backed staff CRM foundation. It is not yet a full travel ERP or customer self-service portal. Preserve the current website, login, staff workflow, data, and visual identity while extending it incrementally.

## Verified baseline
- Supabase project is ACTIVE_HEALTHY, PostgreSQL 17.11, region ap-southeast-1.
- 25 public tables; all 25 have Row Level Security enabled after the Customer Portal foundation migration.
- 95 public RLS policies are present; the existing role model is admin, staff, accounts, with customer-owned read-only policies added for the portal.
- Existing Edge Function: invite-crm-staff (ACTIVE, JWT verification enabled).
- Existing migrations include profile signup hardening, split admin/profile policies, inactive default for new profiles, audit/event notifications, FK indexes, and profile protection.
- Current database records at the baseline check: 1 auth user/profile, 3 customers, 1 booking, 1 inquiry, 2 flight requests, 1 hotel, 3 packages, 4 CRM settings, 1 website content row. Payments, quotations, invoices, expenses, suppliers, supplier transactions, visa cases, tours, transport requests, tasks, notifications, and audit log currently have no records.
- The database now also contains a `vouchers` table for service voucher issuance and verification; the feature-branch CRM voucher UI still needs reconciliation with the latest main branch changes.\n- The database already contains an accounting foundation: quotations, quotation_items, invoices, invoice_items, expenses, suppliers, and supplier_transactions. These are not yet exposed as complete admin CRM modules in the inspected frontend.
- Existing CRM modules: dashboard, notifications, customers, inquiries/leads, bookings, packages, hotels, flights, transport, visa cases, tours, payments/invoices, staff, reports, website content, settings.
- Existing app uses Supabase Auth and a browser publishable key; no service-role key was found in the inspected frontend config.
- README confirms no live airline inventory, hotel availability, visa provider, or payment gateway integration. Public forms currently guide visitors to contact the business rather than creating third-party confirmed reservations.
- Supabase advisor: leaked-password protection is disabled (security warning). 23 unused indexes are informational findings; do not remove them without workload evidence.

## Findings / work required
1. Customer Portal foundation is now added in the feature branch and its additive database migration has been applied to the existing project. The current portal reads own customer, booking, quotation, invoice, payment, visa, flight and transport information. It still needs browser end-to-end testing, existing-customer linking workflow, invoices/flight/transport screens, and private document storage.
2. Finance is incomplete: payment rows are empty and a proper expense, supplier payable, refund, multi-currency, reconciliation, and booking-level profit model is not present in the verified module list.
3. Travel operations need fuller ticket/PNR/e-ticket, passenger manifest, visa document checklist, hotel/transport supplier confirmation, itinerary, and voucher workflows.
4. Staff permissions are coarse-grained (admin/staff/accounts). Add fine-grained permissions only after documenting the current role matrix and testing RLS.
5. Existing customer data contains three rows sharing the same non-null email address. Email-only account linking would be unsafe; the portal intentionally blocks automatic linking to those records. Build an admin-verified linking flow for existing customers.
5. The public website does not yet create trackable CRM enquiries through a protected public endpoint.
6. File/document storage and its bucket policies need a dedicated audit before passport/visa files are uploaded. Never make identity documents publicly readable.
7. The CRM JS contains schema-fallback behavior that silently drops unknown payload fields; replace with explicit schema compatibility and visible errors before adding many fields.
8. Notifications are marked read in bulk when the notification page is opened; change to per-notification read actions.
9. Dashboard refreshes every 10 seconds; review load and prefer targeted refresh/realtime once the feature set stabilizes.
10. Auth leaked-password protection should be enabled in Supabase Auth settings and tested with email reset/invitation delivery.

## Security baseline
- RLS is enabled on all 25 public tables.
- Current staff policies use the private.crm_role() helper and restrict the main CRM tables to authenticated CRM roles.
- Customer Portal policies now grant authenticated users read-only access only to rows linked to their customer_accounts mapping. No customer write policy was added.
- Finance data (quotations, invoices, line items, expenses, suppliers, supplier ledger) is restricted by RLS to Admin and Accounts. Accounts receives read-only customer/booking context for finance linking; Staff is excluded.
- One anonymous INSERT policy is intentionally retained for the public website inquiry form. There are no anonymous SELECT policies.
- Tighten broad default table grants to least privilege after confirming every current frontend and Edge Function dependency.
- Do not place Supabase secret/service-role keys in browser code.
- Add customer ownership checks using auth.uid() and a verified customer-account mapping. Never trust user-editable metadata for authorization.
- Keep passport and payment details behind authenticated access and private Storage policies.

## Current feature-branch additions (2026-12-25)
- `crm-meeqan/quotations.html`, `invoices.html`, `expenses.html`, `suppliers.html`, and `supplier-transactions.html` added with shared CRUD engine.
- Finance pages use existing database tables and link customers, bookings, and suppliers through dropdown selectors.
- Accounts role can access finance modules; Staff role cannot access finance modules; only Admin can delete records.
- A GitHub Actions workflow was added to run Node syntax checks for CRM and portal JavaScript when the branch workflow is enabled.

## Delivery plan
### Phase 0 — Audit & baseline (this document)
Complete before production schema changes.

### Phase 1 — Customer Portal foundation (foundation committed/applied)
Customer identity mapping, customer portal login/register/reset pages, own-profile and own-booking/quotation/invoice/payment/visa/flight/transport read access are implemented on the feature branch and the additive RLS migration is applied. Remaining: end-to-end tests, secure linking for existing customers, invoices/flight/transport views, and private document access. Test customer A cannot read customer B before merge.

### Phase 2 — Booking operations
Improve booking lifecycle, passengers, itinerary, tickets/PNR, vouchers, Hajj/Umrah group handling, and service-provider confirmation.

### Phase 3 — Finance ERP (first admin modules implemented)
The feature branch now includes admin CRUD pages for quotations, invoices, expenses, suppliers and supplier ledger, with customer/supplier/booking selectors, multi-currency fields, role restrictions, and database-aligned status options. Payments were aligned to the actual payment schema. Database triggers now calculate quotation/invoice line totals and update parent subtotal/total when items change. Trigger behavior was verified with a transaction that was rolled back, leaving production records unchanged. Payment-to-invoice allocation is now implemented: verified payments update invoice paid balances/status, refunds reverse the allocation, and invoice currency/customer/booking consistency is enforced. The allocation trigger was tested in a rolled-back transaction. Remaining: receipt/PDF generation, supplier balance reconciliation, exchange-rate history, commissions, and booking-level profit reporting.

### Phase 4 — Staff operations & automation
Fine-grained roles/permissions, task assignment, reminders, WhatsApp/email integration, notifications, audit trail and reporting. Finance pages are restricted in the frontend to Admin and Accounts roles; staff navigation is hidden for these modules. Database RLS remains the enforcement boundary.

### Phase 5 — Production readiness
Backup/restore drill, auth/email testing, RLS negative tests, mobile/PWA, accessibility, performance and deployment verification.

## Safety rules
- Keep the existing Supabase project and repository.
- Do not delete, truncate, rename, or bulk rewrite existing records.
- All schema changes must be additive and documented in migrations.
- Work on the feature branch first; merge to main only after tests.
- Third-party bookings, prices, ticket issuance, visa approvals, and payments must never be represented as live/confirmed unless the provider actually confirms them.

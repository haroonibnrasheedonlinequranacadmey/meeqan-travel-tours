# Meeqan Travel & Tours — Audit and Delivery Plan
Date: 2026-12-25
Repository: `haroonibnrasheedonlinequranacadmey/meeqan-travel-tours`
Working branch: `feature/meeqan-erp-reconciled`
Supabase: existing Meeqan project `jrzxymykwcelpxxkbwlz` only.

## Executive summary
The current project is a single-agency website and Supabase-backed CRM. The work in this branch adds a customer portal foundation and finance operations without replacing the existing website, staff CRM, or database. The feature branch is not deployed to the public GitHub Pages site and must be reconciled with the latest `main` before merge.

## Verified database baseline
- Supabase project is ACTIVE_HEALTHY, PostgreSQL 17.11, region ap-southeast-1.
- Production schema audit (2026-12-25): 55 public tables; RLS is enabled on all 55.
- Production has 188 public RLS policies. One anonymous SELECT policy is intentionally limited to published Website CMS content; the public inquiry form also retains its anonymous INSERT policy.
- No Staff-role policies were found on the audited finance tables; Accounts access is separately scoped.
- Finance tables (quotations, quotation items, invoices, invoice items, expenses, suppliers, supplier transactions and payments) are restricted to Admin and Accounts roles. Staff has no finance-table access.
- Accounts receives read-only access to customer and booking records needed to link financial transactions.
- Production Edge Functions currently include `verify-voucher` (public verification endpoint with function-level safe lookup), `admin-list-customer-links`, `invite-crm-staff`, `meeqan-urdu-assistant`, and `admin-link-customer`; the latter four use JWT verification.
- Existing customer data has 3 customer rows; the current portal mapping table has 0 linked customer accounts. There are duplicate customer email addresses, so automatic email-only account linking is deliberately blocked.
- Current operational records include 1 booking, 1 inquiry, 2 flight requests, 1 hotel, 3 packages, 4 CRM settings, 1 website-content row, and 2 suppliers. The new quotation, invoice, payment, expense, and supplier-ledger workflows currently have no records.
- The existing Voucher Management module and its service-specific details/verification functions are preserved from the latest `main` branch.
- The frontend uses a Supabase publishable key. No service-role key was found in the inspected browser configuration.
- Current Supabase Security Advisor reports Leaked Password Protection disabled as the outstanding security warning.

## Implemented on the feature branch

### Account profile and security settings
- Settings now displays the signed-in user's own profile ID, name, email and role as read-only data from `profiles`.
- Password change is wired to Supabase Auth `updateUser`, validates minimum length plus upper/lowercase, number and special character, confirms matching input, and signs the session out after success.
- Profile address/mobile/phone fields are not present in the current `profiles` schema, password-history reuse enforcement is not exposed by this client flow, and My Logo Storage upload remains pending. No substitute fields or fake upload were added.

### Customer Portal foundation
- Separate `customer-portal.html` with registration, sign-in, password reset, and customer dashboard.
- Trusted `customer_accounts` mapping between Auth user and customer record.
- Customer-owned read-only RLS for their customer profile, bookings, quotations, invoices, invoice items, payments, visa cases, flight requests, and transport requests.
- Existing customer accounts are not automatically linked by email. Verified portal users can be manually linked by an active CRM Admin through the Customer Portal Accounts screen and two JWT-protected Edge Functions.
- Private passport/visa document storage has not been enabled; bucket and storage-policy audit is still required.

### Travel operations, ticketing, reports and pricing
- Travel Operations Center includes passenger manifests, accommodation and transport segments, passenger assignment/transfer RPC actions, room inventory/allocations, checkpoints, and travel advances.
- Ticketing workspace includes ticket groups, sales, group members, status history, invoice creation and supplier payable posting.
- Operations Reports includes travel movements, hotel occupancy, booking-level operational margin estimates, ticket performance and advances.
- Added six KSA report modes (Arrival, Departure, Makkah/Madinah Check-in and Check-out) using saved checkpoints and accommodation segments, with date, hotel, city, customer, visa-company and voucher-status filters, CSV export, and print/Save PDF. City/Airport transfer classification remains disabled because the current transport schema does not store a verified transfer category; reports do not send KSA notifications.
- Added a Packages-page pricing calculator that reads package catalog, hotel inventory, seasonal rates and active contracts. Transport, visa, flight, other costs, FX rates, discount and tax are explicit inputs; estimates are read-only and do not create bookings or quotations.

### Finance operations
- Admin/Accounts CRM pages for payments, quotations, quotation items, invoices, invoice items, expenses, suppliers, and supplier ledger.
- Existing Voucher Management is retained and linked to the current dashboard launcher; service-specific fields, print/PDF, WhatsApp share, and public verification remain intact.
- Customer, supplier, booking, quotation, and invoice dropdown selectors.
- Multi-currency fields and database-aligned status choices.
- Finance RLS and frontend role checks restrict these modules to Admin and Accounts; only Admin can delete finance records.
- Database triggers calculate quotation/invoice line totals and update parent subtotal/total.
- Payments can be allocated to invoices. Verified payments update invoice paid balance/status; refunds reverse the allocation. Currency, customer, and booking mismatches are rejected.
- Line-item totals and payment/refund allocation were tested inside rolled-back SQL transactions, so no test rows were retained.

### Quality checks
- JavaScript syntax checks passed for all project JavaScript files in CI after the package calculator and KSA report additions.
- Feature CI run #395 passed registry, cache-version, public-CMS asset and local HTML reference checks; run #396 passed after the approved voucher migration was recorded.
- Latest reconciliation CI run #51819582074 passed JavaScript syntax, CRM module registry, package calculator live-source/read-only checks, six KSA report/filter/read-only checks, KSA print action, profile/password safeguards, public CMS cache version and local HTML asset references.
- RLS verification confirms 25/25 public tables have RLS, zero anonymous SELECT policies, and no Staff policies on the finance tables.
- Browser end-to-end testing is still required.

## Remaining work

### Customer and travel operations
1. Complete authenticated browser E2E for registration, email verification, sign-in, password recovery, sign-out, Admin linking, and customer A vs customer B data isolation. This is still unverified.
2. Finish browser verification of passenger manifests, itinerary, ticket/e-ticket and PNR workflows, supplier confirmations, passenger transfer and voucher passenger capacity; the current code and database foundation still need real authenticated session testing.
3. Audit Storage buckets and policies before storing passport, visa, or other identity documents; implement My Logo upload only after an authorized bucket and its access policies are confirmed.

### Finance
1. Verify print/PDF/QR flows end-to-end with real authenticated sessions; the Operations Reports and Package Calculator now have print/Save PDF actions, but quotation, invoice, receipt and service voucher document outputs still need authenticated verification.
2. Add supplier balance reconciliation and payment allocation workflows.
3. Add exchange-rate history and base-currency reporting; never sum different currencies without conversion.
4. Add commissions, booking-level cost/profit, and financial reporting.

### Staff, automation, and production
1. Document and test a fine-grained role/permission matrix. Current static/browser-side role restrictions are not a substitute for live Admin, Staff and Accounts session tests.
2. Add task assignment, reminders, WhatsApp/email notifications, and per-notification read actions.
3. Enable Leaked Password Protection in Supabase Auth and verify email redirect/SMTP settings.
4. Complete RLS negative tests, backup/restore drill, mobile/PWA, accessibility, performance, and production deployment checks.

## Branch and release safety
- PR #5 (`reconcile/erp-main-preserved` → `main`) is Draft, mergeable, and not merged. It is 69 commits ahead / 0 behind with 121 changed files at the 2026-12-25 verification.
- This integration branch was created directly from the latest `main`; the previous divergent branch is kept separate and must not be merged into `main`.
- Do not deploy the feature branch directly to production while this divergence remains.
- Production voucher lifecycle schema is applied, but the frontend workflow has not yet passed authenticated browser E2E.
- The reconciliation branch has 34 registered CRM modules in `CRM.modules`; it also contains the separate CRM login screen. This is a module count, not a claim that every module is complete or independently tested.
- All schema changes are additive. No existing customer, booking, or CRM records were deleted or rewritten.
- Third-party reservations, ticket issuance, visa approvals, and payment settlement must never be represented as confirmed unless the relevant provider actually confirms them.


## Production release follow-up — 2026-12-25

This section supersedes earlier branch/PR status statements above.

- PR #5 was merged into `main` as commit `a4744f6f9b0f262f4b75dc687a66a6bdf0e05b3e`. GitHub Pages deployment for that release completed successfully.
- The live public website, CRM login page and Finance Workspace were fetched successfully from the GitHub Pages origin after the merge.
- Finance Workspace was added to the CRM module registry. It reads existing invoices, payments, expenses and supplier transaction records using the current authenticated Supabase client. Monetary amounts are displayed by currency; supplier figures are gross recorded movement, not a reconciled balance. Only expenses with status `paid` are included in the paid-expense summary.
- CI now also runs on pushes to `main`. Latest full CI run #51820907116 passed all JavaScript syntax checks, all 35 registered CRM page checks, package calculator, six KSA report modes, profile/password safeguards, Finance Workspace safeguards, multi-passenger voucher assignment safeguards, public CMS cache version and local asset references.
- Travel Operations now supports selecting and assigning multiple passengers to a voucher in one database insert. The UI rejects duplicates, passengers outside the voucher-linked booking, and selections above the voucher's guest_count. This is client-side validation plus a single atomic PostgREST insert; it is not a substitute for a server-side concurrency-safe capacity RPC.
- Production Supabase project remains `jrzxymykwcelpxxkbwlz`; no replacement project was created and no existing records were intentionally rewritten or deleted.

### Remaining verified limitations

1. Authenticated browser E2E across Admin, Staff and Accounts roles remains outstanding; TinyFish browser automation was not run because the connected wallet had a negative balance.
2. No Supabase Storage buckets currently exist. My Logo upload and passport/visa document storage are not active.
3. Supabase Auth Leaked Password Protection remains disabled; the available project connection does not expose Auth dashboard configuration mutation.
4. Profile address/mobile/phone columns and password-history enforcement are not present.
5. Multi-passenger voucher assignment has client-side guest-capacity validation but needs a server-side transactional RPC/trigger before it can be treated as concurrency-safe.
6. KSA transfer-city/airport classification remains disabled because the current transport schema has no verified category field.
7. The public Website CMS currently has no Published records, so no new CMS hero content is expected on the public site.
8. Supplier balances, payment allocation reconciliation, exchange-rate history, and base-currency reporting require additional finance work; the new Finance Workspace is an overview, not a general ledger reconciliation.
9. Leaked-password protection, Storage bucket policies, and real authenticated browser tests must be completed before describing the ERP as fully security-verified.

### Current deployment

- Public site: https://haroonibnrasheedonlinequranacadmey.github.io/meeqan-travel-tours/
- CRM login: https://haroonibnrasheedonlinequranacadmey.github.io/meeqan-travel-tours/crm-meeqan/crm-login.html
- Finance Workspace: https://haroonibnrasheedonlinequranacadmey.github.io/meeqan-travel-tours/crm-meeqan/finance-center.html
- Latest successful CI: https://github.com/haroonibnrasheedonlinequranacadmey/meeqan-travel-tours/actions/runs/51820907116


## Security follow-up — 2026-12-25

- Applied production Supabase migration `20261225172435_secure_voucher_assignment_and_storage` and recorded it in `supabase/migrations/20261225172435_secure_voucher_assignment_and_storage.sql`.
- Applied production Supabase migration `20261225172520_make_voucher_capacity_concurrency_safe` and recorded it in `supabase/migrations/20261225172520_make_voucher_capacity_concurrency_safe.sql`.
- Voucher passenger assignment now uses the authenticated `assign_voucher_passengers(uuid, uuid[])` RPC (SECURITY INVOKER). A database trigger checks active Admin/Staff role, passenger-to-booking linkage, actor identity and guest capacity. Capacity is maintained with an atomic conditional counter update on the voucher row; deletes release capacity and assignment identity changes are blocked. This protects direct inserts as well as the batch UI from concurrent overbooking.
- Created `meeqan-brand-assets` as a public logo-only bucket (PNG/JPEG/WebP, 5 MB maximum) with authenticated Admin-only write/list policies. Public downloads are intended for the business logo.
- Created `meeqan-private-documents` as a private bucket (PDF/PNG/JPEG/WebP, 10 MB maximum) with active Admin/Staff-only file operations. Passport/visa document UI is not yet wired to this bucket; documents are not exposed publicly.
- Added Admin-only Business Logo upload and preview to CRM Settings, storing the selected object path in existing `crm_settings`.
- Database verification confirmed both buckets, all eight Storage object policies, the RPC and its invoker security mode, the three voucher assignment triggers, and the guest-capacity constraint. Counter reconciliation returned zero mismatches (the current production vouchers and assignments tables are empty).
- An unauthenticated RPC call and unauthenticated direct assignment insert were rejected in database-side negative tests.
- Latest CI run #51821704282 passed JavaScript syntax and all project integration checks, including transactional assignment and Storage upload guard checks.

### Remaining account-level security action

Supabase Security Advisor still reports `auth_leaked_password_protection` as disabled. This is an Auth project setting, not a database setting, and no connected project-configuration write action is available in this session. It must be enabled in the Supabase Dashboard under Authentication / Email settings. Supabase documentation states leaked-password protection is available on Pro plan and above. The CRM Settings page now links directly to the correct project's Auth settings.

Authenticated browser testing with real Admin and Staff sessions remains outstanding; the database-side negative tests do not replace a full logged-in upload and assignment test.


## Profile and visa-document follow-up — 2026-12-25

- Applied and committed migration `20261225173359_add_self_service_profile_contact_fields.sql` to the existing Supabase project. Added `profiles.address`, `profiles.mobile`, and `profiles.phone`.
- Added `public.update_my_profile_contact(text,text,text)`, a narrowly scoped SECURITY DEFINER RPC that only updates the signed-in user's own three contact fields, enforces field-length limits, and does not accept a user ID or role. Execute is revoked from PUBLIC/anon and granted to authenticated users.
- CRM Settings now loads and saves Address, Mobile and Phone through that RPC. Full name, email and role remain read-only.
- Added a Private Visa Documents panel to Visa Management. Active Admin/Staff users can upload PDF/PNG/JPEG/WebP files up to 10 MB to the private Storage bucket, list files per visa case, and obtain signed download links that expire after 60 seconds. The files remain private in Storage; no passport or visa file is published through the public website.
- CI now validates the profile RPC/migration and visa document upload, role, type, size and signed-link safeguards.
- Live browser validation is still required with an authenticated Admin/Staff account for actual upload/download and profile save. No account credentials were used or requested.
- Password history enforcement remains unimplemented: Supabase Auth does not expose a safe browser-only password-history API. Do not treat front-end checks as password-history enforcement.


## Finance, hotel capacity and ticket lifecycle follow-up — 2026-12-25

- Applied live migration `20261225173952_finance_allocations_hotel_capacity_ticket_lifecycle` to the existing project.
- Added RLS-protected `invoice_payment_allocations` and `supplier_transaction_allocations` ledgers. Customer payment allocation requires an active Admin/Accounts role, a verified payment, an eligible invoice, matching currency, and sufficient unallocated payment/invoice balances. Supplier settlement requires a bill and payment for the same supplier and currency, with remaining-balance checks. Legacy invoice-linked payments are intentionally excluded from the new allocation selector to avoid double-counting existing paid amounts.
- Added `set_bank_transaction_reconciliation` with bank statement reference, reconciled timestamp and actor. Active Admin/Accounts can reconcile; only Admin can undo reconciliation.
- Added a database trigger on every hotel room allocation insert/update path. It locks the matching inventory row and rejects overlapping reservations that exceed capacity. Inventory cannot be deactivated or reduced below active/future allocated rooms. Existing `reserve_hotel_rooms` RPC remains the operational UI path.
- Replaced ticket status trigger logic with server-side role and lifecycle enforcement: new tickets start reserved/issued; issued requires airline + PNR; reserved can be issued/voided; issued tickets can be voided/refunded by Admin only; terminal states cannot be reopened through arbitrary status updates. Status history remains written by the trigger.
- Added Finance Workspace forms and tables for customer payment allocation, supplier bill settlement, bank reconciliation, and supplier allocation history.
- Applied live hardening migration `20261225174108_harden_profile_rpc_and_finance_allocation_policies`: moved the profile-contact SECURITY DEFINER implementation into the non-exposed private schema behind an invoker wrapper, tightened allocation RLS policy initialization, and indexed the new actor foreign keys. Supabase Security Advisor no longer reports the profile RPC warning. The only remaining security warning is Auth leaked-password protection disabled.
- Validation: database metadata confirms the new allocation tables, RPCs are SECURITY INVOKER, hotel capacity triggers and ticket lifecycle trigger exist. A rollback-only SQL test rejected an overlapping allocation beyond inventory and rejected inventory deactivation while allocated. Unauthenticated calls to customer allocation, supplier allocation and bank reconciliation were rejected. Existing business tables had zero rows at the time of this test; no sample/test records were retained.
- CI run `51823742526` passed, including all JavaScript syntax, local HTML asset checks, and new finance/hotel/ticket safeguards. Pages deployment run `51823745934` is the current release workflow; check its final deployment status before claiming the latest finance workspace is live.
- Remaining verification: authenticated Admin/Accounts workflow testing with real records and statement data; supplier and customer allocations must be validated against the company's actual accounting opening balances before production use. No account passwords were requested.

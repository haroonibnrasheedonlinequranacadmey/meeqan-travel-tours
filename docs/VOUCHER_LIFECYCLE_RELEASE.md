# Meeqan Voucher Lifecycle — release work

## Existing foundation verified
The current `public.vouchers` table already contains voucher number and verification code generation, booking/customer links, hotel IDs, group/family/branch/visa company, service and supplier references, dates, guest count, amount/currency, flight/transport fields, service details, and status. The existing Voucher Management page already supports create/edit, filters, print/PDF with QR generation, WhatsApp sharing, and verification URL.

## Added in this feature branch
- Prepared migration `20261225193000_voucher_lifecycle_audit.sql`.
- Adds append-only status history capture on voucher creation/status changes.
- Adds a controlled `transition_voucher_status` RPC. Admin-only Final/Void; Staff can use operational statuses; closed statuses cannot be reopened through ordinary transitions.
- History is readable to authenticated Admin/Staff/Accounts only. Anonymous access is not granted.

## Deployment gate
This migration is prepared only. It has NOT been applied to the connected production Supabase project. Apply only after a safe development database or explicit production release approval and backup. Frontend status buttons still need to be wired to the RPC and history displayed in the voucher detail view before calling this workflow complete.

## Remaining eTravel parity work
Implement and test in separate pages/workflows while reusing existing Meeqan tables: passenger manifests and assignments, multi-segment hotel/transport allocations, hotel contracts/rates/inventory, visa/Shirkah case tracking, group flight capacity/PNR/ticket sales, supplier bills/payments, customer invoices/receipts/refunds, branch-aware access, and operational/finance reports. No duplicate ledger, payroll, invoice, or booking tables should be introduced.

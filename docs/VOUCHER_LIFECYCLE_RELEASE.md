# Meeqan Voucher Lifecycle — release work

## Existing foundation verified
The current `public.vouchers` table already contains voucher number and verification code generation, booking/customer links, hotel IDs, group/family/branch/visa company, service and supplier references, dates, guest count, amount/currency, flight/transport fields, service details, and status. The existing Voucher Management page already supports create/edit, filters, print/PDF with QR generation, WhatsApp sharing, and verification URL.

## Added in this feature branch
- Prepared migration `20261225193000_voucher_lifecycle_audit.sql`.
- Adds append-only status history capture on voucher creation/status changes.
- Adds a controlled `transition_voucher_status` RPC. Admin-only Final/Void; Staff can use operational statuses; closed statuses cannot be reopened through ordinary transitions.
- History is readable to authenticated Admin/Staff/Accounts only. Anonymous access is not granted.

## Frontend integration added
- Voucher rows now include History and Change status actions.
- History panel reads the audit table and displays timestamp, previous status, new status, and note.
- Status changes call the controlled RPC; the edit form no longer directly writes the status column.
- New vouchers can be created as Draft or Pending; later lifecycle transitions are explicit.
- Existing print/PDF, QR, WhatsApp, search, hotel filters, booking/customer linking, and service-specific fields are preserved.

## Deployment gate
This migration is prepared only. It has NOT been applied to the connected production Supabase project. Apply only after a safe development database or explicit production release approval and backup. Until the migration is applied, History and Change status will report that the database lifecycle feature is unavailable. CI passed on the preceding UI commit; the last migration-only commit has no separate completed workflow result yet.

## Remaining eTravel parity work
Implement and test in separate pages/workflows while reusing existing Meeqan tables: passenger manifests and assignments, multi-segment hotel/transport allocations, hotel contracts/rates/inventory, visa/Shirkah case tracking, group flight capacity/PNR/ticket sales, supplier bills/payments, customer invoices/receipts/refunds, branch-aware access, and operational/finance reports. No duplicate ledger, payroll, invoice, or booking tables should be introduced.

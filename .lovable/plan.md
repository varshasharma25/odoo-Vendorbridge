# VendorBridge v2 — Full ERP Modules

Build out the remaining ERP modules on top of the v1 auth + dashboard foundation. All modules role-aware (Admin vs Vendor), RLS-protected, with list + detail + create flows, empty states, skeleton loaders, and toast feedback.

## Modules

### 1. RFQs (Request for Quotation)
- Admin: create RFQ (title, description, deadline, category, items list with qty/unit/specs), invite vendors (multi-select), publish/draft status, view responses
- Vendor: see RFQs they're invited to, status badges (open/responded/closed), click through to submit quotation
- List view with search, status filter, deadline sort
- Detail view: RFQ info + items table + invited vendors + received quotations

### 2. Quotations
- Vendor: submit quote against an RFQ (price per item, delivery time, terms, validity, attachments URL field, notes)
- Admin: view all quotations per RFQ side-by-side, compare prices, mark winner
- Status: draft/submitted/accepted/rejected
- List view filterable by RFQ and status

### 3. Approvals
- Multi-level approval workflow on quotations and POs
- Admin creates approval request → routed to approvers → approve/reject with comments
- Approval history timeline per record
- "Pending my approval" inbox view

### 4. Purchase Orders
- Auto-generate PO from accepted quotation (one-click)
- PO number, vendor, items, total, delivery address, terms, status (issued/acknowledged/fulfilled/cancelled)
- Vendor: acknowledge PO, mark fulfilled
- Admin: list/filter/export, view detail
- PDF download stub (client-side via jsPDF)

### 5. Invoices
- Vendor: submit invoice against PO (invoice #, date, line items, tax, total, due date, attachment URL)
- Admin: review, approve/dispute, mark paid
- Status: pending/approved/paid/disputed
- Payments sub-record: amount, date, method, reference

### 6. Reports & Analytics
- Procurement spend by month (line chart)
- Top vendors by value (bar chart)
- RFQ → PO conversion funnel
- Status distribution donuts (POs, Invoices)
- CSV export per report (browser download)

### 7. Notifications
- Bell icon in top nav with unread count
- Triggered by: RFQ invite, quotation received, approval pending, PO issued, invoice submitted, payment recorded
- Notification center page with mark-read / mark-all-read
- Real-time via Supabase Realtime subscription on `notifications` table

## Data Model (new tables)

All with RLS, `created_at`/`updated_at`, audit log triggers.

- `vendors` — vendor company records (extends profiles; admin-managed)
- `rfqs` — id, title, description, category, deadline, status, created_by
- `rfq_items` — rfq_id, description, qty, unit, specifications
- `rfq_vendors` — rfq_id, vendor_id (invited list)
- `quotations` — rfq_id, vendor_id, total, delivery_days, validity_date, terms, notes, status
- `quotation_items` — quotation_id, rfq_item_id, unit_price, qty, subtotal
- `approvals` — record_type ('quotation'|'po'), record_id, approver_id, status, comments, level
- `purchase_orders` — quotation_id, vendor_id, po_number, total, delivery_address, terms, status
- `purchase_order_items` — po_id, description, qty, unit_price, subtotal
- `invoices` — po_id, vendor_id, invoice_number, invoice_date, due_date, subtotal, tax, total, status, attachment_url
- `payments` — invoice_id, amount, payment_date, method, reference
- `notifications` — user_id, type, title, message, link, read, created_at

### RLS pattern
- Admins: full access (via `has_role(auth.uid(), 'admin')`)
- Vendors: only their own records (`vendor_id = auth.uid()` or via invite/assignment join)

## Routes (under `/_authenticated/`)

```
rfqs/index            list
rfqs/new              admin create
rfqs/$id              detail + responses
quotations/index      list
quotations/new        vendor submit (?rfq=)
quotations/$id        detail
approvals/index       pending + history
purchase-orders/index list
purchase-orders/$id   detail + PDF
invoices/index        list
invoices/new          vendor submit (?po=)
invoices/$id          detail + payments
reports/index         charts + exports
notifications/index   notification center
```

Replace existing "coming soon" stubs.

## UI Components (new, reusable)
- `DataTable` with sort/filter/pagination
- `StatusBadge` (variants per status)
- `EmptyState` (already exists, reuse)
- `ConfirmDialog` for destructive actions
- `NotificationBell` for top nav
- `StatCard` (reuse from dashboard)
- `Timeline` for approval/audit history

## Server Functions (createServerFn + requireSupabaseAuth)
Per module: `list`, `get`, `create`, `update`, `delete` with role checks. PO generation from quotation in one fn. Notification creation triggered server-side on relevant mutations.

## Scope notes
- PDF: client-side jsPDF (no server rendering)
- CSV export: client-side blob download
- Email notifications: out of scope (in-app only)
- File attachments: URL field only (no upload UI yet)
- Approval workflow: single-level v1 (multi-level data model supported, UI simple)

## Out of scope (v3+)
- Real email (Resend integration)
- File upload to Supabase Storage
- Advanced multi-level approval routing rules
- Vendor self-onboarding workflow with admin verification
- Public RFQ marketplace

Ready to implement on approval.

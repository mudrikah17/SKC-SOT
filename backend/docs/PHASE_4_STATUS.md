# Backend Phase 4 — Pembelian & Persediaan

Status: implemented in code and mock-tested; no real MySQL target was used.

## Checklist

- [x] Purchase list/detail with filtering and pagination; create/edit draft; confirm and cancel.
- [x] Purchase IDs and detail IDs remain string IDs; server allocates PO numbers under a locked settings row.
- [x] Validate active supplier/products, unique product lines, integer quantities, Rupiah values, and totals; save supplier/product name snapshots.
- [x] Receive confirmed orders in partial receipts; enforce outstanding order quantity and damage note; snapshot receiver from authenticated identity.
- [x] Add only saleable received quantity to `inventory_movements`; receipt rows preserve arrived/damaged totals. A 45 arrived/2 damaged receipt adds 43 units.
- [x] Inventory summary, movement list, and product stock card are derived from the same movement ledger.
- [x] Stock adjustment requires Admin Utama or Staf Gudang, a reason, and a valid non-zero signed quantity; negative balances are rejected.
- [x] Transaction callbacks use InnoDB transactions and lock purchase/product rows. Draft cancellation/edit and receipts serialize on the purchase row; receipt/adjustment serialize on product rows.
- [x] Role gates checked in routes and services.

## Verification and limits

- `npm test`: 43/43 pass; purchase and inventory DB interactions are mocked.
- `npm run check` passes the existing configured syntax list; all backend source, scripts and tests also pass individual `node --check`.
- No live MySQL query, migration, seed, database creation, or data write was run.
- MySQL lock behavior, deadlock handling/retry, SQL execution on MySQL 8, and uniqueness/numbering under multi-process load remain unverified.
- The Phase 5 sale-confirm workflow must lock the same product rows before checking stock and inserting sale movements, so it serializes with receipts and adjustments.

## Phase gate

Phase 4 is complete. Stop here; do not begin Phase 5 before explicit user approval.

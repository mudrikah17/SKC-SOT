# Backend Phase 5 — Penjualan, Invoice/SJ & Penagihan

Status: implemented in code and mock-tested; no real MySQL target was used.

## Checklist

- [x] Sales list/detail, filters/pagination, draft create/edit, confirm, cancel, and JSON invoice/shipment print payload.
- [x] Invoice/SJ numbering serialized with the document prefix settings row; IDs remain strings.
- [x] Calendar-month due date clamps at month end; discount, tax and whole-Rupiah rounding validated.
- [x] Product name, unit cost, and customer name snapshots saved on draft; draft has no stock effect.
- [x] Confirm locks sale/product/ledger rows, checks current stock, then writes negative ledger movements exactly once.
- [x] Partial payment atomically inserts `sale_payments` and `cash_transactions`; balance is locked and overpayment rejected.
- [x] Payment status and billing rows derive from payment events; dashboard continues to derive sales, receivables, and cash from the same ledgers.
- [x] Draft cancellation has no ledger effect; unpaid confirmed-sale cancellation writes positive stock reversals and retains history.
- [x] Role matrix enforced in route and service for all five existing roles.
- [x] Mock tests cover calendar rollover, rounding, snapshots, stock concurrency locks, oversell, duplicate confirmation, payment limits, cancellation, routes, and SQL writes.

## Verification and limits

- `npm test`: 51/51 pass across Backend Phases 1–5.
- `npm run check` passes; every backend source, script and test file also passes individual `node --check`.
- No migration, seed, database creation, or real MySQL query was run.
- Cancellation of a paid/partially paid sale returns 409 `PAYMENT_REVERSAL_REQUIRED`. The approved SQL/API source does not define a payment reversal table or endpoint; do not bypass this guard. A payment reversal contract requires explicit design before enabling paid-sale cancellation.
- MySQL 8 live query compatibility, locks under concurrency, invoice numbering with multiple server processes, and cash account behavior remain integration risks.

## Phase gate

Phase 5 is complete. Stop here; do not begin Phase 6 without explicit user approval.

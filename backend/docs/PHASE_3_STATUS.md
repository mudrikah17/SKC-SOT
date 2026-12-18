# Backend Phase 3 — Master Data

Status: implemented in code; mock-tested; not connected to a real MySQL target.

## Delivered

- Products, customers, and suppliers have paginated list/search, detail, create, patch, and soft-archive endpoints under `/api/v1`.
- Request input is allowlisted and validated. Product stock cannot be written through a master endpoint; reads derive stock from `inventory_movements`.
- SQL values use `mysql2/promise` `execute` placeholders. Sort columns come only from fixed allowlists.
- Names and product/customer codes are case-insensitive unique at the frontend domain level. Migration `003_master_unique_names.sql` adds database name constraints; inspect and resolve existing duplicates before any production migration.
- Archive preserves master rows and historical transaction snapshots, and refuses to archive masters referenced by transaction rows. Archive checks use transactions and row locks.
- Admin Utama and Admin Operasional manage master records. Staf Gudang and Pimpinan can read products; other master reads are limited to the two admin roles. Write authorization is also checked in the service.
- List responses use `{ success, message, data, meta }` and metadata `{ page, limit, totalItems, totalPages }`.

## Verification

- `npm test`: 32 passing tests, including Phase 1/2 tests and new Phase 3 mock/API tests.
- `npm run check`: passed the existing configured syntax check. The Phase 3 source files were also checked individually with `node --check`.
- No migration, seed, database creation, or real MySQL query was run. The real target and duplicate-name preflight remain unconfirmed.

## Phase gate

Phase 3 is complete. Do not begin Phase 4 without explicit user approval. Transaction workflows and archived-reference enforcement in sales/purchases remain Phase 4 work.

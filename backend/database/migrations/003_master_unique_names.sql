-- Phase 3 invariant: master names are unique under the database's case-insensitive utf8mb4 collation.
-- Before applying to an existing database, find and resolve duplicate names in each table.
-- This migration is intentionally not executed by the application or test suite.
ALTER TABLE products ADD UNIQUE KEY uq_products_name (product_name);
ALTER TABLE customers ADD UNIQUE KEY uq_customers_name (customer_name);
ALTER TABLE suppliers ADD UNIQUE KEY uq_suppliers_name (supplier_name);

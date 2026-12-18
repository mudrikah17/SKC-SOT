-- DRAFT ONLY — SKC-SOT backend schema derived from repository SQL.
-- Review this file before use. It has not been executed against MySQL/MariaDB.
-- Requires MySQL 8.0 and utf8mb4_0900_ai_ci (also used by migration 002).
-- Does not create/select a database and contains no INSERT/seed statements.
-- Existing migrations 002 and 003 remain separate; do not overwrite them.

CREATE TABLE roles (
  role_code VARCHAR(40) NOT NULL,
  role_name VARCHAR(40) NOT NULL,
  PRIMARY KEY (role_code),
  UNIQUE KEY uq_roles_role_name (role_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE users (
  id VARCHAR(80) NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL,
  role_code VARCHAR(40) NOT NULL,
  password_hash VARCHAR(255) NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_active (role_code, is_active),
  CONSTRAINT fk_users_role FOREIGN KEY (role_code) REFERENCES roles(role_code) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE auth_sessions (
  id CHAR(36) NOT NULL,
  user_id VARCHAR(80) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_auth_sessions_user_expiry (user_id, expires_at),
  KEY idx_auth_sessions_expiry (expires_at),
  CONSTRAINT fk_auth_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE products (
  id VARCHAR(80) NOT NULL,
  product_code VARCHAR(60) NOT NULL,
  product_name VARCHAR(180) NOT NULL,
  unit_name VARCHAR(40) NOT NULL,
  minimum_stock INT UNSIGNED NOT NULL,
  buy_price DECIMAL(18,0) UNSIGNED NOT NULL,
  sell_price DECIMAL(18,0) UNSIGNED NOT NULL,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_products_code (product_code),
  KEY idx_products_name (product_name),
  KEY idx_products_archived (is_archived)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE customers (
  id VARCHAR(80) NOT NULL,
  customer_code VARCHAR(60) NULL,
  customer_name VARCHAR(180) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  address VARCHAR(4000) NOT NULL,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customers_code (customer_code),
  KEY idx_customers_name (customer_name),
  KEY idx_customers_archived (is_archived)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE suppliers (
  id VARCHAR(80) NOT NULL,
  supplier_name VARCHAR(180) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  address VARCHAR(4000) NOT NULL,
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_suppliers_name (supplier_name),
  KEY idx_suppliers_archived (is_archived)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE cash_accounts (
  id VARCHAR(80) NOT NULL,
  account_name VARCHAR(120) NOT NULL,
  account_type VARCHAR(10) NOT NULL,
  opening_balance DECIMAL(18,0) UNSIGNED NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cash_accounts_name (account_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE expense_categories (
  category_name VARCHAR(100) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (category_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE app_settings (
  setting_key VARCHAR(40) NOT NULL,
  setting_value JSON NOT NULL,
  updated_by VARCHAR(80) NULL,
  PRIMARY KEY (setting_key),
  CONSTRAINT fk_app_settings_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE purchases (
  id VARCHAR(80) NOT NULL,
  purchase_number VARCHAR(100) NOT NULL,
  supplier_id VARCHAR(80) NOT NULL,
  supplier_name_snapshot VARCHAR(180) NOT NULL,
  purchase_date DATE NOT NULL,
  transaction_status VARCHAR(20) NOT NULL,
  total_amount DECIMAL(18,0) UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_purchases_number (purchase_number),
  KEY idx_purchases_supplier (supplier_id),
  KEY idx_purchases_date_status (purchase_date, transaction_status),
  CONSTRAINT fk_purchases_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE purchase_items (
  id VARCHAR(80) NOT NULL,
  purchase_id VARCHAR(80) NOT NULL,
  product_id VARCHAR(80) NOT NULL,
  product_name_snapshot VARCHAR(180) NOT NULL,
  ordered_quantity INT UNSIGNED NOT NULL,
  unit_cost DECIMAL(18,0) UNSIGNED NOT NULL,
  arrived_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  saleable_received_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_purchase_items_purchase (purchase_id),
  KEY idx_purchase_items_product (product_id),
  CONSTRAINT fk_purchase_items_purchase FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_purchase_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE purchase_receipts (
  id VARCHAR(80) NOT NULL,
  purchase_id VARCHAR(80) NOT NULL,
  purchase_item_id VARCHAR(80) NOT NULL,
  receipt_date DATE NOT NULL,
  arrived_quantity INT UNSIGNED NOT NULL,
  damaged_quantity INT UNSIGNED NOT NULL DEFAULT 0,
  note VARCHAR(500) NULL,
  receiver_user_id VARCHAR(80) NOT NULL,
  receiver_name_snapshot VARCHAR(160) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_purchase_receipts_purchase (purchase_id),
  KEY idx_purchase_receipts_item (purchase_item_id),
  KEY idx_purchase_receipts_receiver (receiver_user_id),
  CONSTRAINT fk_purchase_receipts_purchase FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_purchase_receipts_item FOREIGN KEY (purchase_item_id) REFERENCES purchase_items(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_purchase_receipts_receiver FOREIGN KEY (receiver_user_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE sales (
  id VARCHAR(80) NOT NULL,
  invoice_number VARCHAR(100) NOT NULL,
  shipment_number VARCHAR(100) NOT NULL,
  customer_id VARCHAR(80) NULL,
  customer_name_snapshot VARCHAR(180) NOT NULL,
  sale_date DATE NOT NULL,
  due_date DATE NOT NULL,
  transaction_status VARCHAR(20) NOT NULL,
  discount_amount DECIMAL(18,0) UNSIGNED NOT NULL DEFAULT 0,
  tax_rate DECIMAL(6,3) UNSIGNED NOT NULL,
  total_amount DECIMAL(18,0) UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sales_invoice_number (invoice_number),
  UNIQUE KEY uq_sales_shipment_number (shipment_number),
  KEY idx_sales_customer (customer_id),
  KEY idx_sales_date_status (sale_date, transaction_status),
  KEY idx_sales_due_date (due_date),
  CONSTRAINT fk_sales_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE sale_items (
  id VARCHAR(80) NOT NULL,
  sale_id VARCHAR(80) NOT NULL,
  product_id VARCHAR(80) NOT NULL,
  product_name_snapshot VARCHAR(180) NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  unit_price DECIMAL(18,0) UNSIGNED NOT NULL,
  unit_cost_snapshot DECIMAL(18,0) UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_sale_items_sale (sale_id),
  KEY idx_sale_items_product (product_id),
  CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_sale_items_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE sale_payments (
  id VARCHAR(80) NOT NULL,
  sale_id VARCHAR(80) NOT NULL,
  account_id VARCHAR(80) NOT NULL,
  payment_date DATE NOT NULL,
  amount DECIMAL(18,0) UNSIGNED NOT NULL,
  note VARCHAR(255) NULL,
  PRIMARY KEY (id),
  KEY idx_sale_payments_sale_date (sale_id, payment_date),
  KEY idx_sale_payments_account (account_id),
  CONSTRAINT fk_sale_payments_sale FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_sale_payments_account FOREIGN KEY (account_id) REFERENCES cash_accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE purchase_payments (
  id VARCHAR(80) NOT NULL,
  purchase_id VARCHAR(80) NOT NULL,
  account_id VARCHAR(80) NOT NULL,
  payment_date DATE NOT NULL,
  amount DECIMAL(18,0) UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_purchase_payments_purchase_date (purchase_id, payment_date),
  KEY idx_purchase_payments_account (account_id),
  CONSTRAINT fk_purchase_payments_purchase FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_purchase_payments_account FOREIGN KEY (account_id) REFERENCES cash_accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE inventory_movements (
  id VARCHAR(80) NOT NULL,
  product_id VARCHAR(80) NOT NULL,
  movement_date DATE NOT NULL,
  movement_type VARCHAR(30) NOT NULL,
  quantity_delta INT NOT NULL,
  reference_id VARCHAR(80) NULL,
  reason VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_inventory_movements_product_date (product_id, movement_date),
  KEY idx_inventory_movements_reference (reference_id),
  CONSTRAINT fk_inventory_movements_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE cash_transactions (
  id VARCHAR(80) NOT NULL,
  account_id VARCHAR(80) NOT NULL,
  transaction_date DATE NOT NULL,
  transaction_type VARCHAR(30) NOT NULL,
  direction VARCHAR(3) NOT NULL,
  amount DECIMAL(18,0) UNSIGNED NOT NULL,
  reference_id VARCHAR(80) NULL,
  pair_id VARCHAR(80) NULL,
  category_name VARCHAR(100) NOT NULL,
  description VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_cash_transactions_account (account_id),
  KEY idx_cash_transactions_date (transaction_date),
  KEY idx_cash_transactions_reference (reference_id),
  KEY idx_cash_transactions_pair (pair_id),
  CONSTRAINT fk_cash_transactions_account FOREIGN KEY (account_id) REFERENCES cash_accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE expenses (
  id VARCHAR(80) NOT NULL,
  expense_date DATE NOT NULL,
  category_name VARCHAR(100) NOT NULL,
  amount DECIMAL(18,0) UNSIGNED NOT NULL,
  transaction_status VARCHAR(20) NOT NULL,
  account_id VARCHAR(80) NULL,
  note VARCHAR(500) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_expenses_date_status (expense_date, transaction_status),
  KEY idx_expenses_category (category_name),
  KEY idx_expenses_account (account_id),
  CONSTRAINT fk_expenses_category FOREIGN KEY (category_name) REFERENCES expense_categories(category_name) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_expenses_account FOREIGN KEY (account_id) REFERENCES cash_accounts(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- UMKM Finance - MySQL 8.0+
-- Jalankan sekali pada server MySQL baru. Skrip ini TIDAK menghapus database atau tabel.

CREATE DATABASE IF NOT EXISTS umkm_finance
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE umkm_finance;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url VARCHAR(500) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  email_verified_at DATETIME NULL,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS businesses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  business_type VARCHAR(100) NULL,
  description TEXT NULL,
  currency_code CHAR(3) NOT NULL DEFAULT 'IDR',
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Jakarta',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS business_members (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  business_id BIGINT UNSIGNED NOT NULL,
  role ENUM('OWNER', 'ADMIN', 'CASHIER', 'STAFF') NOT NULL DEFAULT 'OWNER',
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_business_members_user_business (user_id, business_id),
  KEY idx_business_members_business_role (business_id, role),
  CONSTRAINT fk_business_members_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_business_members_business
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS business_invitations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id BIGINT UNSIGNED NOT NULL,
  email VARCHAR(191) NOT NULL,
  role ENUM('ADMIN', 'CASHIER', 'STAFF') NOT NULL DEFAULT 'STAFF',
  token CHAR(64) NOT NULL,
  invited_by_user_id BIGINT UNSIGNED NOT NULL,
  expires_at DATETIME NOT NULL,
  accepted_at DATETIME NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_business_invitations_token (token),
  KEY idx_business_invitations_business_email (business_id, email),
  CONSTRAINT fk_business_invitations_business
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT fk_business_invitations_inviter
    FOREIGN KEY (invited_by_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  transaction_type ENUM('INCOME', 'EXPENSE') NOT NULL,
  icon VARCHAR(50) NOT NULL DEFAULT 'tag',
  color_hex CHAR(7) NOT NULL DEFAULT '#059669',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_business_name_type (business_id, name, transaction_type),
  KEY idx_categories_business_type_active (business_id, transaction_type, is_archived),
  CONSTRAINT chk_categories_color CHECK (color_hex REGEXP '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT fk_categories_business
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS budgets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  amount DECIMAL(15,2) UNSIGNED NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  alert_threshold_percent DECIMAL(5,2) UNSIGNED NOT NULL DEFAULT 80.00,
  created_by_user_id BIGINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_budgets_business_category_period (business_id, category_id, period_start, period_end),
  KEY idx_budgets_business_period (business_id, period_start, period_end),
  CONSTRAINT chk_budgets_amount CHECK (amount > 0),
  CONSTRAINT chk_budgets_period CHECK (period_end >= period_start),
  CONSTRAINT chk_budgets_threshold CHECK (alert_threshold_percent BETWEEN 1 AND 100),
  CONSTRAINT fk_budgets_business
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT fk_budgets_category
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_budgets_creator
    FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  created_by_user_id BIGINT UNSIGNED NOT NULL,
  transaction_type ENUM('INCOME', 'EXPENSE') NOT NULL,
  amount DECIMAL(15,2) UNSIGNED NOT NULL,
  payment_method ENUM('CASH', 'BANK_TRANSFER', 'DEBIT_CARD', 'CREDIT_CARD', 'QRIS', 'EWALLET', 'OTHER') NOT NULL DEFAULT 'CASH',
  reference_number VARCHAR(100) NULL,
  description VARCHAR(500) NOT NULL,
  transaction_date DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  deleted_by_user_id BIGINT UNSIGNED NULL,
  PRIMARY KEY (id),
  KEY idx_transactions_business_date_type (business_id, transaction_date, transaction_type),
  KEY idx_transactions_business_category_date (business_id, category_id, transaction_date),
  KEY idx_transactions_creator (created_by_user_id),
  KEY idx_transactions_active (business_id, deleted_at, transaction_date),
  CONSTRAINT chk_transactions_amount CHECK (amount > 0),
  CONSTRAINT fk_transactions_business
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT fk_transactions_category
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_transactions_creator
    FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_transactions_deleted_by
    FOREIGN KEY (deleted_by_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  business_id BIGINT UNSIGNED NULL,
  actor_user_id BIGINT UNSIGNED NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  action VARCHAR(50) NOT NULL,
  old_values JSON NULL,
  new_values JSON NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_logs_business_created (business_id, created_at),
  KEY idx_audit_logs_entity (entity_type, entity_id),
  CONSTRAINT fk_audit_logs_business
    FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE SET NULL,
  CONSTRAINT fk_audit_logs_actor
    FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- View untuk tabel transaksi dan layar daftar transaksi.
CREATE OR REPLACE VIEW v_transaction_list AS
SELECT
  t.id,
  t.business_id,
  t.transaction_date,
  t.description,
  t.transaction_type,
  t.amount,
  t.payment_method,
  t.reference_number,
  c.id AS category_id,
  c.name AS category_name,
  c.icon AS category_icon,
  c.color_hex AS category_color_hex,
  u.id AS created_by_user_id,
  u.name AS created_by_name,
  t.created_at,
  t.updated_at
FROM transactions t
JOIN categories c ON c.id = t.category_id
JOIN users u ON u.id = t.created_by_user_id
WHERE t.deleted_at IS NULL;

DELIMITER $$

-- Ringkasan KPI Dashboard: pemasukan, pengeluaran, saldo, serta penggunaan anggaran.
CREATE PROCEDURE sp_dashboard_summary(
  IN p_business_id BIGINT UNSIGNED,
  IN p_period_start DATE,
  IN p_period_end DATE
)
BEGIN
  SELECT
    COALESCE(SUM(CASE WHEN transaction_type = 'INCOME' THEN amount ELSE 0 END), 0) AS total_income,
    COALESCE(SUM(CASE WHEN transaction_type = 'EXPENSE' THEN amount ELSE 0 END), 0) AS total_expense,
    COALESCE(SUM(CASE WHEN transaction_type = 'INCOME' THEN amount ELSE -amount END), 0) AS net_balance
  FROM transactions
  WHERE business_id = p_business_id
    AND deleted_at IS NULL
    AND transaction_date BETWEEN p_period_start AND p_period_end;

  SELECT
    COALESCE(SUM(b.amount), 0) AS total_budget,
    COALESCE(SUM(COALESCE(expense.used_amount, 0)), 0) AS total_used,
    COALESCE(SUM(b.amount - COALESCE(expense.used_amount, 0)), 0) AS remaining_budget
  FROM budgets b
  LEFT JOIN (
    SELECT category_id, SUM(amount) AS used_amount
    FROM transactions
    WHERE business_id = p_business_id
      AND transaction_type = 'EXPENSE'
      AND deleted_at IS NULL
      AND transaction_date BETWEEN p_period_start AND p_period_end
    GROUP BY category_id
  ) expense ON expense.category_id = b.category_id
  WHERE b.business_id = p_business_id
    AND b.period_start <= p_period_end
    AND b.period_end >= p_period_start;
END$$

-- Penggunaan anggaran per kategori untuk kartu Anggaran dan warning hampir habis/melebihi batas.
CREATE PROCEDURE sp_budget_usage(
  IN p_business_id BIGINT UNSIGNED,
  IN p_period_start DATE,
  IN p_period_end DATE
)
BEGIN
  SELECT
    b.id AS budget_id,
    c.id AS category_id,
    c.name AS category_name,
    c.icon AS category_icon,
    b.amount AS allocated_amount,
    COALESCE(SUM(t.amount), 0) AS used_amount,
    b.amount - COALESCE(SUM(t.amount), 0) AS remaining_amount,
    ROUND(COALESCE(SUM(t.amount), 0) / b.amount * 100, 2) AS used_percent,
    CASE
      WHEN COALESCE(SUM(t.amount), 0) > b.amount THEN 'OVER_BUDGET'
      WHEN COALESCE(SUM(t.amount), 0) / b.amount * 100 >= b.alert_threshold_percent THEN 'NEAR_LIMIT'
      ELSE 'SAFE'
    END AS budget_status
  FROM budgets b
  JOIN categories c ON c.id = b.category_id
  LEFT JOIN transactions t ON t.business_id = b.business_id
    AND t.category_id = b.category_id
    AND t.transaction_type = 'EXPENSE'
    AND t.deleted_at IS NULL
    AND t.transaction_date BETWEEN p_period_start AND p_period_end
  WHERE b.business_id = p_business_id
    AND b.period_start <= p_period_end
    AND b.period_end >= p_period_start
  GROUP BY b.id, c.id, c.name, c.icon, b.amount, b.alert_threshold_percent
  ORDER BY used_percent DESC, c.name ASC;
END$$

-- Data grafik arus kas menurut hari.
CREATE PROCEDURE sp_cash_flow_daily(
  IN p_business_id BIGINT UNSIGNED,
  IN p_period_start DATE,
  IN p_period_end DATE
)
BEGIN
  SELECT
    transaction_date,
    SUM(CASE WHEN transaction_type = 'INCOME' THEN amount ELSE 0 END) AS income,
    SUM(CASE WHEN transaction_type = 'EXPENSE' THEN amount ELSE 0 END) AS expense
  FROM transactions
  WHERE business_id = p_business_id
    AND deleted_at IS NULL
    AND transaction_date BETWEEN p_period_start AND p_period_end
  GROUP BY transaction_date
  ORDER BY transaction_date;
END$$

DELIMITER ;

-- Contoh kategori awal. Jalankan setelah business dan owner dibuat.
-- Ganti @business_id dengan id bisnis yang sebenarnya.
-- SET @business_id = 1;
-- INSERT INTO categories (business_id, name, transaction_type, icon, color_hex) VALUES
-- (@business_id, 'Penjualan', 'INCOME', 'coffee', '#059669'),
-- (@business_id, 'Pesanan katering', 'INCOME', 'package', '#059669'),
-- (@business_id, 'Pendapatan lain', 'INCOME', 'chart', '#059669'),
-- (@business_id, 'Bahan baku', 'EXPENSE', 'tag', '#E11D48'),
-- (@business_id, 'Operasional', 'EXPENSE', 'receipt', '#E11D48'),
-- (@business_id, 'Pemasaran', 'EXPENSE', 'bar-chart', '#E11D48'),
-- (@business_id, 'Lainnya', 'EXPENSE', 'box', '#E11D48');

-- Query aplikasi yang diparameterkan (gunakan prepared statements dari Express, jangan string concatenation):
-- 1) Daftar transaksi: SELECT * FROM v_transaction_list
--    WHERE business_id = ? AND transaction_date BETWEEN ? AND ? ORDER BY transaction_date DESC, id DESC LIMIT ? OFFSET ?;
-- 2) Kategori: SELECT c.*, COUNT(t.id) AS transaction_count FROM categories c
--    LEFT JOIN transactions t ON t.category_id = c.id AND t.deleted_at IS NULL
--    WHERE c.business_id = ? AND c.is_archived = 0 GROUP BY c.id ORDER BY c.transaction_type, c.name;
-- 3) Dashboard: CALL sp_dashboard_summary(?, ?, ?); CALL sp_budget_usage(?, ?, ?); CALL sp_cash_flow_daily(?, ?, ?);

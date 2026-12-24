CREATE TABLE IF NOT EXISTS wompi_orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code CHAR(32) NOT NULL UNIQUE,
  package_diamonds VARCHAR(20) NOT NULL,
  player_id VARCHAR(20) NOT NULL,
  amount_cop INT UNSIGNED NOT NULL,
  supplier_product_id CHAR(36) NOT NULL,
  supplier_unit_price_usd DECIMAL(15,4) NOT NULL,
  payment_status ENUM('PENDING','APPROVED','DECLINED','VOIDED','ERROR') NOT NULL DEFAULT 'PENDING',
  wompi_transaction_id VARCHAR(128) NULL UNIQUE,
  supplier_order_id CHAR(36) NULL,
  supplier_reference VARCHAR(120) NULL,
  supplier_status VARCHAR(40) NOT NULL DEFAULT 'not_sent',
  supplier_error_code VARCHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_wompi_orders_created_at (created_at),
  INDEX idx_wompi_orders_supplier_order_id (supplier_order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS andresstore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE andresstore;

CREATE TABLE products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category ENUM('diamantes','fragmentos') NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  price_cop INT UNSIGNED NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE orders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code CHAR(16) NOT NULL UNIQUE,
  product_id INT UNSIGNED NOT NULL,
  player_id VARCHAR(40) NOT NULL,
  player_name VARCHAR(100) NULL,
  payment_method ENUM('binance','nequi','transferencia') NOT NULL,
  amount_cop INT UNSIGNED NOT NULL,
  status ENUM('pending','paid','processing','delivered','failed') NOT NULL DEFAULT 'pending',
  supplier_reference VARCHAR(120) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_product FOREIGN KEY (product_id) REFERENCES products(id)
);

INSERT INTO products (name,category,quantity,price_cop) VALUES
('100 diamantes','diamantes',100,5000),
('310 diamantes','diamantes',310,14000),
('520 diamantes','diamantes',520,22000),
('Fragmentos x 10','fragmentos',10,7000);

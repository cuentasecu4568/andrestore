CREATE TABLE IF NOT EXISTS public.wompi_orders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_code VARCHAR(32) NOT NULL UNIQUE CHECK (order_code ~ '^[0-9A-F]{32}$'),
  package_diamonds VARCHAR(20) NOT NULL,
  player_id VARCHAR(20) NOT NULL,
  amount_cop INTEGER NOT NULL CHECK (amount_cop >= 0),
  supplier_product_id UUID NOT NULL,
  supplier_unit_price_usd NUMERIC(15,4) NOT NULL,
  payment_status VARCHAR(8) NOT NULL DEFAULT 'PENDING'
    CHECK (payment_status IN ('PENDING','APPROVED','DECLINED','VOIDED','ERROR')),
  wompi_transaction_id VARCHAR(128) UNIQUE,
  supplier_order_id VARCHAR(36),
  supplier_reference VARCHAR(120),
  supplier_status VARCHAR(40) NOT NULL DEFAULT 'not_sent',
  supplier_error_code VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_wompi_orders_created_at
  ON public.wompi_orders (created_at);

CREATE INDEX IF NOT EXISTS idx_wompi_orders_supplier_order_id
  ON public.wompi_orders (supplier_order_id);

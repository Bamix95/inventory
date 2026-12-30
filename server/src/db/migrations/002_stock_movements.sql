CREATE TABLE stock_movements (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id    UUID REFERENCES users(id),
  sale_id    UUID REFERENCES sales(id) ON DELETE CASCADE,
  type       TEXT NOT NULL CHECK (type IN ('opening', 'restock', 'sale', 'void', 'damage', 'correction')),
  change     INTEGER NOT NULL CHECK (change <> 0),
  balance    INTEGER NOT NULL,
  note       TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX stock_movements_product_idx ON stock_movements (product_id, created_at DESC);

-- Starting history for products that already exist
INSERT INTO stock_movements (product_id, type, change, balance)
SELECT id, 'opening', quantity, quantity FROM products WHERE quantity > 0;
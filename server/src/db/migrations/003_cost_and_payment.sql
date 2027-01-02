ALTER TABLE products ADD COLUMN cost_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0);

-- Copied at the time of sale, so profit history stays accurate
ALTER TABLE sale_items ADD COLUMN unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0;

ALTER TABLE sales ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'cash'
  CHECK (payment_method IN ('cash', 'transfer', 'card'));
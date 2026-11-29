CREATE TABLE IF NOT EXISTS budget_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  users_id text NOT NULL,
  nama text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_budget_categories_users_id
  ON budget_categories (users_id, created_at);

CREATE TABLE IF NOT EXISTS budget_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES budget_categories(id) ON DELETE CASCADE,
  users_id text NOT NULL,
  nama text NOT NULL,
  harga bigint NOT NULL CHECK (harga > 0),
  lama integer NOT NULL CHECK (lama >= 1),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_budget_items_category_id
  ON budget_items (category_id, created_at);

CREATE INDEX IF NOT EXISTS idx_budget_items_users_id
  ON budget_items (users_id);

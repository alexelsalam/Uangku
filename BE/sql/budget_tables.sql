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

CREATE TABLE IF NOT EXISTS wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  users_id text NOT NULL,
  nama text NOT NULL,
  jenis text NOT NULL DEFAULT 'Tunai',
  saldo_awal bigint NOT NULL DEFAULT 0 CHECK (saldo_awal >= 0),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallets_users_id
  ON wallets (users_id, created_at);

ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS wallet_id uuid REFERENCES wallets(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_wallet_id
  ON transactions (users_id, wallet_id)
  WHERE wallet_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS wallet_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id uuid NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  users_id text NOT NULL,
  selisih bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallet_adjustments_wallet_id
  ON wallet_adjustments (users_id, wallet_id);

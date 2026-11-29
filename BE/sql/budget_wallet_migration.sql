ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS wallet_category_id uuid REFERENCES budget_categories(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_wallet_category_id
  ON transactions (users_id, wallet_category_id)
  WHERE wallet_category_id IS NOT NULL;

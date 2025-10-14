-- ========================================
-- Gamified Farming - Supabase Schema
-- ========================================
-- DO NOT over-engineer. Use Supabase triggers for aggregation; prefer DB to JS for simple aggregation.
--
-- This migration creates:
-- 1. Core tables (users, xp_log, nfts, badges)
-- 2. Indexes for query performance
-- 3. Triggers for XP aggregation
-- 4. Triggers for badge awards
-- 5. Row Level Security policies
-- 6. Leaderboard view
-- ========================================

-- Enable necessary extensions (Supabase has pgcrypto by default)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================
-- TABLE: users
-- Core user profile linked to wallet
-- ========================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address TEXT UNIQUE NOT NULL,
  username TEXT,
  total_xp BIGINT DEFAULT 0 NOT NULL,
  level INTEGER GENERATED ALWAYS AS (FLOOR(SQRT(total_xp::float / 100))) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT wallet_address_lowercase CHECK (wallet_address = LOWER(wallet_address)),
  CONSTRAINT total_xp_positive CHECK (total_xp >= 0)
);

-- Indexes for users table
CREATE INDEX idx_users_wallet ON users(wallet_address);
CREATE INDEX idx_users_total_xp ON users(total_xp DESC);
CREATE INDEX idx_users_level ON users(level DESC);
CREATE INDEX idx_users_created_at ON users(created_at DESC);

-- ========================================
-- TABLE: xp_log
-- Immutable log of XP events from blockchain
-- ========================================
CREATE TABLE IF NOT EXISTS xp_log (
  id BIGSERIAL PRIMARY KEY,
  wallet_address TEXT NOT NULL,
  action TEXT NOT NULL,
  xp_amount INTEGER NOT NULL,
  tx_hash TEXT UNIQUE NOT NULL,
  block_number BIGINT,
  contract_address TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT wallet_address_lowercase_xp CHECK (wallet_address = LOWER(wallet_address)),
  CONSTRAINT xp_amount_positive CHECK (xp_amount >= 0),
  CONSTRAINT tx_hash_lowercase CHECK (tx_hash = LOWER(tx_hash)),
  CONSTRAINT valid_action CHECK (action IN ('STAKE', 'WITHDRAW', 'CLAIM', 'NFT_MINT'))
);

-- Indexes for xp_log table
CREATE INDEX idx_xp_log_wallet ON xp_log(wallet_address);
CREATE INDEX idx_xp_log_timestamp ON xp_log(timestamp DESC);
CREATE INDEX idx_xp_log_tx_hash ON xp_log(tx_hash);
CREATE INDEX idx_xp_log_action ON xp_log(action);
CREATE INDEX idx_xp_log_block_number ON xp_log(block_number DESC);

-- ========================================
-- TABLE: nfts
-- Track minted Boost NFTs and ownership
-- ========================================
CREATE TABLE IF NOT EXISTS nfts (
  token_id INTEGER PRIMARY KEY,
  owner_address TEXT NOT NULL,
  rarity TEXT DEFAULT 'Common' NOT NULL,
  multiplier NUMERIC(5,2) DEFAULT 1.20 NOT NULL,
  metadata_uri TEXT NOT NULL,
  contract_address TEXT NOT NULL,
  minted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT owner_address_lowercase CHECK (owner_address = LOWER(owner_address)),
  CONSTRAINT multiplier_range CHECK (multiplier >= 1.0 AND multiplier <= 3.0),
  CONSTRAINT valid_rarity CHECK (rarity IN ('Common', 'Rare', 'Epic', 'Legendary'))
);

-- Indexes for nfts table
CREATE INDEX idx_nfts_owner ON nfts(owner_address);
CREATE INDEX idx_nfts_rarity ON nfts(rarity);
CREATE INDEX idx_nfts_minted_at ON nfts(minted_at DESC);

-- ========================================
-- TABLE: badges
-- User achievements and milestones
-- ========================================
CREATE TABLE IF NOT EXISTS badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address TEXT NOT NULL,
  badge_name TEXT NOT NULL,
  badge_description TEXT,
  image_url TEXT,
  xp_threshold INTEGER,
  earned_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT wallet_address_lowercase_badge CHECK (wallet_address = LOWER(wallet_address)),
  CONSTRAINT unique_user_badge UNIQUE(wallet_address, badge_name)
);

-- Indexes for badges table
CREATE INDEX idx_badges_wallet ON badges(wallet_address);
CREATE INDEX idx_badges_earned_at ON badges(earned_at DESC);
CREATE INDEX idx_badges_name ON badges(badge_name);

-- ========================================
-- FUNCTION: Update users.updated_at timestamp
-- ========================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for users table
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for nfts table
CREATE TRIGGER update_nfts_updated_at
  BEFORE UPDATE ON nfts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- FUNCTION: Auto-aggregate XP on xp_log insert
-- Idempotent: Uses UPSERT to create or update user
-- ========================================
CREATE OR REPLACE FUNCTION update_user_xp_on_log_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Upsert user record (create if doesn't exist)
  INSERT INTO users (wallet_address, total_xp, updated_at)
  VALUES (NEW.wallet_address, NEW.xp_amount, NOW())
  ON CONFLICT (wallet_address) 
  DO UPDATE SET
    total_xp = users.total_xp + NEW.xp_amount,
    updated_at = NOW();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Aggregate XP after insert to xp_log
CREATE TRIGGER trigger_update_xp_on_log_insert
  AFTER INSERT ON xp_log
  FOR EACH ROW
  EXECUTE FUNCTION update_user_xp_on_log_insert();

-- ========================================
-- FUNCTION: Auto-award badges on XP milestones
-- Idempotent: Uses ON CONFLICT DO NOTHING
-- ========================================
CREATE OR REPLACE FUNCTION award_badges_on_xp_update()
RETURNS TRIGGER AS $$
DECLARE
  badge_awarded BOOLEAN := FALSE;
BEGIN
  -- Badge: First Steps (10 XP)
  IF NEW.total_xp >= 10 AND (OLD.total_xp IS NULL OR OLD.total_xp < 10) THEN
    INSERT INTO badges (wallet_address, badge_name, badge_description, xp_threshold)
    VALUES (NEW.wallet_address, 'First Steps', 'Earned your first XP', 10)
    ON CONFLICT (wallet_address, badge_name) DO NOTHING;
  END IF;

  -- Badge: Early Farmer (100 XP)
  IF NEW.total_xp >= 100 AND (OLD.total_xp IS NULL OR OLD.total_xp < 100) THEN
    INSERT INTO badges (wallet_address, badge_name, badge_description, xp_threshold)
    VALUES (NEW.wallet_address, 'Early Farmer', 'Reached 100 XP', 100)
    ON CONFLICT (wallet_address, badge_name) DO NOTHING;
  END IF;

  -- Badge: Dedicated Staker (500 XP)
  IF NEW.total_xp >= 500 AND (OLD.total_xp IS NULL OR OLD.total_xp < 500) THEN
    INSERT INTO badges (wallet_address, badge_name, badge_description, xp_threshold)
    VALUES (NEW.wallet_address, 'Dedicated Staker', 'Reached 500 XP', 500)
    ON CONFLICT (wallet_address, badge_name) DO NOTHING;
  END IF;

  -- Badge: Farming Master (1000 XP)
  IF NEW.total_xp >= 1000 AND (OLD.total_xp IS NULL OR OLD.total_xp < 1000) THEN
    INSERT INTO badges (wallet_address, badge_name, badge_description, xp_threshold)
    VALUES (NEW.wallet_address, 'Farming Master', 'Reached 1,000 XP', 1000)
    ON CONFLICT (wallet_address, badge_name) DO NOTHING;
  END IF;

  -- Badge: Legendary Farmer (5000 XP)
  IF NEW.total_xp >= 5000 AND (OLD.total_xp IS NULL OR OLD.total_xp < 5000) THEN
    INSERT INTO badges (wallet_address, badge_name, badge_description, xp_threshold)
    VALUES (NEW.wallet_address, 'Legendary Farmer', 'Reached 5,000 XP', 5000)
    ON CONFLICT (wallet_address, badge_name) DO NOTHING;
  END IF;

  -- Badge: Whale Staker (10000 XP)
  IF NEW.total_xp >= 10000 AND (OLD.total_xp IS NULL OR OLD.total_xp < 10000) THEN
    INSERT INTO badges (wallet_address, badge_name, badge_description, xp_threshold)
    VALUES (NEW.wallet_address, 'Whale Staker', 'Reached 10,000 XP', 10000)
    ON CONFLICT (wallet_address, badge_name) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Award badges after XP update
CREATE TRIGGER trigger_award_badges_on_xp_update
  AFTER INSERT OR UPDATE OF total_xp ON users
  FOR EACH ROW
  EXECUTE FUNCTION award_badges_on_xp_update();

-- ========================================
-- VIEW: leaderboard_view
-- Ranked leaderboard for frontend queries
-- ========================================
CREATE OR REPLACE VIEW leaderboard_view AS
SELECT
  wallet_address,
  username,
  total_xp,
  level,
  RANK() OVER (ORDER BY total_xp DESC) as rank,
  created_at
FROM users
WHERE total_xp > 0
ORDER BY rank ASC;

-- ========================================
-- VIEW: user_stats
-- Aggregated user statistics
-- ========================================
CREATE OR REPLACE VIEW user_stats AS
SELECT
  u.wallet_address,
  u.username,
  u.total_xp,
  u.level,
  COUNT(DISTINCT x.id) as total_actions,
  COUNT(DISTINCT n.token_id) as nft_count,
  COUNT(DISTINCT b.id) as badge_count,
  MAX(x.timestamp) as last_activity,
  u.created_at
FROM users u
LEFT JOIN xp_log x ON u.wallet_address = x.wallet_address
LEFT JOIN nfts n ON u.wallet_address = n.owner_address
LEFT JOIN badges b ON u.wallet_address = b.wallet_address
GROUP BY u.wallet_address, u.username, u.total_xp, u.level, u.created_at;

-- ========================================
-- ROW LEVEL SECURITY (RLS)
-- ========================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE nfts ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;

-- Policy: Public read access for all tables
CREATE POLICY "Public read access on users"
  ON users FOR SELECT
  USING (true);

CREATE POLICY "Public read access on xp_log"
  ON xp_log FOR SELECT
  USING (true);

CREATE POLICY "Public read access on nfts"
  ON nfts FOR SELECT
  USING (true);

CREATE POLICY "Public read access on badges"
  ON badges FOR SELECT
  USING (true);

-- Policy: Service role full access (for backend API)
CREATE POLICY "Service role full access on users"
  ON users FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access on xp_log"
  ON xp_log FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access on nfts"
  ON nfts FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access on badges"
  ON badges FOR ALL
  USING (auth.role() = 'service_role');

-- ========================================
-- FUNCTION: Get user by wallet (helper)
-- ========================================
CREATE OR REPLACE FUNCTION get_user_by_wallet(p_wallet_address TEXT)
RETURNS TABLE (
  wallet_address TEXT,
  username TEXT,
  total_xp BIGINT,
  level INTEGER,
  badge_count BIGINT,
  nft_count BIGINT,
  rank BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    u.wallet_address,
    u.username,
    u.total_xp,
    u.level,
    COUNT(DISTINCT b.id) as badge_count,
    COUNT(DISTINCT n.token_id) as nft_count,
    (SELECT COUNT(*) FROM users WHERE total_xp > u.total_xp) + 1 as rank
  FROM users u
  LEFT JOIN badges b ON u.wallet_address = b.wallet_address
  LEFT JOIN nfts n ON u.wallet_address = n.owner_address
  WHERE u.wallet_address = LOWER(p_wallet_address)
  GROUP BY u.wallet_address, u.username, u.total_xp, u.level;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- INDEXES for Performance
-- Composite indexes for common queries
-- ========================================

-- Index for leaderboard queries (XP + level)
CREATE INDEX idx_users_xp_level ON users(total_xp DESC, level DESC);

-- Index for user activity timeline
CREATE INDEX idx_xp_log_wallet_timestamp ON xp_log(wallet_address, timestamp DESC);

-- Index for NFT ownership queries
CREATE INDEX idx_nfts_owner_rarity ON nfts(owner_address, rarity);

-- ========================================
-- ANALYTICS VIEWS (Optional)
-- ========================================

-- Daily XP activity
CREATE OR REPLACE VIEW daily_xp_stats AS
SELECT
  DATE(timestamp) as date,
  COUNT(*) as total_events,
  SUM(xp_amount) as total_xp_earned,
  COUNT(DISTINCT wallet_address) as unique_users,
  action
FROM xp_log
GROUP BY DATE(timestamp), action
ORDER BY date DESC;

-- Top NFT holders
CREATE OR REPLACE VIEW top_nft_holders AS
SELECT
  owner_address,
  COUNT(*) as nft_count,
  ARRAY_AGG(DISTINCT rarity) as rarities_owned,
  AVG(multiplier) as avg_multiplier
FROM nfts
GROUP BY owner_address
ORDER BY nft_count DESC;

-- ========================================
-- COMMENTS for Documentation
-- ========================================

COMMENT ON TABLE users IS 'Core user profiles linked to BSC wallet addresses';
COMMENT ON TABLE xp_log IS 'Immutable event log from smart contract XPEvent emissions';
COMMENT ON TABLE nfts IS 'Boost NFT ownership and attributes';
COMMENT ON TABLE badges IS 'Achievement badges earned at XP milestones';

COMMENT ON COLUMN users.level IS 'Auto-calculated from total_xp using formula: FLOOR(SQRT(total_xp / 100))';
COMMENT ON COLUMN xp_log.tx_hash IS 'Unique blockchain transaction hash for idempotency';

COMMENT ON FUNCTION update_user_xp_on_log_insert() IS 'Auto-aggregates XP from xp_log to users.total_xp';
COMMENT ON FUNCTION award_badges_on_xp_update() IS 'Auto-awards badges when users cross XP thresholds';

-- ========================================
-- GRANTS for Supabase Service Role
-- ========================================

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- ========================================
-- END OF MIGRATION
-- ========================================

-- Verify installation
DO $$
BEGIN
  RAISE NOTICE 'Migration 001_initial_schema.sql completed successfully!';
  RAISE NOTICE 'Tables created: users, xp_log, nfts, badges';
  RAISE NOTICE 'Triggers created: XP aggregation, badge awards';
  RAISE NOTICE 'Views created: leaderboard_view, user_stats, daily_xp_stats';
END $$;

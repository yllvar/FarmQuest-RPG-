-- ========================================
-- FarmQuest RPG Features Migration
-- ========================================
-- Extends the base schema with RPG-specific features:
-- 1. Farming zones with progression requirements
-- 2. Quest system with daily/weekly challenges
-- 3. Hero attributes for NFTs
-- 4. Equipment system for NFT customization
-- 5. Zone-based staking mechanics
-- ========================================

-- ========================================
-- TABLE: farming_zones
-- Define different farming areas with requirements
-- ========================================
CREATE TABLE IF NOT EXISTS farming_zones (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  min_level INTEGER DEFAULT 1 NOT NULL,
  min_stake_amount NUMERIC(20,8) DEFAULT 0 NOT NULL,
  base_apy_bonus NUMERIC(5,2) DEFAULT 0.00 NOT NULL, -- Additional APY percentage
  unlock_xp_threshold INTEGER DEFAULT 0 NOT NULL,
  zone_order INTEGER UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT true NOT NULL,
  background_image TEXT,
  theme_color TEXT DEFAULT '#2ECC71',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_apy_bonus CHECK (base_apy_bonus >= 0 AND base_apy_bonus <= 50),
  CONSTRAINT valid_min_level CHECK (min_level >= 1),
  CONSTRAINT valid_zone_order CHECK (zone_order >= 1)
);

-- Insert default zones
INSERT INTO farming_zones (name, description, min_level, min_stake_amount, base_apy_bonus, unlock_xp_threshold, zone_order, background_image, theme_color) VALUES
('Green Pastures', 'Safe farming grounds for beginners. Perfect for learning the ropes.', 1, 1.0, 0.00, 0, 1, '/images/zones/green-pastures.png', '#2ECC71'),
('Mystic Forest', 'Enchanted woods with magical yield crystals. Higher rewards await.', 6, 5.0, 2.00, 500, 2, '/images/zones/mystic-forest.png', '#9B59B6'),
('Dragon''s Valley', 'Dangerous but lucrative. Only the bravest farmers venture here.', 11, 25.0, 5.00, 2000, 3, '/images/zones/dragons-valley.png', '#E74C3C');

-- ========================================
-- TABLE: quests
-- Daily/weekly challenges for users
-- ========================================
CREATE TABLE IF NOT EXISTS quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  quest_type TEXT DEFAULT 'daily' NOT NULL,
  target_action TEXT NOT NULL, -- 'STAKE', 'CLAIM', 'NFT_MINT', 'REACH_LEVEL'
  target_amount INTEGER NOT NULL,
  xp_reward INTEGER DEFAULT 100 NOT NULL,
  badge_reward TEXT, -- Optional badge name to award
  is_active BOOLEAN DEFAULT true NOT NULL,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_quest_type CHECK (quest_type IN ('daily', 'weekly', 'special', 'milestone')),
  CONSTRAINT valid_target_action CHECK (target_action IN ('STAKE', 'CLAIM', 'NFT_MINT', 'REACH_LEVEL', 'VISIT_ZONE')),
  CONSTRAINT valid_xp_reward CHECK (xp_reward >= 0)
);

-- Insert default quests
INSERT INTO quests (name, description, quest_type, target_action, target_amount, xp_reward, badge_reward) VALUES
('Daily Harvest', 'Claim rewards 3 times today', 'daily', 'CLAIM', 3, 180, NULL),
('Stake Master', 'Stake tokens 5 times this week', 'weekly', 'STAKE', 5, 500, NULL),
('NFT Collector', 'Mint your first NFT hero', 'milestone', 'NFT_MINT', 1, 400, 'First Hero'),
('Level Up', 'Reach level 5', 'milestone', 'REACH_LEVEL', 5, 1000, 'Rising Farmer');

-- ========================================
-- TABLE: user_quest_progress
-- Track individual quest completion
-- ========================================
CREATE TABLE IF NOT EXISTS user_quest_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_address TEXT NOT NULL,
  quest_id UUID NOT NULL REFERENCES quests(id) ON DELETE CASCADE,
  current_progress INTEGER DEFAULT 0 NOT NULL,
  completed_at TIMESTAMPTZ,
  claimed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT wallet_address_lowercase_quest CHECK (wallet_address = LOWER(wallet_address)),
  CONSTRAINT unique_user_quest UNIQUE(wallet_address, quest_id),
  CONSTRAINT valid_progress CHECK (current_progress >= 0)
);

-- ========================================
-- TABLE: hero_attributes
-- Extended attributes for NFT heroes
-- ========================================
CREATE TABLE IF NOT EXISTS hero_attributes (
  token_id INTEGER PRIMARY KEY REFERENCES nfts(token_id) ON DELETE CASCADE,
  hero_name TEXT,
  hero_class TEXT DEFAULT 'Farmer' NOT NULL,
  level INTEGER DEFAULT 1 NOT NULL,
  experience INTEGER DEFAULT 0 NOT NULL,
  strength INTEGER DEFAULT 10 NOT NULL,
  defense INTEGER DEFAULT 10 NOT NULL,
  luck INTEGER DEFAULT 10 NOT NULL,
  current_zone_id INTEGER REFERENCES farming_zones(id),
  last_activity TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_hero_class CHECK (hero_class IN ('Farmer', 'Warrior', 'Mage', 'Rogue', 'Paladin')),
  CONSTRAINT valid_level CHECK (level >= 1 AND level <= 100),
  CONSTRAINT valid_stats CHECK (strength >= 1 AND defense >= 1 AND luck >= 1)
);

-- ========================================
-- TABLE: equipment
-- Equipment items for heroes
-- ========================================
CREATE TABLE IF NOT EXISTS equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  equipment_type TEXT NOT NULL,
  rarity TEXT DEFAULT 'Common' NOT NULL,
  stat_bonus_type TEXT NOT NULL, -- 'strength', 'defense', 'luck', 'yield_multiplier'
  stat_bonus_value INTEGER DEFAULT 1 NOT NULL,
  description TEXT,
  image_url TEXT,
  mint_cost_xp INTEGER DEFAULT 1000 NOT NULL,
  is_available BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_equipment_type CHECK (equipment_type IN ('weapon', 'armor', 'accessory', 'tool')),
  CONSTRAINT valid_equipment_rarity CHECK (rarity IN ('Common', 'Rare', 'Epic', 'Legendary')),
  CONSTRAINT valid_stat_bonus_type CHECK (stat_bonus_type IN ('strength', 'defense', 'luck', 'yield_multiplier'))
);

-- Insert default equipment
INSERT INTO equipment (name, equipment_type, rarity, stat_bonus_type, stat_bonus_value, description, mint_cost_xp) VALUES
('Iron Hoe', 'tool', 'Common', 'strength', 2, 'A sturdy farming tool that increases work efficiency.', 500),
('Leather Vest', 'armor', 'Common', 'defense', 3, 'Basic protection for novice farmers.', 750),
('Lucky Charm', 'accessory', 'Rare', 'luck', 5, 'A mystical charm that brings good fortune.', 1500),
('Golden Scythe', 'weapon', 'Epic', 'yield_multiplier', 10, 'Legendary tool that significantly boosts yield.', 5000);

-- ========================================
-- TABLE: hero_equipment
-- Junction table for equipped items
-- ========================================
CREATE TABLE IF NOT EXISTS hero_equipment (
  hero_token_id INTEGER NOT NULL REFERENCES nfts(token_id) ON DELETE CASCADE,
  equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
  equipped_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  PRIMARY KEY (hero_token_id, equipment_id)
);

-- ========================================
-- TABLE: user_zones
-- Track which zones users have unlocked
-- ========================================
CREATE TABLE IF NOT EXISTS user_zones (
  wallet_address TEXT NOT NULL,
  zone_id INTEGER NOT NULL REFERENCES farming_zones(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  first_stake_amount NUMERIC(20,8),
  total_time_spent INTEGER DEFAULT 0, -- seconds
  
  PRIMARY KEY (wallet_address, zone_id),
  CONSTRAINT wallet_address_lowercase_zone CHECK (wallet_address = LOWER(wallet_address))
);

-- ========================================
-- INDEXES for Performance
-- ========================================
CREATE INDEX idx_farming_zones_order ON farming_zones(zone_order);
CREATE INDEX idx_farming_zones_active ON farming_zones(is_active);
CREATE INDEX idx_quests_type_active ON quests(quest_type, is_active);
CREATE INDEX idx_user_quest_progress_wallet ON user_quest_progress(wallet_address);
CREATE INDEX idx_user_quest_progress_completed ON user_quest_progress(completed_at);
CREATE INDEX idx_hero_attributes_level ON hero_attributes(level DESC);
CREATE INDEX idx_hero_attributes_zone ON hero_attributes(current_zone_id);
CREATE INDEX idx_equipment_type_rarity ON equipment(equipment_type, rarity);
CREATE INDEX idx_user_zones_wallet ON user_zones(wallet_address);

-- ========================================
-- FUNCTIONS: RPG Game Logic
-- ========================================

-- Function: Calculate hero level from experience
CREATE OR REPLACE FUNCTION calculate_hero_level(exp INTEGER)
RETURNS INTEGER AS $$
BEGIN
  -- Hero level formula: FLOOR(SQRT(exp / 50)) + 1, max level 100
  RETURN LEAST(FLOOR(SQRT(exp::float / 50)) + 1, 100);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function: Get available zones for user
CREATE OR REPLACE FUNCTION get_available_zones(p_wallet_address TEXT)
RETURNS TABLE (
  zone_id INTEGER,
  zone_name TEXT,
  description TEXT,
  min_level INTEGER,
  min_stake_amount NUMERIC,
  base_apy_bonus NUMERIC,
  is_unlocked BOOLEAN,
  can_unlock BOOLEAN
) AS $$
DECLARE
  user_level INTEGER;
  user_xp BIGINT;
BEGIN
  -- Get user's current level and XP
  SELECT u.level, u.total_xp INTO user_level, user_xp
  FROM users u WHERE u.wallet_address = LOWER(p_wallet_address);
  
  -- If user doesn't exist, treat as level 1 with 0 XP
  user_level := COALESCE(user_level, 1);
  user_xp := COALESCE(user_xp, 0);
  
  RETURN QUERY
  SELECT 
    z.id,
    z.name,
    z.description,
    z.min_level,
    z.min_stake_amount,
    z.base_apy_bonus,
    (uz.wallet_address IS NOT NULL) as is_unlocked,
    (user_level >= z.min_level AND user_xp >= z.unlock_xp_threshold) as can_unlock
  FROM farming_zones z
  LEFT JOIN user_zones uz ON z.id = uz.zone_id AND uz.wallet_address = LOWER(p_wallet_address)
  WHERE z.is_active = true
  ORDER BY z.zone_order;
END;
$$ LANGUAGE plpgsql;

-- Function: Auto-unlock zones when user levels up
CREATE OR REPLACE FUNCTION auto_unlock_zones_on_level_up()
RETURNS TRIGGER AS $$
BEGIN
  -- Unlock zones that the user now qualifies for
  INSERT INTO user_zones (wallet_address, zone_id)
  SELECT NEW.wallet_address, z.id
  FROM farming_zones z
  WHERE z.is_active = true
    AND NEW.level >= z.min_level
    AND NEW.total_xp >= z.unlock_xp_threshold
    AND NOT EXISTS (
      SELECT 1 FROM user_zones uz 
      WHERE uz.wallet_address = NEW.wallet_address AND uz.zone_id = z.id
    )
  ON CONFLICT (wallet_address, zone_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-unlock zones when user gains XP/levels
CREATE TRIGGER trigger_auto_unlock_zones
  AFTER INSERT OR UPDATE OF total_xp, level ON users
  FOR EACH ROW
  EXECUTE FUNCTION auto_unlock_zones_on_level_up();

-- Function: Update quest progress
CREATE OR REPLACE FUNCTION update_quest_progress(p_wallet_address TEXT, p_action TEXT, p_amount INTEGER DEFAULT 1)
RETURNS VOID AS $$
BEGIN
  -- Update progress for active quests matching the action
  INSERT INTO user_quest_progress (wallet_address, quest_id, current_progress)
  SELECT p_wallet_address, q.id, p_amount
  FROM quests q
  WHERE q.is_active = true
    AND q.target_action = p_action
    AND (q.start_date IS NULL OR q.start_date <= CURRENT_DATE)
    AND (q.end_date IS NULL OR q.end_date >= CURRENT_DATE)
  ON CONFLICT (wallet_address, quest_id)
  DO UPDATE SET 
    current_progress = user_quest_progress.current_progress + p_amount,
    completed_at = CASE 
      WHEN user_quest_progress.current_progress + p_amount >= (SELECT target_amount FROM quests WHERE id = user_quest_progress.quest_id)
        AND user_quest_progress.completed_at IS NULL
      THEN NOW()
      ELSE user_quest_progress.completed_at
    END;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Update quest progress on XP log insert
CREATE OR REPLACE FUNCTION trigger_quest_progress_on_xp_log()
RETURNS TRIGGER AS $$
BEGIN
  -- Update quest progress based on the action
  PERFORM update_quest_progress(NEW.wallet_address, NEW.action, 1);
  
  -- Special case for level-based quests
  IF NEW.action IN ('STAKE', 'CLAIM', 'NFT_MINT') THEN
    DECLARE
      user_level INTEGER;
    BEGIN
      SELECT level INTO user_level FROM users WHERE wallet_address = NEW.wallet_address;
      IF user_level IS NOT NULL THEN
        PERFORM update_quest_progress(NEW.wallet_address, 'REACH_LEVEL', user_level);
      END IF;
    END;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_quest_progress_on_xp_log_insert
  AFTER INSERT ON xp_log
  FOR EACH ROW
  EXECUTE FUNCTION trigger_quest_progress_on_xp_log();

-- ========================================
-- VIEWS: RPG Data Aggregation
-- ========================================

-- View: Enhanced leaderboard with hero info
CREATE OR REPLACE VIEW farmquest_leaderboard AS
SELECT
  u.wallet_address,
  u.username,
  u.total_xp,
  u.level,
  RANK() OVER (ORDER BY u.total_xp DESC) as rank,
  COUNT(DISTINCT n.token_id) as hero_count,
  COUNT(DISTINCT uz.zone_id) as zones_unlocked,
  MAX(z.zone_order) as highest_zone,
  COUNT(DISTINCT CASE WHEN uqp.completed_at IS NOT NULL THEN uqp.quest_id END) as quests_completed,
  u.created_at
FROM users u
LEFT JOIN nfts n ON u.wallet_address = n.owner_address
LEFT JOIN user_zones uz ON u.wallet_address = uz.wallet_address
LEFT JOIN farming_zones z ON uz.zone_id = z.id
LEFT JOIN user_quest_progress uqp ON u.wallet_address = uqp.wallet_address
WHERE u.total_xp > 0
GROUP BY u.wallet_address, u.username, u.total_xp, u.level, u.created_at
ORDER BY rank ASC;

-- View: Active quests with progress
CREATE OR REPLACE VIEW user_active_quests AS
SELECT
  uqp.wallet_address,
  q.id as quest_id,
  q.name,
  q.description,
  q.quest_type,
  q.target_action,
  q.target_amount,
  q.xp_reward,
  q.badge_reward,
  COALESCE(uqp.current_progress, 0) as current_progress,
  (COALESCE(uqp.current_progress, 0) >= q.target_amount) as is_completed,
  uqp.completed_at,
  uqp.claimed_at,
  (uqp.completed_at IS NOT NULL AND uqp.claimed_at IS NULL) as can_claim
FROM quests q
LEFT JOIN user_quest_progress uqp ON q.id = uqp.quest_id
WHERE q.is_active = true
  AND (q.start_date IS NULL OR q.start_date <= CURRENT_DATE)
  AND (q.end_date IS NULL OR q.end_date >= CURRENT_DATE);

-- ========================================
-- UPDATE existing tables for RPG compatibility
-- ========================================

-- Add zone tracking to existing NFTs
ALTER TABLE nfts ADD COLUMN IF NOT EXISTS current_zone_id INTEGER REFERENCES farming_zones(id);
ALTER TABLE nfts ADD COLUMN IF NOT EXISTS hero_experience INTEGER DEFAULT 0;

-- Update existing NFTs to be in Green Pastures by default
UPDATE nfts SET current_zone_id = 1 WHERE current_zone_id IS NULL;

-- Ensure all existing users have Green Pastures unlocked
INSERT INTO user_zones (wallet_address, zone_id)
SELECT DISTINCT wallet_address, 1
FROM users
ON CONFLICT (wallet_address, zone_id) DO NOTHING;

-- ========================================
-- GRANTS and PERMISSIONS
-- ========================================
GRANT ALL ON farming_zones TO service_role;
GRANT ALL ON quests TO service_role;
GRANT ALL ON user_quest_progress TO service_role;
GRANT ALL ON hero_attributes TO service_role;
GRANT ALL ON equipment TO service_role;
GRANT ALL ON hero_equipment TO service_role;
GRANT ALL ON user_zones TO service_role;

-- Public read access for frontend
ALTER TABLE farming_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_quest_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE hero_attributes ENABLE ROW LEVEL SECURITY;
ALTER TABLE equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE hero_equipment ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read access on farming_zones" ON farming_zones FOR SELECT USING (true);
CREATE POLICY "Public read access on quests" ON quests FOR SELECT USING (true);
CREATE POLICY "Public read access on user_quest_progress" ON user_quest_progress FOR SELECT USING (true);
CREATE POLICY "Public read access on hero_attributes" ON hero_attributes FOR SELECT USING (true);
CREATE POLICY "Public read access on equipment" ON equipment FOR SELECT USING (true);
CREATE POLICY "Public read access on hero_equipment" ON hero_equipment FOR SELECT USING (true);
CREATE POLICY "Public read access on user_zones" ON user_zones FOR SELECT USING (true);

CREATE POLICY "Service role full access on farming_zones" ON farming_zones FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access on quests" ON quests FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access on user_quest_progress" ON user_quest_progress FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access on hero_attributes" ON hero_attributes FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access on equipment" ON equipment FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access on hero_equipment" ON hero_equipment FOR ALL USING (auth.role() = 'service_role');
CREATE POLICY "Service role full access on user_zones" ON user_zones FOR ALL USING (auth.role() = 'service_role');

-- ========================================
-- COMMENTS for Documentation
-- ========================================
COMMENT ON TABLE farming_zones IS 'Different farming areas with level/XP requirements and APY bonuses';
COMMENT ON TABLE quests IS 'Daily/weekly challenges for users to complete';
COMMENT ON TABLE user_quest_progress IS 'Individual progress tracking for user quests';
COMMENT ON TABLE hero_attributes IS 'Extended RPG attributes for NFT heroes';
COMMENT ON TABLE equipment IS 'Equipment items that can be equipped to heroes';
COMMENT ON TABLE hero_equipment IS 'Junction table tracking which equipment is equipped to which hero';
COMMENT ON TABLE user_zones IS 'Tracks which farming zones each user has unlocked';

-- ========================================
-- END OF MIGRATION
-- ========================================

DO $$
BEGIN
  RAISE NOTICE 'Migration 002_farmquest_rpg_features.sql completed successfully!';
  RAISE NOTICE 'Added: farming_zones, quests, hero_attributes, equipment tables';
  RAISE NOTICE 'Added: Zone progression, quest system, hero customization';
  RAISE NOTICE 'Added: Auto-unlock triggers and RPG views';
END $$;

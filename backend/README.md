# 🔗 BSC Farming Backend - Next.js + Supabase

**⚠️ DO NOT over-engineer. Use Supabase triggers for aggregation; prefer DB to JS for simple aggregation.**

This backend handles blockchain event ingestion via webhooks and provides REST APIs for the farming dApp frontend.

---

## 📋 Overview

### **Architecture**

```
Smart Contract (BSC)
    ↓ emits XPEvent
Webhook Provider (Alchemy/QuickNode)
    ↓ HTTP POST
Next.js API Route (/api/webhooks/events)
    ↓ verify signature
    ↓ insert xp_log
Supabase Postgres
    ↓ trigger: update_user_xp_on_log_insert
    ↓ trigger: award_badges_on_xp_update
Database (users.total_xp updated, badges awarded)
```

### **Key Principles**

1. **Idempotency**: Duplicate events (same tx_hash) are ignored automatically
2. **Fast Response**: Webhook returns 200 in <100ms, triggers run async
3. **Database-First**: Aggregation logic in SQL triggers, not JS
4. **Security**: HMAC signature verification on all webhooks

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://iihkpccagtjvztiecksb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
WEBHOOK_SECRET=your-generated-secret
```

Generate webhook secret:

```bash
openssl rand -hex 32
```

### 3. Run Database Migration

1. Open Supabase Dashboard: https://supabase.com/dashboard/project/iihkpccagtjvztiecksb
2. Go to **SQL Editor**
3. Paste contents of `supabase/migrations/001_initial_schema.sql`
4. Click **Run**

Verify tables created:

```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public';
```

Expected: `users`, `xp_log`, `nfts`, `badges`

### 4. Start Dev Server

```bash
npm run dev
```

Server runs at: `http://localhost:3000`

---

## 🧪 Testing

### Test Webhook Handler

```bash
npm run test:webhook
```

This will:

1. Send 5 test webhook payloads
2. Simulate different actions (STAKE, CLAIM, NFT_MINT)
3. Test idempotency (duplicate tx_hash)
4. Test badge awards at thresholds

### Manual Test with curl

```bash
# Generate signature
PAYLOAD='{"user":"0x1234...","xpAmount":100,"action":"STAKE","txHash":"0xtest123","blockNumber":1000000}'
SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "your-secret" | awk '{print $2}')

# Send request
curl -X POST http://localhost:3000/api/webhooks/events \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Signature: $SIGNATURE" \
  -d "$PAYLOAD"
```

### Verify Database State

```sql
-- Check xp_log
SELECT * FROM xp_log ORDER BY timestamp DESC LIMIT 10;

-- Check aggregated XP
SELECT wallet_address, total_xp, level FROM users ORDER BY total_xp DESC;

-- Check badges
SELECT wallet_address, badge_name, earned_at FROM badges ORDER BY earned_at DESC;

-- Check leaderboard
SELECT * FROM leaderboard_view LIMIT 10;
```

---

## 📡 API Endpoints

### **POST /api/webhooks/events**

Receive blockchain event webhooks.

**Headers:**

- `X-Webhook-Signature`: HMAC-SHA256 signature of request body

**Request Body:**

```json
{
  "user": "0x1234567890123456789012345678901234567890",
  "xpAmount": 100,
  "action": "STAKE",
  "txHash": "0xabcdef...",
  "blockNumber": 1000000,
  "contractAddress": "0xfarmcore..."
}
```

**Response:**

```json
{
  "success": true,
  "processed": 1,
  "failed": 0,
  "duration_ms": 45
}
```

---

### **GET /api/user?wallet=0x...**

Fetch user profile.

**Response:**

```json
{
  "wallet_address": "0x1234...",
  "username": null,
  "total_xp": 650,
  "level": 2,
  "badge_count": 3,
  "nft_count": 1,
  "rank": 5
}
```

---

### **POST /api/user**

Create or update user profile.

**Request:**

```json
{
  "wallet_address": "0x1234...",
  "username": "FarmerJoe"
}
```

---

### **GET /api/leaderboard?limit=10**

Fetch top users.

**Response:**

```json
{
  "data": [
    {
      "wallet_address": "0x1234...",
      "username": "TopFarmer",
      "total_xp": 5000,
      "level": 7,
      "rank": 1,
      "created_at": "2024-01-01T00:00:00Z"
    }
  ],
  "cached": false
}
```

---

### **GET /api/nfts?owner=0x...**

Fetch NFTs owned by address.

**Response:**

```json
{
  "data": [
    {
      "token_id": 1,
      "owner_address": "0x1234...",
      "rarity": "Legendary",
      "multiplier": 2.0,
      "metadata_uri": "ipfs://Qm...",
      "contract_address": "0xboostnft...",
      "minted_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

---

## 🔒 Security

### Webhook Signature Verification

All webhooks **must** include valid HMAC-SHA256 signature.

**Signature Generation:**

```typescript
import crypto from "crypto";

const signature = crypto
  .createHmac("sha256", WEBHOOK_SECRET)
  .update(JSON.stringify(payload))
  .digest("hex");
```

**Supported Headers:**

- `X-Webhook-Signature` - Generic HMAC
- `X-Alchemy-Signature` - Alchemy Notify
- `X-QN-Signature` - QuickNode Functions

### Disable Verification (Dev Only)

```bash
# .env
NODE_ENV=development
SKIP_WEBHOOK_VERIFICATION=true
```

⚠️ **Never use in production!**

---

## 🗄️ Database Schema

### **users**

| Column         | Type        | Description                  |
| -------------- | ----------- | ---------------------------- |
| id             | UUID        | Primary key                  |
| wallet_address | TEXT        | BSC wallet (unique)          |
| username       | TEXT        | Optional display name        |
| total_xp       | BIGINT      | Aggregated XP (auto-updated) |
| level          | INTEGER     | Auto-calculated from XP      |
| created_at     | TIMESTAMPTZ | Registration time            |
| updated_at     | TIMESTAMPTZ | Last update time             |

### **xp_log**

| Column           | Type        | Description                   |
| ---------------- | ----------- | ----------------------------- |
| id               | BIGSERIAL   | Primary key                   |
| wallet_address   | TEXT        | User wallet                   |
| action           | TEXT        | STAKE/WITHDRAW/CLAIM/NFT_MINT |
| xp_amount        | INTEGER     | XP earned                     |
| tx_hash          | TEXT        | Blockchain tx (unique)        |
| block_number     | BIGINT      | Block height                  |
| contract_address | TEXT        | Source contract               |
| timestamp        | TIMESTAMPTZ | Event time                    |

### **nfts**

| Column           | Type         | Description                |
| ---------------- | ------------ | -------------------------- |
| token_id         | INTEGER      | NFT ID (primary key)       |
| owner_address    | TEXT         | Current owner              |
| rarity           | TEXT         | Common/Rare/Epic/Legendary |
| multiplier       | NUMERIC(5,2) | APY boost (1.0-3.0)        |
| metadata_uri     | TEXT         | IPFS/HTTP link             |
| contract_address | TEXT         | NFT contract               |
| minted_at        | TIMESTAMPTZ  | Mint time                  |

### **badges**

| Column            | Type        | Description      |
| ----------------- | ----------- | ---------------- |
| id                | UUID        | Primary key      |
| wallet_address    | TEXT        | Badge owner      |
| badge_name        | TEXT        | Achievement name |
| badge_description | TEXT        | Description      |
| image_url         | TEXT        | Badge image      |
| xp_threshold      | INTEGER     | Required XP      |
| earned_at         | TIMESTAMPTZ | Award time       |

---

## ⚡ Performance Considerations

### **1. Idempotency via tx_hash Uniqueness**

**Problem:** Webhook providers may retry failed requests, causing duplicate events.

**Solution:** `tx_hash` column has UNIQUE constraint. Duplicate inserts fail silently (code 23505).

```typescript
if (error.code === "23505") {
  console.log("Duplicate ignored");
  return; // No error thrown
}
```

**Result:** Safe to retry webhooks unlimited times.

---

### **2. Database Triggers for Aggregation**

**Problem:** Aggregating XP in Node.js requires multiple DB queries and race conditions.

**Solution:** PostgreSQL trigger updates `users.total_xp` atomically on every `xp_log` insert.

```sql
CREATE TRIGGER trigger_update_xp_on_log_insert
  AFTER INSERT ON xp_log
  FOR EACH ROW
  EXECUTE FUNCTION update_user_xp_on_log_insert();
```

**Benefits:**

- ✅ No race conditions
- ✅ Guaranteed consistency
- ✅ Faster webhook response (<100ms)
- ✅ Less application code

---

### **3. Badge Auto-Award via Triggers**

**Problem:** Checking XP thresholds after every event is expensive.

**Solution:** Trigger fires on `users.total_xp` update, checks thresholds once.

```sql
IF NEW.total_xp >= 1000 AND (OLD.total_xp IS NULL OR OLD.total_xp < 1000) THEN
  INSERT INTO badges (wallet_address, badge_name, ...)
  ON CONFLICT DO NOTHING;
END IF;
```

**Result:** Badges awarded automatically when user crosses threshold.

---

### **4. Leaderboard Caching**

**Problem:** Leaderboard query can be expensive with 100k+ users.

**Solution:** In-memory cache with 30s TTL.

```typescript
if (cachedLeaderboard && now - cacheTimestamp < 30000) {
  return cachedLeaderboard;
}
```

**Production Upgrade:** Use Redis with TTL for multi-instance deployments.

---

### **5. Indexes for Query Performance**

```sql
-- User queries
CREATE INDEX idx_users_wallet ON users(wallet_address);
CREATE INDEX idx_users_total_xp ON users(total_xp DESC);

-- Leaderboard
CREATE INDEX idx_users_xp_level ON users(total_xp DESC, level DESC);

-- Activity timeline
CREATE INDEX idx_xp_log_wallet_timestamp ON xp_log(wallet_address, timestamp DESC);

-- NFT ownership
CREATE INDEX idx_nfts_owner ON nfts(owner_address);
```

---

## 🐛 Troubleshooting

### Webhook Returns 401 (Invalid Signature)

**Check:**

1. Signature header name matches (X-Webhook-Signature, X-Alchemy-Signature, etc.)
2. WEBHOOK_SECRET matches between sender and receiver
3. Payload is sent as raw JSON (no URL encoding)

**Debug:**

```bash
# Log incoming signature
console.log('Received:', request.headers.get('x-webhook-signature'));

# Log expected signature
const expected = crypto.createHmac('sha256', secret).update(body).digest('hex');
console.log('Expected:', expected);
```

---

### XP Not Aggregating

**Check:**

1. Trigger exists: `\df update_user_xp_on_log_insert` in psql
2. Trigger enabled: `SELECT * FROM pg_trigger WHERE tgname LIKE '%xp%';`
3. Check logs: `SELECT * FROM xp_log ORDER BY timestamp DESC LIMIT 10;`

**Manual Trigger:**

```sql
-- Recalculate XP for user
UPDATE users SET total_xp = (
  SELECT COALESCE(SUM(xp_amount), 0)
  FROM xp_log
  WHERE wallet_address = '0x1234...'
) WHERE wallet_address = '0x1234...';
```

---

### Badges Not Awarded

**Check:**

1. User XP crossed threshold: `SELECT total_xp FROM users WHERE wallet_address = '0x...';`
2. Trigger exists: `\df award_badges_on_xp_update`
3. Badge doesn't already exist (unique constraint)

**Manual Award:**

```sql
INSERT INTO badges (wallet_address, badge_name, badge_description, xp_threshold)
VALUES ('0x1234...', 'Test Badge', 'Manually awarded', 1000)
ON CONFLICT DO NOTHING;
```

---

## 📊 Monitoring

### Key Metrics to Track

1. **Webhook Response Time**: Target <100ms
2. **Failed Webhooks**: Should be 0 (all errors return 200)
3. **Duplicate Events**: Log count of 23505 errors
4. **XP Aggregation Lag**: Time between xp_log insert and users update
5. **Leaderboard Cache Hit Rate**: Should be >80%

### Logs to Monitor

```typescript
// Success
[Webhook] Inserted XP log: 0x1234... +100 XP (STAKE)

// Duplicate (expected)
[Webhook] Duplicate tx_hash ignored: 0xabc...

// Error (investigate)
[Webhook] Error inserting XP log: { code, message }
```

---

## 🚀 Production Deployment

### 1. Deploy to Vercel

```bash
vercel --prod
```

### 2. Configure Webhook URL

Update webhook provider (Alchemy/QuickNode) with:

```
https://your-app.vercel.app/api/webhooks/events
```

Add custom header:

```
X-Webhook-Signature: <computed HMAC>
```

### 3. Enable Production Mode

```bash
# .env.production
NODE_ENV=production
SKIP_WEBHOOK_VERIFICATION=false
```

### 4. Setup Redis for Caching (Optional)

Replace in-memory cache with Redis:

```typescript
import Redis from "ioredis";
const redis = new Redis(process.env.REDIS_URL);

const cached = await redis.get("leaderboard");
if (cached) return JSON.parse(cached);

await redis.setex("leaderboard", 30, JSON.stringify(data));
```

---

## 📝 File Structure

```
backend/
├── app/
│   └── api/
│       ├── webhooks/
│       │   └── events/
│       │       └── route.ts       # Webhook handler
│       ├── user/
│       │   └── route.ts           # User CRUD
│       ├── leaderboard/
│       │   └── route.ts           # Leaderboard query
│       └── nfts/
│           └── route.ts           # NFT queries
├── lib/
│   ├── supabase.ts                # Supabase client
│   └── webhook-security.ts       # HMAC verification
├── scripts/
│   └── test-webhook.ts            # Test utility
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql # Database schema
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## ✅ Final Checklist

Before going live:

- [ ] Database migration applied successfully
- [ ] All triggers created and enabled
- [ ] Webhook secret generated and configured
- [ ] Test webhook handler with curl
- [ ] Verify XP aggregation works
- [ ] Verify badges auto-award at thresholds
- [ ] Leaderboard returns correct rankings
- [ ] Signature verification passes in production
- [ ] Monitoring/logging configured
- [ ] Error alerts setup (Sentry/etc)

---

**Remember: DO NOT over-engineer. The database handles aggregation. Your API just inserts events and returns 200 quickly.**

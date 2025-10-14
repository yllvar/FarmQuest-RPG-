# 🚀 Complete Setup Guide

**⚠️ DO NOT over-engineer. Use Supabase triggers for aggregation; prefer DB to JS for simple aggregation.**

Follow these steps in order to get your backend running.

---

## 📋 Prerequisites

- Node.js 20+ installed
- Supabase account (free tier works)
- Text editor (VS Code recommended)
- curl or Postman for testing

---

## Step 1: Setup Supabase Database

### 1.1 Create Supabase Project

1. Go to https://supabase.com/dashboard
2. Click **New Project**
3. Name: `bsc-farming`
4. Database password: (save this securely)
5. Region: Choose closest to your users
6. Click **Create Project**

Wait 2-3 minutes for provisioning.

### 1.2 Run Database Migration

1. In Supabase Dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy entire contents of `supabase/migrations/001_initial_schema.sql`
4. Paste into SQL Editor
5. Click **Run** (or press Cmd+Enter)

Expected output:

```
Migration 001_initial_schema.sql completed successfully!
Tables created: users, xp_log, nfts, badges
Triggers created: XP aggregation, badge awards
Views created: leaderboard_view, user_stats, daily_xp_stats
```

### 1.3 Verify Tables Created

Run this query:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

Expected tables:

- badges
- nfts
- users
- xp_log

### 1.4 Get API Keys

1. Go to **Project Settings** → **API**
2. Copy these values:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: `eyJhbGc...` (long JWT)
   - **service_role key**: `eyJhbGc...` (different JWT)

⚠️ **Never commit service_role key to git!**

---

## Step 2: Setup Backend Project

### 2.1 Install Dependencies

```bash
cd backend
npm install
```

### 2.2 Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```bash
# From Supabase Dashboard
NEXT_PUBLIC_SUPABASE_URL=https://iihkpccagtjvztiecksb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpaGtwY2NhZ3Rqdnp0aWVja3NiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDM0Njg1MiwiZXhwIjoyMDc1OTIyODUyfQ.-yuTd5lvtAxX8FeuyoODy7BEYzFiq7HMtq373Jy904o

# Generate new secret
WEBHOOK_SECRET=$(openssl rand -hex 32)

# From smart contract deployment
NEXT_PUBLIC_CHAIN_ID=97
NEXT_PUBLIC_FARM_CORE_ADDRESS=0x...
NEXT_PUBLIC_BOOST_NFT_ADDRESS=0x...
```

Generate webhook secret:

```bash
openssl rand -hex 32
```

Save this value - you'll need it to configure webhook providers.

---

## Step 3: Start Development Server

```bash
npm run dev
```

Server starts at: http://localhost:3000

### Verify Server Running

```bash
curl http://localhost:3000/api/webhooks/events
```

Expected response:

```json
{
  "status": "ok",
  "service": "webhook-handler",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

## Step 4: Test Webhook Handler

### 4.1 Run Automated Tests

```bash
npm run test:webhook
```

This sends 5 test events and verifies:

- ✅ XP events inserted into `xp_log`
- ✅ User `total_xp` aggregated correctly
- ✅ Badges auto-awarded at thresholds
- ✅ Duplicate events ignored (idempotency)

### 4.2 Manual Test with curl

```bash
# Create test payload
PAYLOAD='{"user":"0x1234567890123456789012345678901234567890","xpAmount":100,"action":"STAKE","txHash":"0xtest123","blockNumber":1000000,"contractAddress":"0xfarmcore"}'

# Generate signature
SIGNATURE=$(echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "your-webhook-secret" | awk '{print $2}')

# Send webhook
curl -X POST http://localhost:3000/api/webhooks/events \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Signature: $SIGNATURE" \
  -d "$PAYLOAD"
```

Expected response:

```json
{
  "success": true,
  "processed": 1,
  "failed": 0,
  "duration_ms": 45
}
```

### 4.3 Verify Database State

In Supabase SQL Editor:

```sql
-- Check XP log
SELECT * FROM xp_log ORDER BY timestamp DESC LIMIT 5;

-- Check aggregated XP
SELECT wallet_address, total_xp, level
FROM users
ORDER BY total_xp DESC;

-- Check badges
SELECT wallet_address, badge_name, earned_at
FROM badges
ORDER BY earned_at DESC;

-- Check leaderboard
SELECT * FROM leaderboard_view LIMIT 10;
```

---

## Step 5: Test API Endpoints

### Get User Profile

```bash
curl "http://localhost:3000/api/user?wallet=0x1234567890123456789012345678901234567890"
```

### Update User

```bash
curl -X POST http://localhost:3000/api/user \
  -H "Content-Type: application/json" \
  -d '{"wallet_address":"0x1234567890123456789012345678901234567890","username":"TestFarmer"}'
```

### Get Leaderboard

```bash
curl "http://localhost:3000/api/leaderboard?limit=10"
```

### Get NFTs

```bash
curl "http://localhost:3000/api/nfts?owner=0x1234567890123456789012345678901234567890"
```

---

## Step 6: Configure Webhook Provider

### Option A: Alchemy Notify

1. Go to https://dashboard.alchemy.com/notify
2. Create new webhook
3. **Webhook URL**: `https://your-app.vercel.app/api/webhooks/events`
4. **Network**: Binance Smart Chain Testnet
5. **Contract Address**: Your FarmCore address
6. **Event**: `XPEvent(address,uint256,string)`
7. **Signing Key**: Your WEBHOOK_SECRET
8. Save

### Option B: QuickNode Functions

1. Go to https://dashboard.quicknode.com/functions
2. Create new function
3. **Trigger**: Event Log
4. **Contract**: Your FarmCore address
5. **Event Signature**: `XPEvent(address indexed user, uint256 xpAmount, string action)`
6. **Destination**: `https://your-app.vercel.app/api/webhooks/events`
7. **Header**: `X-Webhook-Signature: <computed HMAC>`
8. Deploy

### Option C: Custom Provider

Send POST requests with:

**Headers:**

```
Content-Type: application/json
X-Webhook-Signature: <HMAC-SHA256 of body using WEBHOOK_SECRET>
```

**Body:**

```json
{
  "user": "0x...",
  "xpAmount": 100,
  "action": "STAKE",
  "txHash": "0x...",
  "blockNumber": 1234567,
  "contractAddress": "0x..."
}
```

---

## Step 7: Deploy to Production

### 7.1 Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

### 7.2 Configure Production Environment

In Vercel Dashboard → Settings → Environment Variables:

```
NEXT_PUBLIC_SUPABASE_URL=https://iihkpccagtjvztiecksb.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ... (your actual key)
WEBHOOK_SECRET=your-production-secret
NODE_ENV=production
NEXT_PUBLIC_FARM_CORE_ADDRESS=0x...
NEXT_PUBLIC_BOOST_NFT_ADDRESS=0x...
```

### 7.3 Update Webhook Provider URLs

Change webhook URLs from:

```
http://localhost:3000/api/webhooks/events
```

To:

```
https://your-app.vercel.app/api/webhooks/events
```

### 7.4 Test Production Webhook

```bash
# Use production URL
WEBHOOK_URL=https://your-app.vercel.app/api/webhooks/events

# Send test event
curl -X POST $WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Signature: $SIGNATURE" \
  -d "$PAYLOAD"
```

---

## Step 8: Monitor & Maintain

### Enable Logging

In Vercel Dashboard:

- Go to **Observability** → **Logs**
- Filter by `/api/webhooks/events`

Watch for:

- ✅ `[Webhook] Inserted XP log: ...` (success)
- ⚠️ `[Webhook] Duplicate tx_hash ignored: ...` (expected)
- ❌ `[Webhook] Error: ...` (investigate)

### Database Monitoring

In Supabase Dashboard:

- **Database** → **Usage** - Check connection count
- **Logs** → **Postgres Logs** - Check slow queries

### Performance Metrics

Key metrics to track:

- Webhook response time: <100ms target
- Database trigger execution: <50ms
- Leaderboard cache hit rate: >80%
- Failed webhooks: Should be 0

---

## 🐛 Troubleshooting

### Error: "Invalid signature"

**Cause:** WEBHOOK_SECRET mismatch

**Fix:**

1. Check `.env` file has correct secret
2. Verify webhook provider uses same secret
3. Test signature generation:
   ```bash
   echo -n "$PAYLOAD" | openssl dgst -sha256 -hmac "$SECRET"
   ```

---

### Error: "Missing env.SUPABASE_SERVICE_ROLE_KEY"

**Cause:** Environment variable not set

**Fix:**

1. Verify `.env` file exists in `backend/` directory
2. Check variable name matches exactly (case-sensitive)
3. Restart dev server: `npm run dev`

---

### XP Not Aggregating

**Cause:** Trigger not created or disabled

**Fix:**

1. Re-run migration: `001_initial_schema.sql`
2. Verify trigger exists:
   ```sql
   SELECT * FROM pg_trigger WHERE tgname LIKE '%xp%';
   ```
3. Check trigger function:
   ```sql
   \df update_user_xp_on_log_insert
   ```

---

### Badges Not Awarded

**Cause:** XP threshold not crossed or trigger issue

**Fix:**

1. Check user's total XP:
   ```sql
   SELECT total_xp FROM users WHERE wallet_address = '0x...';
   ```
2. Manually award badge to test:
   ```sql
   INSERT INTO badges (wallet_address, badge_name, xp_threshold)
   VALUES ('0x...', 'Test Badge', 0)
   ON CONFLICT DO NOTHING;
   ```
3. Verify trigger:
   ```sql
   SELECT * FROM pg_trigger WHERE tgname LIKE '%badge%';
   ```

---

## ✅ Success Checklist

Before considering setup complete:

- [ ] Database migration ran successfully
- [ ] All 4 tables created (users, xp_log, nfts, badges)
- [ ] Triggers created and working (test with manual INSERT)
- [ ] Dev server starts without errors
- [ ] Webhook test script passes all 5 tests
- [ ] API endpoints return expected data
- [ ] Signature verification works
- [ ] XP aggregates correctly in database
- [ ] Badges auto-award at thresholds
- [ ] Leaderboard returns ranked users
- [ ] Production deployment successful
- [ ] Webhook provider configured and tested

---

## 📚 Next Steps

1. **Frontend Integration**: Connect Next.js frontend to these APIs
2. **Monitoring**: Setup error tracking (Sentry, LogRocket)
3. **Caching**: Upgrade to Redis for multi-instance deployments
4. **Analytics**: Add daily/weekly XP stats dashboards
5. **Optimization**: Add materialized views if leaderboard becomes slow

---

## 🆘 Need Help?

- **Database Issues**: Check Supabase Logs
- **Webhook Issues**: Check Vercel Function Logs
- **Signature Issues**: Use test script to generate valid signatures
- **Performance Issues**: Check `ARCHITECTURE.md` for optimization strategies

---

**Remember: DO NOT over-engineer. The database handles aggregation. Your API just inserts events and returns 200 quickly.**

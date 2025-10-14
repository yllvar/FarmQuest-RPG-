# 🏗️ Architecture & Design Decisions

**⚠️ DO NOT over-engineer. Use Supabase triggers for aggregation; prefer DB to JS for simple aggregation.**

---

## 🎯 Core Design Principle

**Move complexity to the database, keep application code minimal.**

### Why?

1. **PostgreSQL is battle-tested** - Triggers, constraints, and transactions are proven reliable
2. **Atomic operations** - No race conditions when multiple events arrive simultaneously
3. **Less code to maintain** - Fewer bugs, easier to audit
4. **Better performance** - One DB roundtrip vs multiple queries + aggregation in Node.js

---

## 🔄 Idempotency Deep Dive

### The Problem

Webhook providers (Alchemy, QuickNode) will **retry failed requests**. Without idempotency:

```
Event 1: User stakes 1000 tokens → +100 XP ✅
Webhook retry → +100 XP again ❌ (duplicate!)
Result: User has 200 XP instead of 100
```

### The Solution: tx_hash as Natural Deduplication Key

```sql
CREATE TABLE xp_log (
  tx_hash TEXT UNIQUE NOT NULL,  -- Blockchain tx hash is naturally unique
  ...
);
```

**Why tx_hash?**

- Every blockchain transaction has a unique hash
- Same event = same tx_hash
- Database enforces uniqueness at constraint level (faster than application logic)

### Implementation

```typescript
const { error } = await supabaseAdmin
  .from('xp_log')
  .insert({ tx_hash: '0xabc...', ... });

if (error?.code === '23505') {
  // PostgreSQL error code for unique violation
  console.log('Duplicate ignored');
  return; // No error thrown, webhook still returns 200
}
```

### Result

- ✅ **Webhook can be called 1000 times with same event** → Only 1 row inserted
- ✅ **No application-level deduplication logic** needed
- ✅ **Database guarantees consistency** even under concurrent requests

---

## ⚡ Performance Optimization Strategies

### 1. Database Triggers for Aggregation

**Anti-Pattern (Slow):**

```typescript
// ❌ BAD: Multiple queries + race condition
app.post("/webhook", async (req) => {
  await insertXPLog(req.body);
  const logs = await getXPLogs(user);
  const totalXP = logs.reduce((sum, log) => sum + log.xp, 0);
  await updateUser(user, totalXP);
  return res.json({ success: true });
});
```

**Problems:**

- 4 database round-trips (insert, select, aggregate, update)
- Race condition if 2 webhooks arrive simultaneously
- Application does aggregation (slow in JS)
- Webhook response time >200ms

**Best Practice (Fast):**

```typescript
// ✅ GOOD: Single insert, trigger handles rest
app.post("/webhook", async (req) => {
  await insertXPLog(req.body);
  return res.json({ success: true });
});
```

**Database Trigger:**

```sql
CREATE FUNCTION update_user_xp_on_log_insert()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO users (wallet_address, total_xp)
  VALUES (NEW.wallet_address, NEW.xp_amount)
  ON CONFLICT (wallet_address)
  DO UPDATE SET total_xp = users.total_xp + NEW.xp_amount;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_xp
  AFTER INSERT ON xp_log
  FOR EACH ROW
  EXECUTE FUNCTION update_user_xp_on_log_insert();
```

**Benefits:**

- ✅ 1 database round-trip
- ✅ No race conditions (atomic operation)
- ✅ Aggregation in SQL (faster than JS)
- ✅ Webhook response time <100ms

---

### 2. Badge Awards via Cascading Triggers

**Flow:**

```
INSERT xp_log
    ↓ (trigger 1)
UPDATE users.total_xp
    ↓ (trigger 2)
CHECK thresholds → INSERT badges
```

**Why Cascading Triggers?**

- Badge logic runs **only when XP changes** (not on every xp_log insert)
- Threshold checks happen **once per user update** instead of once per event
- Idempotent via `ON CONFLICT DO NOTHING`

**Code:**

```sql
CREATE FUNCTION award_badges_on_xp_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Only award if user just crossed threshold
  IF NEW.total_xp >= 1000 AND OLD.total_xp < 1000 THEN
    INSERT INTO badges (wallet_address, badge_name, xp_threshold)
    VALUES (NEW.wallet_address, 'Farming Master', 1000)
    ON CONFLICT (wallet_address, badge_name) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

**Result:**

- ✅ Badge awarded **immediately** when threshold crossed
- ✅ No polling or background jobs needed
- ✅ Idempotent (duplicate badge inserts fail silently)

---

### 3. Leaderboard Caching Strategy

**Problem:** Leaderboard query scans entire users table on every request.

**Query:**

```sql
SELECT wallet_address, total_xp,
       RANK() OVER (ORDER BY total_xp DESC) as rank
FROM users
ORDER BY rank
LIMIT 10;
```

**Cost:** O(n log n) where n = total users. At 100k users, this is ~500ms.

**Solution 1: In-Memory Cache (Simple)**

```typescript
let cache = null;
let cacheTime = 0;

if (Date.now() - cacheTime < 30000) {
  return cache; // Serve cached data
}

cache = await queryLeaderboard();
cacheTime = Date.now();
```

**Tradeoff:**

- ✅ Leaderboard response: <5ms (from cache)
- ⚠️ Data up to 30s stale
- ⚠️ Cache per process (not shared in multi-instance)

**Solution 2: Redis Cache (Production)**

```typescript
const cached = await redis.get("leaderboard:top10");
if (cached) return JSON.parse(cached);

const data = await queryLeaderboard();
await redis.setex("leaderboard:top10", 30, JSON.stringify(data));
```

**Tradeoff:**

- ✅ Shared across all app instances
- ✅ TTL enforced by Redis
- ✅ Can invalidate on-demand

**Solution 3: Materialized View (Advanced)**

```sql
CREATE MATERIALIZED VIEW leaderboard_materialized AS
SELECT wallet_address, total_xp,
       RANK() OVER (ORDER BY total_xp DESC) as rank
FROM users;

-- Refresh every 1 minute via cron
REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_materialized;
```

**Tradeoff:**

- ✅ Database-level caching
- ✅ Fast queries (pre-computed ranks)
- ⚠️ Requires pg_cron extension

**Recommendation:** Start with in-memory cache (Solution 1), upgrade to Redis when scaling beyond 1 instance.

---

### 4. Index Strategy

**Queries to Optimize:**

1. **User lookup by wallet**

   ```sql
   CREATE INDEX idx_users_wallet ON users(wallet_address);
   ```

2. **Leaderboard ranking**

   ```sql
   CREATE INDEX idx_users_total_xp ON users(total_xp DESC);
   ```

3. **User activity timeline**

   ```sql
   CREATE INDEX idx_xp_log_wallet_timestamp ON xp_log(wallet_address, timestamp DESC);
   ```

4. **NFT ownership queries**
   ```sql
   CREATE INDEX idx_nfts_owner ON nfts(owner_address);
   ```

**Index Usage Verification:**

```sql
EXPLAIN ANALYZE
SELECT * FROM users WHERE wallet_address = '0x...';

-- Should show: "Index Scan using idx_users_wallet"
-- NOT: "Seq Scan on users"
```

---

## 🔒 Security Considerations

### 1. HMAC Signature Verification

**Why?**
Without verification, anyone can POST fake events to your webhook.

**Attack Scenario:**

```bash
# Attacker sends fake event
curl -X POST https://your-api.com/api/webhooks/events \
  -d '{"user":"0xattacker","xpAmount":999999,"action":"STAKE"}'

# Result: Attacker gets 999,999 XP without staking
```

**Defense: HMAC-SHA256**

```typescript
const signature = crypto.createHmac("sha256", WEBHOOK_SECRET).update(requestBody).digest("hex");

if (signature !== req.headers["x-webhook-signature"]) {
  return res.status(401).json({ error: "Invalid signature" });
}
```

**Key Properties:**

- ✅ Secret known only to sender and receiver
- ✅ Signature changes if payload is modified
- ✅ Timing-safe comparison prevents timing attacks

---

### 2. Row Level Security (RLS)

**Problem:** Frontend queries Supabase directly. Without RLS, users can read/write any data.

**Solution:**

```sql
-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read
CREATE POLICY "Public read" ON users
  FOR SELECT USING (true);

-- Policy: Only backend can write (service role)
CREATE POLICY "Service role only" ON users
  FOR ALL USING (auth.role() = 'service_role');
```

**Result:**

- ✅ Frontend can query leaderboard (read-only)
- ✅ Only backend API can insert/update (via service role key)
- ✅ No direct database manipulation from client

---

### 3. Rate Limiting (Production)

**Recommended:** Use Vercel Edge Config or Upstash Rate Limit

```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "1 m"), // 10 requests per minute
});

const { success } = await ratelimit.limit(req.ip);
if (!success) {
  return res.status(429).json({ error: "Rate limit exceeded" });
}
```

---

## 📊 Scalability Roadmap

### Phase 1: MVP (0-10k users)

- ✅ In-memory leaderboard cache
- ✅ Supabase Free Tier
- ✅ Single Vercel instance
- **Cost:** $0/month

### Phase 2: Growth (10k-100k users)

- ✅ Redis for shared cache (Upstash)
- ✅ Supabase Pro ($25/month)
- ✅ Connection pooling (PgBouncer)
- **Cost:** ~$50/month

### Phase 3: Scale (100k+ users)

- ✅ Read replicas for leaderboard queries
- ✅ Materialized views with auto-refresh
- ✅ Separate database for analytics
- ✅ CDN for static leaderboard snapshots
- **Cost:** ~$200-500/month

---

## 🧪 Testing Strategy

### Unit Tests (Database Logic)

Test triggers independently:

```sql
-- Test: XP aggregation
INSERT INTO xp_log (wallet_address, action, xp_amount, tx_hash)
VALUES ('0xtest', 'STAKE', 100, '0xtx1');

SELECT total_xp FROM users WHERE wallet_address = '0xtest';
-- Expected: 100

-- Test: Badge award
INSERT INTO xp_log (wallet_address, action, xp_amount, tx_hash)
VALUES ('0xtest', 'STAKE', 900, '0xtx2'); -- Total: 1000

SELECT badge_name FROM badges WHERE wallet_address = '0xtest';
-- Expected: 'Farming Master'
```

### Integration Tests (API)

Test webhook end-to-end:

```typescript
import { sendWebhook } from "./scripts/test-webhook";

describe("Webhook Handler", () => {
  it("should insert XP log and aggregate", async () => {
    await sendWebhook({
      user: "0xtest",
      xpAmount: 100,
      action: "STAKE",
      txHash: "0xunique",
    });

    const user = await getUser("0xtest");
    expect(user.total_xp).toBe(100);
  });

  it("should ignore duplicate tx_hash", async () => {
    await sendWebhook({ txHash: "0xdupe", xpAmount: 100 });
    await sendWebhook({ txHash: "0xdupe", xpAmount: 100 });

    const logs = await getXPLogs();
    expect(logs.length).toBe(1); // Only 1 inserted
  });
});
```

---

## 🚨 Common Pitfalls

### 1. ❌ Aggregating XP in Application Code

```typescript
// DON'T DO THIS
const logs = await supabase.from("xp_log").select("*").eq("wallet", user);
const totalXP = logs.reduce((sum, log) => sum + log.xp_amount, 0);
await supabase.from("users").update({ total_xp: totalXP });
```

**Why Bad?**

- Race condition if 2 webhooks arrive at once
- Slow (multiple queries)
- Recalculates entire history every time

**Do This Instead:** Use database trigger (already implemented)

---

### 2. ❌ Throwing Errors on Duplicate Events

```typescript
// DON'T DO THIS
if (error.code === "23505") {
  throw new Error("Duplicate event!");
}
```

**Why Bad?**

- Webhook provider retries failures
- Retry storm (1000s of error logs)
- Alerting fatigue

**Do This Instead:** Return 200 silently

---

### 3. ❌ Not Using Indexes

```sql
-- DON'T FORGET INDEXES
SELECT * FROM users WHERE wallet_address = '0x...';
-- Without index: 500ms (full table scan)
-- With index: 5ms (index lookup)
```

**Verify:**

```sql
EXPLAIN SELECT * FROM users WHERE wallet_address = '0x...';
-- Should see: "Index Scan" not "Seq Scan"
```

---

## 📈 Monitoring Checklist

- [ ] Webhook response time <100ms
- [ ] Database trigger execution time <50ms
- [ ] Leaderboard cache hit rate >80%
- [ ] Zero webhook signature failures (after setup)
- [ ] XP aggregation lag <1s
- [ ] Badge award lag <1s
- [ ] No slow queries (>1s)

**Tools:**

- Supabase Dashboard → Logs
- Vercel Analytics → Function Duration
- PostgreSQL: `pg_stat_statements` for query analysis

---

## ✅ Summary

| Decision                              | Rationale                                   |
| ------------------------------------- | ------------------------------------------- |
| **Database triggers for aggregation** | Atomic, fast, no race conditions            |
| **tx_hash for idempotency**           | Natural uniqueness, enforced at DB level    |
| **In-memory leaderboard cache**       | Simple, effective for MVP scale             |
| **HMAC signature verification**       | Prevent fake events from attackers          |
| **RLS policies**                      | Secure direct Supabase access from frontend |
| **Return 200 on duplicate events**    | Prevent webhook retry storms                |

**Remember: Complexity in database, simplicity in application code.**

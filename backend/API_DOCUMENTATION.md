# 🚀 API Documentation

**⚠️ CRITICAL: When generating code, DO NOT over-engineer: return only needed data for UI; heavy processing should be performed by DB or background jobs.**

---

## 📋 Overview

This API provides endpoints for the gamified BSC farming dApp with built-in:

- ✅ Rate limiting (configurable per endpoint)
- ✅ ETag/Cache-Control headers for optimal caching
- ✅ Graceful error handling and fallbacks
- ✅ Input validation and sanitization
- ✅ Comprehensive logging

**Base URL:** `http://localhost:3000/api` (development) or `https://your-app.vercel.app/api` (production)

---

## 🔐 Authentication

Most endpoints are public (read-only). Admin endpoints require authentication:

```bash
# Authorization header
Authorization: Bearer YOUR_ADMIN_SECRET

# Or custom header
X-Admin-Secret: YOUR_ADMIN_SECRET
```

---

## 📊 Rate Limits

Default limits (configurable via environment variables):

| Endpoint               | Limit       | Window     |
| ---------------------- | ----------- | ---------- |
| GET /api/leaderboard   | 30 requests | 60 seconds |
| GET /api/user          | 60 requests | 60 seconds |
| GET /api/nfts          | 60 requests | 60 seconds |
| POST /api/user         | 10 requests | 60 seconds |
| POST /api/nfts         | 20 requests | 60 seconds |
| POST /api/badges/regen | Admin only  | -          |

**Rate Limit Response Headers:**

```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 2024-01-01T00:01:00.000Z
```

**429 Response:**

```json
{
  "error": "Rate limit exceeded"
}
```

---

## 🏆 GET /api/leaderboard

Fetch ranked leaderboard with pagination.

### Parameters

| Parameter | Type    | Required | Default | Description                |
| --------- | ------- | -------- | ------- | -------------------------- |
| limit     | integer | No       | 10      | Results per page (max 100) |
| page      | integer | No       | 1       | Page number (1-indexed)    |

### Example Request

```bash
curl "https://your-app.vercel.app/api/leaderboard?limit=10&page=1"
```

### Example Response

```json
{
  "data": [
    {
      "wallet_address": "0x1234567890123456789012345678901234567890",
      "username": "TopFarmer",
      "total_xp": 15000,
      "level": 12,
      "rank": 1,
      "created_at": "2024-01-01T00:00:00.000Z"
    },
    {
      "wallet_address": "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      "username": null,
      "total_xp": 12000,
      "level": 10,
      "rank": 2,
      "created_at": "2024-01-02T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 234,
    "totalPages": 24
  },
  "cached": false,
  "cache_age_ms": 0
}
```

### Response Headers

```
Cache-Control: max-age=30, s-maxage=60, stale-while-revalidate=30
ETag: "a1b2c3d4e5f6"
X-RateLimit-Limit: 30
X-RateLimit-Remaining: 29
```

### Errors

```json
// 503 Service Unavailable
{
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 },
  "cached": false,
  "error": true,
  "message": "Service temporarily unavailable"
}
```

---

## 👤 GET /api/user

Fetch comprehensive user profile including NFTs, badges, and recent activity.

### Parameters

| Parameter | Type   | Required | Description                   |
| --------- | ------ | -------- | ----------------------------- |
| wallet    | string | Yes      | User's wallet address (0x...) |

### Example Request

```bash
curl "https://your-app.vercel.app/api/user?wallet=0x1234567890123456789012345678901234567890"
```

### Example Response

```json
{
  "wallet_address": "0x1234567890123456789012345678901234567890",
  "username": "FarmerJoe",
  "total_xp": 5500,
  "level": 7,
  "badge_count": 4,
  "nft_count": 2,
  "rank": 15,
  "nfts": [
    {
      "token_id": 1,
      "rarity": "Legendary",
      "multiplier": 2.0,
      "metadata_uri": "ipfs://QmXx...",
      "minted_at": "2024-01-01T12:00:00.000Z"
    }
  ],
  "badges": [
    {
      "badge_name": "Legendary Farmer",
      "badge_description": "Reached 5,000 XP",
      "image_url": "https://your-app.vercel.app/api/og/badge?badge=Legendary+Farmer&xp=5000",
      "earned_at": "2024-01-05T10:30:00.000Z",
      "xp_threshold": 5000
    }
  ],
  "recent_activity": [
    {
      "action": "STAKE",
      "xp_amount": 100,
      "timestamp": "2024-01-05T10:00:00.000Z",
      "tx_hash": "0xabc123..."
    }
  ]
}
```

### Response Headers

```
Cache-Control: max-age=10, s-maxage=30, stale-while-revalidate=15
ETag: "7g8h9i0j1k2l"
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 59
```

### Errors

```json
// 400 Bad Request
{
  "error": "Missing wallet parameter"
}

// 400 Bad Request
{
  "error": "Invalid wallet address format"
}

// 404 Not Found
{
  "error": "User not found"
}

// 503 Service Unavailable
{
  "error": true,
  "message": "Service temporarily unavailable"
}
```

---

## 🖼️ GET /api/nfts

Fetch NFTs with optional filtering by owner or rarity.

### Parameters

| Parameter | Type    | Required | Default | Description                                   |
| --------- | ------- | -------- | ------- | --------------------------------------------- |
| owner     | string  | No       | -       | Filter by owner address                       |
| rarity    | string  | No       | -       | Filter by rarity (Common/Rare/Epic/Legendary) |
| limit     | integer | No       | 50      | Results limit (max 100)                       |

### Example Request

```bash
# All NFTs
curl "https://your-app.vercel.app/api/nfts"

# User's NFTs
curl "https://your-app.vercel.app/api/nfts?owner=0x1234567890123456789012345678901234567890"

# Legendary NFTs only
curl "https://your-app.vercel.app/api/nfts?rarity=Legendary"
```

### Example Response

```json
{
  "data": [
    {
      "token_id": 1,
      "owner_address": "0x1234567890123456789012345678901234567890",
      "rarity": "Legendary",
      "multiplier": 2.0,
      "metadata_uri": "ipfs://QmXx...",
      "contract_address": "0xboostnft...",
      "minted_at": "2024-01-01T12:00:00.000Z",
      "updated_at": "2024-01-01T12:00:00.000Z"
    }
  ],
  "summary": {
    "total": 1,
    "by_rarity": {
      "Common": 0,
      "Rare": 0,
      "Epic": 0,
      "Legendary": 1
    },
    "avg_multiplier": 2.0
  }
}
```

### Response Headers

```
Cache-Control: max-age=30, s-maxage=60, stale-while-revalidate=30
ETag: "m3n4o5p6q7r8"
```

### Errors

```json
// 400 Bad Request
{
  "error": "Invalid owner address format"
}

// 400 Bad Request
{
  "error": "Invalid rarity. Must be one of: Common, Rare, Epic, Legendary"
}
```

---

## ✏️ POST /api/user

Create or update user profile (username only).

### Request Body

```json
{
  "wallet_address": "0x1234567890123456789012345678901234567890",
  "username": "MyUsername"
}
```

### Validation Rules

- **wallet_address**: Required, valid Ethereum address format
- **username**: Optional, max 50 characters, trimmed whitespace

### Example Request

```bash
curl -X POST "https://your-app.vercel.app/api/user" \
  -H "Content-Type: application/json" \
  -d '{
    "wallet_address": "0x1234567890123456789012345678901234567890",
    "username": "FarmerJoe"
  }'
```

### Example Response

```json
{
  "id": "uuid-here",
  "wallet_address": "0x1234567890123456789012345678901234567890",
  "username": "FarmerJoe",
  "total_xp": 0,
  "level": 0,
  "created_at": "2024-01-01T12:00:00.000Z",
  "updated_at": "2024-01-01T12:00:00.000Z"
}
```

### Errors

```json
// 400 Bad Request
{
  "error": "Missing wallet_address"
}

// 400 Bad Request
{
  "error": "Invalid wallet address format"
}

// 400 Bad Request
{
  "error": "Username must be a string with max 50 characters"
}

// 400 Bad Request
{
  "error": "Username cannot be empty"
}
```

---

## 📝 POST /api/nfts

Insert NFT record after on-chain mint (backend use only).

### Request Body

```json
{
  "token_id": 1,
  "owner_address": "0x1234567890123456789012345678901234567890",
  "rarity": "Rare",
  "multiplier": 1.3,
  "metadata_uri": "ipfs://QmXx...",
  "contract_address": "0xboostnft..."
}
```

### Validation Rules

- **token_id**: Required, integer
- **owner_address**: Required, valid Ethereum address
- **contract_address**: Required, valid Ethereum address
- **rarity**: Optional, one of: Common, Rare, Epic, Legendary (default: Common)
- **multiplier**: Optional, number (default: 1.2)
- **metadata_uri**: Optional, string

### Example Request

```bash
curl -X POST "https://your-app.vercel.app/api/nfts" \
  -H "Content-Type: application/json" \
  -d '{
    "token_id": 1,
    "owner_address": "0x1234567890123456789012345678901234567890",
    "rarity": "Legendary",
    "multiplier": 2.0,
    "metadata_uri": "ipfs://QmXx...",
    "contract_address": "0xboostnft..."
  }'
```

### Example Response

```json
{
  "token_id": 1,
  "owner_address": "0x1234567890123456789012345678901234567890",
  "rarity": "Legendary",
  "multiplier": 2.0,
  "metadata_uri": "ipfs://QmXx...",
  "contract_address": "0xboostnft...",
  "minted_at": "2024-01-01T12:00:00.000Z",
  "updated_at": "2024-01-01T12:00:00.000Z"
}
```

### Errors

```json
// 400 Bad Request
{
  "error": "Missing required fields: token_id, owner_address, contract_address"
}

// 400 Bad Request
{
  "error": "Invalid owner_address format"
}

// 400 Bad Request
{
  "error": "Invalid rarity. Must be one of: Common, Rare, Epic, Legendary"
}
```

---

## 🔄 POST /api/badges/regen

Regenerate badge OG images (admin only).

### Authentication Required

```
Authorization: Bearer YOUR_ADMIN_SECRET
```

### Request Body (Optional)

```json
{
  "wallet_address": "0x1234567890123456789012345678901234567890"
}
```

If `wallet_address` is provided, only regenerate badges for that user. Otherwise, regenerate all badges.

### Example Request

```bash
curl -X POST "https://your-app.vercel.app/api/badges/regen" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-admin-secret" \
  -d '{}'
```

### Example Response

```json
{
  "success": true,
  "message": "Regenerated 25 badge images",
  "regenerated": 25,
  "failed": 0,
  "results": [
    { "id": "badge-uuid-1", "success": true, "image_url": "https://..." },
    { "id": "badge-uuid-2", "success": true, "image_url": "https://..." }
  ]
}
```

### Errors

```json
// 401 Unauthorized
{
  "error": "Unauthorized"
}

// 400 Bad Request
{
  "error": "Invalid wallet address format"
}
```

---

## 🧪 Testing

### Run All Tests

```bash
cd backend
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

Expected output:

```
Test Suites: 3 passed, 3 total
Tests:       25 passed, 25 total
Coverage:    > 70% lines, functions, branches
```

### Example Test

```typescript
import { describe, it, expect } from "@jest/globals";

describe("GET /api/leaderboard", () => {
  it("should return leaderboard data", async () => {
    const response = await fetch("http://localhost:3000/api/leaderboard");
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data).toBeInstanceOf(Array);
    expect(data.pagination).toBeDefined();
  });
});
```

---

## 🚀 Deployment

### Environment Variables

```bash
# .env.production
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ADMIN_SECRET=your-admin-secret
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app

# Rate limiting (optional)
RATE_LIMIT_MAX_REQUESTS=60
RATE_LIMIT_WINDOW_MS=60000
```

### Deploy to Vercel

```bash
vercel --prod
```

### Configure Vercel Environment Variables

1. Go to Vercel Dashboard → Project → Settings → Environment Variables
2. Add all variables from `.env.production`
3. Redeploy

---

## 📊 Monitoring

### Key Metrics

Monitor these in your production logs:

```typescript
// Success
[API] Leaderboard query: 45ms, cached: true
[API] User profile fetched: 0x1234..., NFTs: 2, badges: 3

// Rate limiting
[API] Rate limit exceeded for IP: 1.2.3.4

// Errors
[API] Error fetching leaderboard: { message: 'Connection timeout' }
[API] Graceful fallback served for user: 0x1234...
```

### Health Check

```bash
# Check all endpoints
curl https://your-app.vercel.app/api/leaderboard
curl https://your-app.vercel.app/api/user?wallet=0x...
curl https://your-app.vercel.app/api/nfts
```

---

## 🔧 Troubleshooting

### Issue: High Cache Miss Rate

**Solution:** Increase `CACHE_TTL_MS` in leaderboard route.

### Issue: Rate Limit Too Strict

**Solution:** Adjust `RATE_LIMIT_MAX_REQUESTS` environment variable.

### Issue: Slow Response Times

**Solution:**

1. Check Supabase query performance
2. Add database indexes if needed
3. Enable Redis caching for production

### Issue: 503 Errors

**Solution:**

1. Check Supabase status
2. Verify service role key is valid
3. Check database connection pool

---

## 📝 Best Practices

### Frontend Integration

```typescript
// React example
import { useState, useEffect } from "react";

function useLeaderboard(limit = 10) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/leaderboard?limit=${limit}`)
      .then((res) => res.json())
      .then((data) => {
        setData(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to fetch leaderboard:", err);
        setLoading(false);
      });
  }, [limit]);

  return { data, loading };
}
```

### Error Handling

```typescript
async function fetchUser(wallet: string) {
  try {
    const response = await fetch(`/api/user?wallet=${wallet}`);

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error("Rate limit exceeded. Please try again later.");
      }
      if (response.status === 404) {
        throw new Error("User not found");
      }
      throw new Error("Failed to fetch user");
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching user:", error);
    throw error;
  }
}
```

### Caching Strategy

```typescript
// Use ETags for conditional requests
const etag = localStorage.getItem("leaderboard-etag");

const response = await fetch("/api/leaderboard", {
  headers: etag ? { "If-None-Match": etag } : {},
});

if (response.status === 304) {
  // Use cached data
  return JSON.parse(localStorage.getItem("leaderboard-data"));
}

const data = await response.json();
const newEtag = response.headers.get("etag");

localStorage.setItem("leaderboard-data", JSON.stringify(data));
localStorage.setItem("leaderboard-etag", newEtag);

return data;
```

---

**Remember: DO NOT over-engineer: return only needed data for UI; heavy processing should be performed by DB or background jobs.**

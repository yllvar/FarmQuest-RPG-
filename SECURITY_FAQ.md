# 🔒 Security & Trust FAQ

**Addressing centralization, off-chain logic, and security concerns**

---

## 📋 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Centralization Tradeoffs](#centralization-tradeoffs)
3. [Off-Chain Logic in Supabase](#off-chain-logic-in-supabase)
4. [Mitigation Strategies](#mitigation-strategies)
5. [What Can Go Wrong](#what-can-go-wrong)
6. [Trust Assumptions](#trust-assumptions)
7. [Future Decentralization Path](#future-decentralization-path)
8. [Audits & Verification](#audits--verification)

---

## Architecture Overview

### What's On-Chain vs Off-Chain?

```
┌─────────────────────────────────────────────────────────┐
│                      ON-CHAIN (BSC)                      │
│              ✅ Trustless & Immutable                     │
├─────────────────────────────────────────────────────────┤
│  - Token custody (your staked tokens)                    │
│  - Reward distribution                                   │
│  - NFT ownership                                          │
│  - XP event emissions                                     │
│  - Smart contract logic                                   │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                  OFF-CHAIN (Supabase)                    │
│            ⚠️ Requires Trust in Operator                 │
├─────────────────────────────────────────────────────────┤
│  - XP aggregation & leaderboard                          │
│  - Badge system                                           │
│  - User profiles & usernames                              │
│  - Activity history                                       │
│  - Frontend data display                                  │
└─────────────────────────────────────────────────────────┘
```

### Why This Split?

**Gas Efficiency**: Storing leaderboards on-chain would cost thousands in gas fees and make the dApp unusable.

**Flexibility**: Off-chain game mechanics can be updated without redeploying contracts.

**User Experience**: Fast queries and real-time updates without blockchain delays.

**Cost**: Running complex queries on-chain is prohibitively expensive.

---

## Centralization Tradeoffs

### What is Centralized?

#### 1. **XP Tracking** (High Centralization)

**Reality**: XP is tracked in Supabase PostgreSQL database.

**Risk**: Database operator could:

- Manipulate XP values
- Delete user records
- Alter leaderboard rankings

**Why Acceptable**:

- XP doesn't affect token custody
- XP doesn't control reward distribution
- Users can verify XP by checking blockchain events
- It's a "cosmetic" gamification layer

**Mitigation**: See [Mitigation Strategies](#mitigation-strategies)

#### 2. **Leaderboard** (High Centralization)

**Reality**: Rankings calculated and displayed from Supabase.

**Risk**: Operator could show false rankings.

**Why Acceptable**:

- Leaderboard is for entertainment/competition
- Doesn't affect actual token yields
- Users care more about their own XP than global rank

#### 3. **Badge System** (High Centralization)

**Reality**: Badges stored in Supabase, awarded by database triggers.

**Risk**: Operator could award/revoke badges arbitrarily.

**Why Acceptable**:

- Badges are purely cosmetic achievements
- No financial value
- Users value self-progression over badges

#### 4. **NFT Metadata** (Medium Centralization)

**Reality**: Metadata stored on IPFS (decentralized) but initially staged in Supabase.

**Risk**: Operator could manipulate metadata before IPFS pinning.

**Why Acceptable**:

- Final metadata is on IPFS (immutable)
- NFT multipliers are verified on-chain
- Users can verify metadata URI matches IPFS hash

**Mitigation**: All production NFTs use IPFS URIs only.

### What is Decentralized?

#### 1. **Token Custody** (Fully Decentralized ✅)

**Reality**: Your staked tokens are in smart contracts.

**Trust Level**: Trustless - only you can withdraw.

**Cannot be changed**: Even contract owner cannot steal your tokens.

**Verification**: Check contract code on BSCScan (verified).

#### 2. **Reward Distribution** (Fully Decentralized ✅)

**Reality**: Rewards calculated by smart contract logic.

**Trust Level**: Trustless - math is on-chain.

**Cannot be changed**: APY formula is in immutable contract.

**Verification**: Calculate yourself using contract functions.

#### 3. **NFT Ownership** (Fully Decentralized ✅)

**Reality**: NFTs are ERC-721 tokens on BSC.

**Trust Level**: Trustless - you own the NFT.

**Cannot be changed**: Only you can transfer/sell your NFT.

**Verification**: Check ownership on BSCScan.

#### 4. **NFT Multipliers** (Fully Decentralized ✅)

**Reality**: Multiplier values stored in smart contract.

**Trust Level**: Trustless - immutable after minting.

**Cannot be changed**: Even contract owner cannot alter multipliers.

**Verification**: Call `getBoostInfo()` on contract.

---

## Off-Chain Logic in Supabase

### What Happens in Supabase?

#### 1. **XP Aggregation**

**Process**:

```
1. Smart contract emits XPEvent
2. Webhook sends event to backend
3. Backend verifies signature (HMAC)
4. Insert into xp_log table
5. Database trigger updates users.total_xp
6. Trigger recalculates level & rank
```

**Vulnerability**: Backend could ignore events or fake XP.

**Mitigation**:

- Webhook signature verification (prevents fake events)
- XP events are on-chain (users can verify)
- Transaction hash stored (auditable)
- Idempotency (prevents double-counting)

#### 2. **Badge Awarding**

**Process**:

```
1. User reaches XP threshold
2. Database trigger checks badge_definitions table
3. If eligible, insert into badges table
4. Badge image generated/fetched
```

**Vulnerability**: Trigger could malfunction or be manipulated.

**Mitigation**:

- Trigger logic is open source
- Badge thresholds are documented
- Users can audit their own badge eligibility
- Badges have no financial value

#### 3. **Leaderboard Ranking**

**Process**:

```
1. Database trigger recalculates ranks on XP changes
2. Frontend queries users table ordered by total_xp
3. Display with pagination
```

**Vulnerability**: Ranks could be manipulated in database.

**Mitigation**:

- Leaderboard is cached with ETag (users see consistent view)
- Rankings can be audited against blockchain events
- Transparency: show transaction hashes for top users

---

## Mitigation Strategies

### 1. On-Chain Event Verification

**Users can verify their XP independently:**

```typescript
// Verify XP from blockchain events
const provider = new ethers.JsonRpcProvider(BSC_RPC_URL);
const farmCore = new ethers.Contract(FARM_CORE_ADDRESS, ABI, provider);

const filter = farmCore.filters.XPEvent(myAddress);
const events = await farmCore.queryFilter(filter, 0, "latest");

const totalXP = events.reduce((sum, event) => {
  return sum + parseInt(event.args.xpAmount);
}, 0);

console.log(`Blockchain XP: ${totalXP}`);
console.log(`Database XP: ${profileData.total_xp}`);
// These should match!
```

### 2. Webhook Signature Verification

**Backend verifies all webhooks with HMAC:**

```typescript
function verifyWebhookSignature(payload: string, signature: string): boolean {
  const expectedSignature = crypto
    .createHmac("sha256", WEBHOOK_SECRET)
    .update(payload)
    .digest("hex");

  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
}
```

**What this prevents**:

- Fake XP events
- Replay attacks
- Unauthorized data injection

**What this doesn't prevent**:

- Backend operator ignoring valid events
- Backend operator with access to WEBHOOK_SECRET forging events

### 3. Idempotency via Transaction Hash

**Each XP event is tagged with tx_hash:**

```sql
CREATE UNIQUE INDEX idx_xp_log_tx_hash
ON xp_log(tx_hash);
```

**What this prevents**:

- Double-counting the same transaction
- Duplicate webhooks

**How it works**:

- Transaction hash is unique per blockchain event
- Database rejects duplicate tx_hash
- User XP only increases once per transaction

### 4. Open Source Code

**All backend logic is public:**

- Smart contracts: Verified on BSCScan
- Backend API: GitHub repository
- Database schema: Supabase migrations in repo
- Triggers: SQL in migrations

**Users can**:

- Review XP calculation logic
- Audit badge thresholds
- Verify ranking algorithm
- Run own backend if desired

### 5. Read-Only Frontend Access

**Frontend uses Supabase anon key:**

- Can only READ data
- Cannot write/update directly
- All writes go through backend API
- API has rate limiting and validation

**What this prevents**:

- Users manipulating their own XP
- Frontend XSS attacks affecting database
- Unauthorized data modifications

### 6. Rate Limiting

**All API endpoints are rate-limited:**

```typescript
// Example: 60 requests per minute
await checkRateLimit(userIP, {
  maxRequests: 60,
  windowMs: 60000,
});
```

**What this prevents**:

- DDoS attacks on backend
- Spam attacks on webhooks
- Excessive database queries

### 7. Row Level Security (RLS)

**Supabase tables have RLS policies:**

```sql
-- Users can read all, but only service role can write
CREATE POLICY "Enable read for all" ON users
  FOR SELECT USING (true);

CREATE POLICY "Enable write for service role only" ON users
  FOR ALL USING (auth.role() = 'service_role');
```

**What this prevents**:

- Direct database manipulation by users
- SQL injection (Supabase prevents this anyway)
- Unauthorized writes

---

## What Can Go Wrong

### Scenario 1: Backend Goes Down

**What happens**:

- XP events stop being indexed
- Leaderboard stops updating
- Users can't see latest XP

**What still works**:

- Staking/withdrawing
- Reward claiming
- NFT minting
- Token custody

**Recovery**:

- Backend comes back online
- Webhook backfills missed events
- XP catches up from blockchain

**Impact**: Temporary UI staleness. No financial loss.

### Scenario 2: Supabase Database Compromised

**What happens**:

- XP values could be manipulated
- Leaderboard could show false rankings
- Badges could be falsely awarded

**What still works**:

- Token custody (on-chain)
- Reward distribution (on-chain)
- NFT ownership (on-chain)

**Recovery**:

- Restore database from backup
- Re-index XP from blockchain events
- Recalculate correct rankings

**Impact**: Cosmetic gaming layer affected. No financial loss.

### Scenario 3: Malicious Operator

**Worst case**:

- Operator manipulates XP to favor certain users
- Operator shows fake leaderboard
- Operator awards badges arbitrarily

**What operator CANNOT do**:

- Steal your staked tokens
- Prevent you from withdrawing
- Alter your reward rate
- Take your NFTs
- Change on-chain data

**Impact**: Gaming layer loses integrity. Financial layer unaffected.

**User recourse**:

- Verify XP from blockchain
- Fork project and run own backend
- Exit and withdraw all funds

### Scenario 4: Smart Contract Bug

**Risk**: Bug in FarmCore or BoostNFT contract.

**Impact**: Could affect token custody or rewards.

**Mitigation**:

- Contracts use OpenZeppelin libraries (audited)
- Comprehensive test suite
- Security audit before mainnet (recommended)
- ReentrancyGuard on all functions
- Input validation

**User protection**:

- Start with small stakes on testnet
- Verify contract on BSCScan
- Review contract code (open source)
- Diversify across multiple protocols

---

## Trust Assumptions

### What You Must Trust

#### 1. Smart Contract Security

**Assumption**: Contracts are bug-free.

**Risk**: High - bugs could lock funds.

**Mitigation**: Testing, audits, gradual rollout.

#### 2. Backend Operator Honesty (for XP only)

**Assumption**: Backend indexes XP events correctly.

**Risk**: Low - only affects cosmetics.

**Mitigation**: Users can verify, open source code.

#### 3. Supabase Availability

**Assumption**: Database is accessible.

**Risk**: Low - temporary outage only.

**Mitigation**: Backups, monitoring, failover plans.

### What You DON'T Need to Trust

#### 1. Token Custody ✅

**No trust needed**: Smart contracts enforce rules.

#### 2. Reward Calculation ✅

**No trust needed**: On-chain math is verifiable.

#### 3. NFT Ownership ✅

**No trust needed**: ERC-721 standard, blockchain-secured.

---

## Future Decentralization Path

### Phase 1: Current (MVP) ⬅ You are here

- Smart contracts for value
- Supabase for gamification
- Centralized backend

### Phase 2: Event Indexing

- Add subgraph (The Graph protocol)
- Decentralized event indexing
- Backend becomes optional

### Phase 3: Decentralized Storage

- Move all metadata to IPFS
- Use Arweave for permanent storage
- Remove Supabase Storage dependency

### Phase 4: DAO Governance

- Create governance token
- Community votes on APY changes
- Decentralize admin functions

### Phase 5: Fully Decentralized

- P2P backend (libp2p)
- IPFS-hosted frontend
- ENS domain
- Zero centralized infrastructure

**Timeline**: Phases 2-5 are post-MVP goals, not commitments.

---

## Audits & Verification

### Smart Contracts

**Status**: Not yet audited (MVP phase)

**Audit Recommendation**: Before mainnet launch with significant TVL.

**Recommended Auditors**:

- OpenZeppelin
- ConsenSys Diligence
- Trail of Bits
- Quantstamp

**What to audit**:

- FarmCore.sol
- BoostNFT.sol
- Access control
- Reentrancy protection
- Arithmetic operations

**Cost**: $5,000 - $15,000 for full audit

### Backend Security

**Open Source**: GitHub repository

**Security Practices**:

- Webhook signature verification
- Rate limiting
- Input validation
- Row Level Security
- Service role key protection

**Audit**: Can be reviewed by anyone

### Frontend Security

**Practices**:

- Only anon key in bundle
- No private keys ever stored
- XSS protection
- CSP headers
- HTTPS only

---

## Transparency Commitments

### What We Promise

1. **Open Source Everything**
   - Smart contracts on BSCScan (verified)
   - Backend code on GitHub
   - Frontend code on GitHub
   - Database schema public

2. **Verifiable XP**
   - Users can check blockchain events
   - Transaction hashes stored
   - Formula documented

3. **No Hidden Admin Powers**
   - Contract functions documented
   - Owner can't steal funds
   - NFT multipliers immutable

4. **Incident Response**
   - Public disclosure of issues
   - Detailed post-mortems
   - User communication via Twitter/Discord

### What We Cannot Promise

1. **100% Uptime**
   - Backend/database can go down
   - Blockchain-side always works

2. **Perfect Security**
   - Bugs are possible
   - Users should start small

3. **Permanent Operation**
   - Team could shut down backend
   - Users would need to fork or exit

---

## Conclusion

### Centralization Reality

This dApp is **partially centralized by design**:

✅ **Financial layer**: Fully decentralized (on-chain)
⚠️ **Gaming layer**: Centralized (off-chain)

### Is This Bad?

**For an MVP: No.** This is a pragmatic approach that:

- Keeps gas costs reasonable
- Allows rapid iteration
- Maintains security where it matters
- Provides excellent UX

**For long-term**: Progressive decentralization is planned.

### Should You Use It?

**Yes, if**:

- You understand the tradeoffs
- You trust the operator (or can verify yourself)
- You're comfortable with partial centralization
- You care about fun UX over pure decentralization

**Maybe not, if**:

- You require 100% decentralization
- You distrust all centralized components
- You're staking life savings (don't do this anyway!)

### Bottom Line

**Your funds are safe** (on-chain, trustless).  
**Your XP is verifiable** (blockchain events).  
**Your experience is centralized** (for now).

This is a **reasonable compromise** for an engaging, usable dApp.

---

**Questions? Read the code. Verify on-chain. Trust, but verify.** 🔒✅

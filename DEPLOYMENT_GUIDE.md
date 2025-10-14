# 🚀 Deployment Guide

**Step-by-step deployment for BSC Testnet/Mainnet, Vercel, Supabase, and IPFS.**  
**Keep pipeline minimal and easily reversible.**

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Smart Contract Deployment](#smart-contract-deployment)
3. [Supabase Setup](#supabase-setup)
4. [Frontend Deployment (Vercel)](#frontend-deployment-vercel)
5. [Backend Deployment (Vercel)](#backend-deployment-vercel)
6. [NFT Metadata (IPFS/Pinata)](#nft-metadata-ipfspinata)
7. [GitHub Actions Setup](#github-actions-setup)
8. [Rollback Procedures](#rollback-procedures)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### 1. Accounts & API Keys

- [ ] **Wallet** with BNB for gas (testnet: 0.5 BNB, mainnet: 5+ BNB)
- [ ] **BSCScan API Key** (https://bscscan.com/apis)
- [ ] **Vercel Account** (https://vercel.com)
- [ ] **Supabase Project** (https://supabase.com)
- [ ] **Pinata Account** (https://pinata.cloud)
- [ ] **WalletConnect Project ID** (https://cloud.walletconnect.com)
- [ ] **GitHub Repository** with Actions enabled

### 2. Local Setup

```bash
# Clone repository
git clone <your-repo-url>
cd bsc-game

# Install dependencies
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..

# Compile contracts
npm run compile
```

### 3. Environment Files

Create `.env` files:

**Root `.env` (for contracts):**

```bash
# BSC Configuration
BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545/
BSC_MAINNET_RPC_URL=https://bsc-dataseed.binance.org/
PRIVATE_KEY=your-wallet-private-key
BSCSCAN_API_KEY=your-bscscan-api-key

# Mainnet Token Addresses (only if deploying to mainnet)
MAINNET_STAKE_TOKEN=0x...
MAINNET_REWARD_TOKEN=0x...

# Optional: Gas Reporter
COINMARKETCAP_API_KEY=your-cmc-api-key
REPORT_GAS=false
```

**Backend `.env`:**

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ADMIN_SECRET=$(openssl rand -hex 32)
WEBHOOK_SECRET=$(openssl rand -hex 32)
```

**Frontend `.env.local`:**

```bash
NEXT_PUBLIC_CHAIN_ID=97
NEXT_PUBLIC_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545/
NEXT_PUBLIC_FARM_CORE_ADDRESS=0x...  # After deployment
NEXT_PUBLIC_BOOST_NFT_ADDRESS=0x...  # After deployment
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_API_URL=https://your-backend.vercel.app/api
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id
```

---

## Smart Contract Deployment

### Testnet Deployment

```bash
# 1. Get testnet BNB
# Visit: https://testnet.bnbchain.org/faucet-smart

# 2. Run deployment script
npx hardhat run scripts/deploy-full.ts --network bscTestnet

# Output will show:
# - Stake Token address
# - Reward Token address
# - FarmCore address
# - BoostNFT address
# - Gas used
# - Verification status
```

### Mainnet Deployment

```bash
# ⚠️ CAUTION: This deploys to MAINNET with real BNB

# 1. Set mainnet token addresses in .env
MAINNET_STAKE_TOKEN=0x...  # Your existing BEP-20 token
MAINNET_REWARD_TOKEN=0x...  # Your reward token

# 2. Verify wallet has sufficient BNB (5+ BNB recommended)
npx hardhat run scripts/check-balance.ts --network bscMainnet

# 3. Run deployment
npx hardhat run scripts/deploy-full.ts --network bscMainnet

# 4. Confirm deployment on BSCScan
```

### Manual Verification (if auto-verify fails)

```bash
# FarmCore
npx hardhat verify --network bscTestnet \
  FARM_CORE_ADDRESS \
  STAKE_TOKEN_ADDRESS \
  REWARD_TOKEN_ADDRESS

# BoostNFT
npx hardhat verify --network bscTestnet \
  BOOST_NFT_ADDRESS
```

### Post-Deployment

```bash
# Save deployment addresses
cat deployments/bscTestnet-latest.json

# Update .env files with contract addresses
# Update frontend .env.local
# Update backend .env
```

---

## Supabase Setup

### 1. Create Project

```bash
# Visit https://supabase.com/dashboard
# Click "New Project"
# Choose organization
# Set project name: "bsc-farming"
# Set database password (save securely!)
# Choose region (closest to users)
# Wait 2-3 minutes for provisioning
```

### 2. Run Migrations

**Option A: Via Supabase Dashboard**

```sql
-- Copy contents from supabase/migrations/001_initial_schema.sql
-- Paste into SQL Editor and run
```

**Option B: Via Supabase CLI**

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-id

# Push migrations
supabase db push

# Verify
supabase db diff
```

### 3. Enable Row Level Security (RLS)

```sql
-- Run in Supabase SQL Editor

-- Users table: Public read, service role write
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable read access for all users"
ON users FOR SELECT
USING (true);

CREATE POLICY "Enable write for service role only"
ON users FOR ALL
USING (auth.role() = 'service_role');

-- Repeat for: xp_log, nfts, badges tables
```

### 4. Create Storage Bucket

```bash
# In Supabase Dashboard → Storage
# Click "New Bucket"
# Name: "nft-metadata"
# Public: Yes
# File size limit: 5MB
# Allowed MIME types: image/*, application/json
```

### 5. Get API Keys

```bash
# Supabase Dashboard → Settings → API

# Copy these values:
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...  # Public, safe for frontend
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...      # Secret, backend only!
```

### 6. Seed Initial Data (Optional)

```bash
# Run seed script
supabase db seed

# Or manually via SQL Editor:
# Copy from supabase/seed.sql and execute
```

---

## Frontend Deployment (Vercel)

### 1. Install Vercel CLI

```bash
npm install -g vercel
vercel login
```

### 2. Link Project

```bash
cd frontend
vercel link

# Choose:
# - Link to existing project? No
# - Project name: bsc-farming-frontend
# - Directory: ./
```

### 3. Set Environment Variables

**Via Vercel Dashboard:**

```
Dashboard → Project → Settings → Environment Variables

Add all from .env.local:
- NEXT_PUBLIC_CHAIN_ID
- NEXT_PUBLIC_RPC_URL
- NEXT_PUBLIC_FARM_CORE_ADDRESS
- NEXT_PUBLIC_BOOST_NFT_ADDRESS
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- NEXT_PUBLIC_API_URL
- NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID
```

**Via CLI:**

```bash
vercel env add NEXT_PUBLIC_CHAIN_ID
# Enter: 97 (or 56 for mainnet)

vercel env add NEXT_PUBLIC_FARM_CORE_ADDRESS
# Enter: 0x... (from deployment)

# Repeat for all variables
```

### 4. Deploy

```bash
# Preview deployment (branch deploy)
vercel

# Production deployment
vercel --prod

# Output:
# ✅ Production: https://bsc-farming-frontend.vercel.app
```

### 5. Configure Custom Domain (Optional)

```bash
# Via Dashboard or CLI
vercel domains add yourdomain.com

# Add DNS records as instructed
# A record: 76.76.21.21
# CNAME: cname.vercel-dns.com
```

---

## Backend Deployment (Vercel)

### 1. Link Project

```bash
cd backend
vercel link

# Project name: bsc-farming-backend
```

### 2. Set Environment Variables

```bash
# Via Vercel Dashboard → Settings → Environment Variables

NEXT_PUBLIC_SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=...  # ⚠️ SECRET!
ADMIN_SECRET=...                # ⚠️ SECRET!
WEBHOOK_SECRET=...              # ⚠️ SECRET!
```

### 3. Deploy

```bash
vercel --prod

# Output:
# ✅ Production: https://bsc-farming-backend.vercel.app
```

### 4. Update Frontend API URL

```bash
# Update frontend env
NEXT_PUBLIC_API_URL=https://bsc-farming-backend.vercel.app/api

# Redeploy frontend
cd ../frontend
vercel --prod
```

### 5. Test API Endpoints

```bash
# Test leaderboard
curl https://bsc-farming-backend.vercel.app/api/leaderboard

# Should return JSON with users
```

---

## NFT Metadata (IPFS/Pinata)

### 1. Setup Pinata

```bash
# Sign up at https://pinata.cloud
# Free tier: 1GB storage

# Get API keys:
# Dashboard → API Keys → New Key
# Enable: pinFileToIPFS, pinJSONToIPFS
# Copy API Key and Secret
```

### 2. Configure Environment

```bash
cd scripts/nft-metadata

cp .env.example .env

# Edit .env:
PINATA_API_KEY=your-api-key
PINATA_SECRET_API_KEY=your-secret
SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=...
STORAGE_BUCKET=nft-metadata
```

### 3. Add NFT Images (Optional)

```bash
# Create images directory
mkdir -p images

# Add your NFT images:
# - images/common-boost.png
# - images/rare-boost.png
# - images/legendary-boost.png

# Recommended: 512x512 or 1024x1024 PNG
```

### 4. Upload and Pin

```bash
npm install

# Validate metadata
npm run validate

# Upload to Supabase + Pin to IPFS
npm run upload

# Output:
# ✅ Common: ipfs://QmXxx...
# ✅ Rare: ipfs://QmYyy...
# ✅ Legendary: ipfs://QmZzz...
```

### 5. Use Metadata URIs

```bash
# Copy IPFS URIs from output
# Use when minting NFTs in contract or backend

# Example:
await boostNFT.mint(
  userAddress,
  "Common",
  110,
  "ipfs://QmXxx..."  # From pinning script
);
```

---

## GitHub Actions Setup

### 1. Add Repository Secrets

```bash
# GitHub → Repository → Settings → Secrets and variables → Actions

# Click "New repository secret" for each:
```

**Required Secrets:**

```
# Vercel
VERCEL_TOKEN=<from https://vercel.com/account/tokens>
VERCEL_ORG_ID=<from .vercel/project.json>
VERCEL_PROJECT_ID_FRONTEND=<from frontend/.vercel/project.json>
VERCEL_PROJECT_ID_BACKEND=<from backend/.vercel/project.json>

# Supabase
SUPABASE_ACCESS_TOKEN=<from supabase.com/dashboard/account/tokens>
SUPABASE_DB_PASSWORD=<your db password>
SUPABASE_PROJECT_ID=<your project ref>

# Frontend Environment
NEXT_PUBLIC_CHAIN_ID=97
NEXT_PUBLIC_RPC_URL=https://...
NEXT_PUBLIC_FARM_CORE_ADDRESS=0x...
NEXT_PUBLIC_BOOST_NFT_ADDRESS=0x...
NEXT_PUBLIC_SUPABASE_URL=https://...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_API_URL=https://...
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=...

# Backend Environment (Secrets)
SUPABASE_SERVICE_ROLE_KEY=...
ADMIN_SECRET=...
WEBHOOK_SECRET=...
```

### 2. Get Vercel IDs

```bash
# Frontend
cd frontend
vercel link
cat .vercel/project.json

# Copy projectId and orgId

# Backend
cd ../backend
vercel link
cat .vercel/project.json
```

### 3. Enable GitHub Actions

```bash
# Workflows are in: .github/workflows/

# CI workflow (ci.yml): Runs on every PR
# Deploy workflow (deploy.yml): Runs on push to main

# Enable in: Repository → Settings → Actions → Allow all actions
```

### 4. Test Workflow

```bash
# Push to main
git add .
git commit -m "chore: test deployment"
git push origin main

# Check: Repository → Actions
# Should see "Deploy Pipeline" running
```

### 5. Manual Trigger

```bash
# GitHub → Repository → Actions → Deploy Pipeline → Run workflow
# Select branch: main
# Click "Run workflow"
```

---

## Rollback Procedures

### ⚠️ Smart Contract Rollback (Limitations)

**CRITICAL:** Smart contracts on BSC are immutable once deployed. You **CANNOT** change or rollback contract code.

**Options:**

#### Option 1: Deploy New Contract (Recommended)

```bash
# 1. Deploy new fixed contract
npx hardhat run scripts/deploy-full.ts --network bscTestnet

# 2. Update frontend/backend with new addresses
# 3. Migrate user data if needed
# 4. Announce contract migration to users
```

**Migration Steps:**

```solidity
// If you need to migrate staked balances:
// 1. Pause old contract (if pause function exists)
// 2. Take snapshot of all staked balances
// 3. Deploy new contract
// 4. Allow users to unstake from old contract
// 5. Users re-stake in new contract
// OR
// 6. Admin migrates balances (requires migration function)
```

#### Option 2: Emergency Pause (If Implemented)

```bash
# If contract has pause functionality:
npx hardhat run scripts/pause-contract.ts --network bscTestnet

# This stops new stakes but allows withdrawals
```

#### Option 3: Upgrade via Proxy (Not Implemented in MVP)

For future versions, consider:

- OpenZeppelin Upgradeable Contracts
- Transparent Proxy Pattern
- UUPS Proxy Pattern

**Current MVP Limitation:** Contracts are NOT upgradeable. Design carefully and test thoroughly before mainnet.

---

### Frontend Rollback

**Option 1: Vercel Instant Rollback**

```bash
# Via Dashboard:
# Vercel Dashboard → Project → Deployments
# Find previous working deployment
# Click "..." → "Promote to Production"

# Via CLI:
vercel rollback <deployment-url>
```

**Option 2: Git Revert**

```bash
# Revert commit
git revert HEAD
git push origin main

# GitHub Actions will auto-deploy reverted version
```

**Option 3: Redeploy Previous Version**

```bash
# Checkout previous commit
git checkout <previous-commit-hash>

# Deploy
cd frontend
vercel --prod

# Return to main
git checkout main
```

---

### Backend Rollback

**Same as Frontend:**

```bash
# Vercel Dashboard rollback or:
cd backend
vercel rollback <previous-deployment-url>
```

---

### Database Rollback

**Option 1: Restore from Backup**

```bash
# Supabase auto-backups (daily)
# Dashboard → Database → Backups
# Click "Restore" on backup point

# ⚠️ This restores ENTIRE database
```

**Option 2: Reverse Migration**

```bash
# Create down migration
supabase migration new rollback_feature_x

# Write SQL to undo changes:
# DROP TABLE new_table;
# ALTER TABLE old_table DROP COLUMN new_column;

# Apply
supabase db push
```

**Option 3: Point-in-Time Recovery (Paid Plans)**

```bash
# Supabase Dashboard → Database → Backups → Point-in-time
# Select timestamp
# Restore
```

---

### Rollback Checklist

Before rolling back:

- [ ] Identify issue and affected components
- [ ] Determine rollback scope (frontend/backend/database/contracts)
- [ ] Notify users if downtime expected
- [ ] Take backup before rollback
- [ ] Document issue and rollback reason
- [ ] Execute rollback
- [ ] Verify system functionality
- [ ] Monitor for additional issues
- [ ] Update status page / notify users
- [ ] Post-mortem: What happened? How to prevent?

---

## Troubleshooting

### Smart Contract Issues

**Issue: Deployment fails with "insufficient funds"**

```bash
# Check balance
npx hardhat run scripts/check-balance.ts --network bscTestnet

# Get more BNB from faucet or fund wallet
```

**Issue: Verification fails**

```bash
# Manually verify with flattened contract
npx hardhat flatten contracts/FarmCore.sol > FarmCoreFlat.sol

# Upload to BSCScan manually
```

**Issue: Transaction reverted**

```bash
# Check gas price
# Increase in hardhat.config.ts:
gasPrice: 10000000000, // 10 gwei

# Or manually:
await farmCore.stake(amount, { gasPrice: ethers.parseUnits("10", "gwei") });
```

---

### Vercel Deployment Issues

**Issue: Build fails**

```bash
# Check build logs in Vercel Dashboard
# Common causes:
# - Missing environment variables
# - TypeScript errors
# - Dependency issues

# Test locally:
npm run build

# Fix errors and redeploy
```

**Issue: Environment variables not updating**

```bash
# Vercel caches builds
# Force new deployment:
vercel --prod --force
```

**Issue: API routes returning 404**

```bash
# Check vercel.json configuration
# Ensure rewrites are correct
# Verify file structure matches routes
```

---

### Supabase Issues

**Issue: RLS blocking API calls**

```bash
# Check RLS policies
# Temporarily disable for testing:
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

# Re-enable after fixing policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
```

**Issue: Trigger not firing**

```bash
# Check trigger exists:
SELECT * FROM information_schema.triggers;

# Test trigger manually:
INSERT INTO xp_log (wallet_address, xp_amount, action)
VALUES ('0x123...', 100, 'STAKE');

# Check users table updated
```

**Issue: Connection limit exceeded**

```bash
# Increase connection pool size
# Or close idle connections
# Or upgrade Supabase plan
```

---

### GitHub Actions Issues

**Issue: Workflow failing**

```bash
# Check workflow logs:
# Repository → Actions → Failed workflow → Click job → View logs

# Common issues:
# - Missing secrets
# - Incorrect secret names
# - Permissions issues
```

**Issue: Deployment not triggering**

```bash
# Check workflow file:
# .github/workflows/deploy.yml

# Ensure triggers are correct:
on:
  push:
    branches: [main]

# Verify Actions enabled in repo settings
```

---

## Emergency Contacts

**If critical issue:**

1. **Pause affected services**
2. **Notify users via:**
   - Frontend banner
   - Twitter/Discord
   - Email (if available)
3. **Investigate and fix**
4. **Deploy fix or rollback**
5. **Post-mortem**

**Key Services:**

- Vercel Status: https://vercel-status.com
- Supabase Status: https://status.supabase.com
- BSC Status: https://bscscan.com

---

## Post-Deployment Checklist

After deployment:

- [ ] All services deployed successfully
- [ ] Contract addresses updated in all configs
- [ ] Frontend loads without errors
- [ ] Backend API endpoints respond
- [ ] Database migrations applied
- [ ] Test stake/withdraw/claim flows
- [ ] Test NFT minting
- [ ] Verify events trigger webhooks
- [ ] Check XP updates in database
- [ ] Monitor error logs (Vercel Dashboard)
- [ ] Check transaction on BSCScan
- [ ] Update documentation with addresses
- [ ] Announce launch to users

---

**Deployment complete! Monitor closely for first 24-48 hours.** 🚀

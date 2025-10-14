# ⚡ Quick Deploy Guide

**TL;DR for experienced developers. Full guide in [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)**

---

## 🚀 Testnet (Quick Start)

```bash
# 1. Setup
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..

# 2. Configure
cp .env.example .env
# Edit .env with your keys

# 3. Deploy contracts
npx hardhat run scripts/deploy-full.ts --network bscTestnet

# 4. Save addresses
cat deployments/bscTestnet-latest.json

# 5. Deploy frontend
cd frontend
cp .env.local.example .env.local
# Add contract addresses
vercel --prod

# 6. Deploy backend
cd ../backend
vercel --prod

# Done! ✅
```

---

## 📦 What You Need

### Accounts

- BSC wallet with 0.5 BNB (testnet faucet: https://testnet.bnbchain.org/faucet-smart)
- Vercel account (https://vercel.com)
- Supabase project (https://supabase.com)
- BSCScan API key (https://bscscan.com/apis)
- WalletConnect ID (https://cloud.walletconnect.com)
- Pinata account (https://pinata.cloud)

### Keys to Set

```bash
# Root .env
PRIVATE_KEY=
BSCSCAN_API_KEY=

# Backend .env
SUPABASE_SERVICE_ROLE_KEY=
ADMIN_SECRET=$(openssl rand -hex 32)
WEBHOOK_SECRET=$(openssl rand -hex 32)

# Frontend .env.local
NEXT_PUBLIC_FARM_CORE_ADDRESS=
NEXT_PUBLIC_BOOST_NFT_ADDRESS=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=
```

---

## 📋 Step-by-Step

### 1. Smart Contracts (5 min)

```bash
# Testnet
npx hardhat run scripts/deploy-full.ts --network bscTestnet

# Mainnet (⚠️ CAREFUL!)
npx hardhat run scripts/deploy-full.ts --network bscMainnet
```

**Output:**

- FarmCore: `0x...`
- BoostNFT: `0x...`
- Stake/Reward Tokens (testnet only)

### 2. Supabase (10 min)

```bash
# Create project at supabase.com
# Copy migrations from supabase/migrations/001_initial_schema.sql
# Run in SQL Editor

# Or use CLI:
supabase link --project-ref YOUR_PROJECT_ID
supabase db push
```

**Get API keys:**

- Dashboard → Settings → API
- Copy URL, anon key, service role key

### 3. Frontend (5 min)

```bash
cd frontend

# Set env vars in Vercel
vercel env add NEXT_PUBLIC_FARM_CORE_ADDRESS
vercel env add NEXT_PUBLIC_BOOST_NFT_ADDRESS
# ... (see list above)

# Deploy
vercel --prod
```

### 4. Backend (5 min)

```bash
cd backend

# Set env vars (⚠️ SECRETS!)
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add ADMIN_SECRET
vercel env add WEBHOOK_SECRET

# Deploy
vercel --prod
```

### 5. NFT Metadata (5 min)

```bash
cd scripts/nft-metadata
npm install
cp .env.example .env
# Add Pinata keys

npm run upload
# Copy IPFS URIs
```

---

## 🤖 GitHub Actions (10 min)

```bash
# Add secrets to GitHub:
# Repo → Settings → Secrets and variables → Actions

# Required:
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID_FRONTEND
VERCEL_PROJECT_ID_BACKEND
SUPABASE_ACCESS_TOKEN
SUPABASE_DB_PASSWORD
SUPABASE_PROJECT_ID
# + All environment variables

# Push to main to trigger deployment
git push origin main
```

---

## ✅ Verify Deployment

```bash
# 1. Check contracts on BSCScan
https://testnet.bscscan.com/address/FARM_CORE_ADDRESS

# 2. Test frontend
https://your-app.vercel.app

# 3. Test API
curl https://your-backend.vercel.app/api/leaderboard

# 4. Test stake flow
# - Connect wallet
# - Approve tokens
# - Stake
# - Check XP updates in database
```

---

## 🔄 Rollback

### Frontend/Backend

```bash
# Vercel Dashboard → Deployments → Previous → Promote to Production
```

### Smart Contracts

```bash
# ⚠️ Contracts are IMMUTABLE
# Must deploy new version and migrate users
```

### Database

```bash
# Supabase Dashboard → Database → Backups → Restore
```

---

## 🆘 Troubleshooting

### Deployment fails

```bash
# Check logs
vercel logs <deployment-url>

# Common issues:
# - Missing env vars
# - Wrong contract addresses
# - API keys invalid
```

### Contracts not verifying

```bash
# Manual verify
npx hardhat verify --network bscTestnet \
  FARM_CORE_ADDRESS \
  STAKE_TOKEN_ADDRESS \
  REWARD_TOKEN_ADDRESS
```

### Frontend not connecting

```bash
# Check:
# 1. Contract addresses correct
# 2. Chain ID matches (97=testnet, 56=mainnet)
# 3. RPC URL accessible
# 4. Wallet connected to correct network
```

---

## 📊 Deployment Times

| Task            | Duration   |
| --------------- | ---------- |
| Smart Contracts | 5 min      |
| Supabase Setup  | 10 min     |
| Frontend Deploy | 5 min      |
| Backend Deploy  | 5 min      |
| NFT Metadata    | 5 min      |
| GitHub Actions  | 10 min     |
| Testing         | 10 min     |
| **Total**       | **50 min** |

---

## 🔗 Quick Links

- Full Guide: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- Rollback Guide: [DEPLOYMENT_GUIDE.md#rollback-procedures](./DEPLOYMENT_GUIDE.md#rollback-procedures)
- Security: [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md)
- Testing: [TESTING_GUIDE.md](./TESTING_GUIDE.md)

---

**First time? Use the full guide. Experienced? This quick reference is for you.** ⚡

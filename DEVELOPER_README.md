# 🌾 BSC Gamified Farming - Developer Guide

**Complete development guide for the entire BSC farming dApp stack.**

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Repository Structure](#repository-structure)
3. [Environment Variables](#environment-variables)
4. [Local Development](#local-development)
5. [Testing](#testing)
6. [Deployment](#deployment)
7. [API Documentation](#api-documentation)
8. [Troubleshooting](#troubleshooting)

---

## Project Overview

### Architecture

```
┌────────────────────────────────────────────────────────────┐
│                  BSC Gamified Farming dApp                  │
├────────────────────────────────────────────────────────────┤
│  Smart Contracts (BSC)                                      │
│  ├─ FarmCore: Staking + XP events                           │
│  └─ BoostNFT: ERC-721 with multipliers                      │
├────────────────────────────────────────────────────────────┤
│  Backend (Next.js API Routes)                               │
│  ├─ Webhook handler for blockchain events                   │
│  ├─ REST API for leaderboard, profiles, NFTs                │
│  └─ Admin endpoints for badge management                    │
├────────────────────────────────────────────────────────────┤
│  Frontend (Next.js + Wagmi)                                 │
│  ├─ Wallet connection (RainbowKit)                          │
│  ├─ Dashboard (stake/withdraw/claim UI)                     │
│  ├─ Leaderboard display                                     │
│  └─ NFT minting interface                                   │
├────────────────────────────────────────────────────────────┤
│  Database (Supabase PostgreSQL)                             │
│  ├─ users: XP, levels, ranks                                │
│  ├─ xp_log: Activity history                                │
│  ├─ nfts: Owned NFT records                                 │
│  └─ badges: Earned achievements                             │
└────────────────────────────────────────────────────────────┘
```

### Tech Stack

| Component              | Technology                       | Version         |
| ---------------------- | -------------------------------- | --------------- |
| **Smart Contracts**    | Solidity                         | 0.8.30          |
| **Contract Framework** | Hardhat                          | 2.19.5          |
| **Backend**            | Next.js 14                       | 14.1.0          |
| **Frontend**           | Next.js 14 + React               | 14.1.0 / 18.2.0 |
| **Wallet**             | Wagmi + RainbowKit               | 2.5.7 / 2.0.2   |
| **Database**           | Supabase (PostgreSQL)            | -               |
| **Storage**            | Supabase Storage + IPFS (Pinata) | -               |
| **Deployment**         | Vercel                           | -               |

---

## Repository Structure

```
bsc-game/
├── contracts/                    # Smart contracts
│   ├── FarmCore.sol             # Staking contract
│   ├── BoostNFT.sol             # NFT contract
│   └── MockERC20.sol            # Test token
│
├── scripts/                      # Deployment & utility scripts
│   ├── deploy-full.ts           # Full deployment script
│   ├── verify-deployment.ts     # Post-deploy verification
│   ├── security-check.sh        # Security checks
│   └── nft-metadata/            # NFT metadata pipeline
│       ├── push-nft-metadata.js # Upload to IPFS
│       ├── metadata-schema.js   # Validation
│       └── metadata/            # JSON files
│
├── test/                         # Contract tests
│   ├── FarmCore.test.ts         # Basic tests
│   ├── FarmCore.advanced.test.ts # Advanced tests
│   ├── BoostNFT.test.ts         # NFT tests
│   └── integration/             # Integration tests
│       └── webhook-flow.test.ts
│
├── backend/                      # Next.js API backend
│   ├── app/api/                 # API routes
│   │   ├── leaderboard/route.ts
│   │   ├── user/route.ts
│   │   ├── nfts/route.ts
│   │   ├── badges/regen/route.ts
│   │   └── webhooks/events/route.ts
│   ├── lib/                     # Backend utilities
│   │   ├── supabase.ts
│   │   ├── webhook-security.ts
│   │   ├── rate-limit.ts
│   │   └── cache-utils.ts
│   └── __tests__/               # Backend tests
│
├── frontend/                     # Next.js frontend
│   ├── app/                     # App router pages
│   │   ├── page.tsx             # Landing
│   │   ├── dashboard/page.tsx   # Dashboard
│   │   ├── leaderboard/page.tsx # Leaderboard
│   │   └── nfts/page.tsx        # NFT minting
│   ├── components/              # UI components
│   │   ├── Navigation.tsx
│   │   ├── XPProgress.tsx
│   │   ├── NFTCard.tsx
│   │   └── LeaderboardRow.tsx
│   ├── hooks/                   # Custom hooks
│   │   ├── useStake.ts
│   │   └── useUserProfile.ts
│   └── lib/                     # Frontend utilities
│       ├── wagmi-config.ts
│       ├── supabase.ts
│       └── contracts.ts
│
├── supabase/                     # Database schema
│   ├── migrations/              # SQL migrations
│   │   └── 001_initial_schema.sql
│   └── seed.sql                 # Seed data
│
├── deployments/                  # Deployment records
│   └── bscTestnet-latest.json   # Latest deployment
│
├── .github/workflows/            # CI/CD
│   ├── ci.yml                   # Test & lint
│   └── deploy.yml               # Deployment pipeline
│
└── docs/                         # Documentation
    ├── DEPLOYMENT_GUIDE.md
    ├── TESTING_GUIDE.md
    ├── SECURITY_CHECKLIST.md
    ├── USER_GUIDE.md
    └── SECURITY_FAQ.md
```

---

## Environment Variables

### Root `.env` (Smart Contracts)

```bash
# BSC Network
BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545/
BSC_MAINNET_RPC_URL=https://bsc-dataseed.binance.org/

# Deployer Wallet
PRIVATE_KEY=your-private-key-here

# Contract Verification
BSCSCAN_API_KEY=your-bscscan-api-key

# Mainnet Tokens (if deploying to mainnet)
MAINNET_STAKE_TOKEN=0x...
MAINNET_REWARD_TOKEN=0x...

# Optional
COINMARKETCAP_API_KEY=for-gas-reporting
REPORT_GAS=false
```

### `backend/.env` (API Backend)

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key  # SECRET!

# API Security
ADMIN_SECRET=$(openssl rand -hex 32)  # SECRET!
WEBHOOK_SECRET=$(openssl rand -hex 32)  # SECRET!

# Rate Limiting (optional)
RATE_LIMIT_MAX_REQUESTS=60
RATE_LIMIT_WINDOW_MS=60000
```

### `frontend/.env.local` (Frontend)

```bash
# Blockchain
NEXT_PUBLIC_CHAIN_ID=97  # 97=testnet, 56=mainnet
NEXT_PUBLIC_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545/
NEXT_PUBLIC_FARM_CORE_ADDRESS=0x...  # From deployment
NEXT_PUBLIC_BOOST_NFT_ADDRESS=0x...  # From deployment

# Supabase (Read-only)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key  # PUBLIC, safe for frontend

# Backend API
NEXT_PUBLIC_API_URL=http://localhost:3000/api  # or production URL

# WalletConnect
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id
```

### `scripts/nft-metadata/.env` (NFT Pipeline)

```bash
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
STORAGE_BUCKET=nft-metadata

# Pinata IPFS
PINATA_API_KEY=your-api-key
PINATA_SECRET_API_KEY=your-secret-key
IPFS_GATEWAY=gateway.pinata.cloud
```

---

## Local Development

### Initial Setup

```bash
# 1. Clone repository
git clone <your-repo-url>
cd bsc-game

# 2. Install root dependencies
npm install

# 3. Install backend dependencies
cd backend
npm install

# 4. Install frontend dependencies
cd ../frontend
npm install

# 5. Return to root
cd ..
```

### Configure Environment

```bash
# Root
cp .env.example .env
# Edit .env

# Backend
cd backend
cp .env.example .env
# Edit backend/.env

# Frontend
cd ../frontend
cp .env.local.example .env.local
# Edit frontend/.env.local
```

### Compile Contracts

```bash
# From root
npm run compile

# This generates TypeScript types in typechain-types/
```

### Start Local Blockchain

```bash
# Terminal 1: Start Hardhat node
npx hardhat node

# Terminal 2: Deploy contracts to local network
npx hardhat run scripts/deploy-full.ts --network localhost

# Save contract addresses to .env files
```

### Start Backend

```bash
cd backend
npm run dev

# Runs on http://localhost:3000
```

### Start Frontend

```bash
cd frontend
npm run dev

# Runs on http://localhost:3001 (or 3000 if backend not running)
```

### Full Local Stack

```bash
# Terminal 1: Hardhat node
npx hardhat node

# Terminal 2: Backend
cd backend && npm run dev

# Terminal 3: Frontend
cd frontend && npm run dev

# Terminal 4: Deploy contracts
npx hardhat run scripts/deploy-full.ts --network localhost
```

---

## Testing

### Smart Contract Tests

```bash
# Run all contract tests
npm test

# Run specific test file
npx hardhat test test/FarmCore.test.ts

# Run with gas reporting
REPORT_GAS=true npm test

# Run with coverage
npm run test:coverage

# Run advanced tests
npm run test:advanced

# Run integration tests (requires backend running)
npm run test:integration
```

### Backend Tests

```bash
cd backend

# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run in watch mode
npm run test:watch
```

### Frontend Type Check

```bash
cd frontend

# Type check (no build)
npx tsc --noEmit

# Build (includes type check)
npm run build
```

### Linting

```bash
# From root

# Lint Solidity
npm run lint:sol

# Lint TypeScript
npm run lint:ts

# Lint all
npm run lint

# Auto-fix
npm run lint:fix
```

### Formatting

```bash
# Format all files
npm run format

# Check formatting
npm run format:check
```

### Security Check

```bash
# Run comprehensive security checks
npm run security

# Or manually
./scripts/security-check.sh
```

---

## Deployment

### Quick Deployment

See [QUICK_DEPLOY.md](./QUICK_DEPLOY.md) for rapid deployment guide.

### Full Deployment

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for complete step-by-step guide.

### Deploy Smart Contracts

```bash
# Testnet
npx hardhat run scripts/deploy-full.ts --network bscTestnet

# Verify deployment
npx hardhat run scripts/verify-deployment.ts --network bscTestnet

# Mainnet (⚠️ CAUTION!)
npx hardhat run scripts/deploy-full.ts --network bscMainnet
```

### Deploy Backend (Vercel)

```bash
cd backend

# Link project
vercel link

# Set environment variables
vercel env add SUPABASE_SERVICE_ROLE_KEY
# ... (see Environment Variables section)

# Deploy
vercel --prod
```

### Deploy Frontend (Vercel)

```bash
cd frontend

# Link project
vercel link

# Set environment variables
vercel env add NEXT_PUBLIC_FARM_CORE_ADDRESS
# ... (see Environment Variables section)

# Deploy
vercel --prod
```

### Setup Supabase

```bash
# Install CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref your-project-id

# Run migrations
supabase db push

# Verify
supabase db diff
```

### Upload NFT Metadata

```bash
cd scripts/nft-metadata

# Install dependencies
npm install

# Configure .env
cp .env.example .env
# Add Pinata API keys

# Validate metadata
npm run validate

# Upload to IPFS
npm run upload
```

---

## API Documentation

### Backend Endpoints

See [backend/API_DOCUMENTATION.md](./backend/API_DOCUMENTATION.md) for complete API reference.

**Quick Reference:**

```bash
# Leaderboard
GET /api/leaderboard?limit=20&page=1

# User profile
GET /api/user?wallet=0x...

# User's NFTs
GET /api/nfts?owner=0x...

# Update username
POST /api/user
Body: { wallet_address, username }

# Webhook (internal)
POST /api/webhooks/events
Headers: X-Webhook-Signature
Body: { user, xpAmount, action, txHash }
```

### Contract ABIs

ABIs are in `lib/contracts.ts` (frontend) and generated in `typechain-types/` (backend).

**Key Functions:**

```typescript
// FarmCore
await farmCore.stake(amount);
await farmCore.withdraw(amount);
await farmCore.claimReward();
const earned = await farmCore.earned(address);

// BoostNFT
await boostNFT.mint(to, rarity, multiplier, uri);
const tokens = await boostNFT.tokensOfOwner(address);
```

---

## Troubleshooting

### Common Issues

**Issue: `npm install` fails**

```bash
# Clear cache
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

**Issue: Contracts won't compile**

```bash
# Clean and rebuild
npx hardhat clean
rm -rf cache artifacts typechain-types
npm run compile
```

**Issue: Tests fail after contract changes**

```bash
# Recompile contracts (regenerates types)
npm run compile
npm test
```

**Issue: Frontend can't find contract ABIs**

```bash
# Compile contracts from root
npm run compile

# ABIs are in artifacts/contracts/
# Types are in typechain-types/
```

**Issue: Vercel deployment fails**

```bash
# Check build locally
cd frontend  # or backend
npm run build

# Check environment variables
vercel env ls

# View deployment logs
vercel logs <deployment-url>
```

**Issue: Supabase migrations fail**

```bash
# Check connection
supabase status

# Reset local database
supabase db reset

# Push migrations again
supabase db push
```

**Issue: Webhook not receiving events**

```bash
# Check webhook signature secret matches
# Verify backend is deployed
# Check transaction on BSCScan
# Verify contract emits XPEvent
```

### Debug Commands

```bash
# Check contract deployment
npx hardhat run scripts/verify-deployment.ts --network bscTestnet

# Test API endpoints
curl http://localhost:3000/api/leaderboard

# Check Supabase connection
supabase db ping

# View Vercel logs
vercel logs --follow

# Check contract on BSCScan
open https://testnet.bscscan.com/address/FARM_CORE_ADDRESS
```

---

## Additional Resources

- **[USER_GUIDE.md](./USER_GUIDE.md)** - End-user documentation
- **[SECURITY_FAQ.md](./SECURITY_FAQ.md)** - Security and trust FAQ
- **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** - Full deployment guide
- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)** - Comprehensive testing guide
- **[SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md)** - Pre-deployment security checks

---

## Getting Help

1. **Check Documentation** - Most answers are in the docs above
2. **Review Tests** - Examples of all functionality in `test/`
3. **Check Issues** - Search existing GitHub issues
4. **Contract Comments** - NatSpec documentation in `.sol` files
5. **External Resources**:
   - Hardhat: https://hardhat.org/docs
   - OpenZeppelin: https://docs.openzeppelin.com/
   - Wagmi: https://wagmi.sh
   - Next.js: https://nextjs.org/docs
   - Supabase: https://supabase.com/docs

---

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

**Code Standards:**

- Follow existing code style
- Write tests for new features
- Update documentation
- Run `npm run lint` before committing
- Keep changes focused and atomic

---

## License

MIT - See LICENSE file

---

**Keep it simple. Focus on functionality. Avoid over-engineering.** 🌾

# 🚀 Deployment Checklist

Use this checklist to ensure successful deployment to BSC testnet/mainnet.

---

## 📋 Pre-Deployment

### 1. Environment Setup

- [ ] Node.js 20.11.0+ installed
- [ ] npm dependencies installed (`npm install`)
- [ ] `.env` file created from `.env.example`
- [ ] All environment variables populated

### 2. Wallet Preparation

- [ ] **Testnet**: Deployer wallet funded with tBNB from [BSC Faucet](https://testnet.binance.org/faucet-smart)
- [ ] **Mainnet**: Deployer wallet funded with BNB (minimum 0.1 BNB recommended)
- [ ] Private key added to `.env` (never commit this file!)
- [ ] Admin/multisig address determined

### 3. Token Configuration

- [ ] **Option A**: Using existing tokens
  - [ ] Stake token address verified on BSCScan
  - [ ] Reward token address verified on BSCScan
  - [ ] Addresses added to `.env`
- [ ] **Option B**: Deploying new test tokens
  - [ ] Leave `STAKE_TOKEN_ADDRESS` empty in `.env`
  - [ ] Script will auto-deploy MockERC20

### 4. Code Quality

- [ ] All contracts compiled successfully (`npm run compile`)
- [ ] All tests passing (`npm test`)
- [ ] Gas report reviewed (`REPORT_GAS=true npm test`)
- [ ] No compiler warnings

---

## 🛠️ Deployment Steps

### Testnet Deployment

```bash
# 1. Verify RPC connection
curl https://data-seed-prebsc-1-s1.binance.org:8545/ \
  -X POST \
  -H "Content-Type: application/json" \
  --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'

# 2. Check deployer balance
npx hardhat run scripts/check-balance.ts --network bscTestnet

# 3. Deploy contracts
npm run deploy:testnet

# 4. Save output addresses
# Copy addresses from console to .env and your backend config
```

### Post-Deployment

- [ ] FarmCore address saved
- [ ] BoostNFT address saved
- [ ] Stake token address saved
- [ ] Reward token address saved
- [ ] Deployment transaction confirmed on [BSCScan Testnet](https://testnet.bscscan.com/)

---

## ✅ Verification Steps

### 1. Contract Verification on BSCScan

```bash
# Verify FarmCore
npx hardhat verify --network bscTestnet \
  <FARM_CORE_ADDRESS> \
  "<STAKE_TOKEN_ADDRESS>" \
  "<REWARD_TOKEN_ADDRESS>" \
  "<DEPLOYER_ADDRESS>"

# Verify BoostNFT
npx hardhat verify --network bscTestnet \
  <BOOST_NFT_ADDRESS> \
  "<ADMIN_ADDRESS>" \
  "<MINTER_ADDRESS>"
```

- [ ] FarmCore verified on BSCScan
- [ ] BoostNFT verified on BSCScan
- [ ] Contract source code visible and matches

### 2. Functional Testing

**FarmCore Tests:**

- [ ] Approve stake token spend
- [ ] Stake tokens successfully
- [ ] `XPEvent` emitted correctly
- [ ] Wait 1 minute, check pending rewards
- [ ] Claim rewards successfully
- [ ] Withdraw staked tokens

**BoostNFT Tests:**

- [ ] Mint NFT with minter role
- [ ] Verify NFT metadata URI
- [ ] Check boost info (multiplier, rarity)
- [ ] `XPEvent` emitted on mint
- [ ] View NFTs owned by user

### 3. Backend Integration

- [ ] Webhook configured to listen for `XPEvent`
- [ ] Test event received in backend logs
- [ ] Supabase `xp_log` table populated
- [ ] User XP aggregated correctly
- [ ] Leaderboard updated

---

## 🔒 Security Checks

### Pre-Launch

- [ ] Contract ownership verified (correct admin address)
- [ ] Minter role granted to backend wallet only
- [ ] No test private keys in production `.env`
- [ ] `.env` file added to `.gitignore`
- [ ] Reward pool funded (if using separate reward token)
- [ ] APY rate reviewed and confirmed
- [ ] Min stake amount set appropriately
- [ ] Withdrawal cooldown configured (if needed)

### Post-Launch Monitoring

- [ ] Monitor first 10 user transactions
- [ ] Check gas costs are reasonable (<0.01 BNB per tx)
- [ ] Verify XP events match expected formulas
- [ ] Test emergency recovery function (on testnet)

---

## 📊 Recommended Initial Settings

### FarmCore

```
APY: 12% (1200 basis points) - configurable
Min Stake: 1 token (1e18)
Withdraw Cooldown: 0 seconds (no cooldown in MVP)
Reward Pool: 100,000 tokens minimum
```

### BoostNFT

```
Rarity Limits:
- Common: 1.1x (110 basis points)
- Rare: 1.3x (130 basis points)
- Epic: 1.5x (150 basis points)
- Legendary: 2.0x (200 basis points)
```

---

## 🎯 Mainnet Deployment (Use Extreme Caution)

**⚠️ Complete all testnet testing first!**

### Additional Pre-Mainnet Checks

- [ ] All testnet scenarios tested successfully
- [ ] User acceptance testing completed
- [ ] Security audit completed (recommended)
- [ ] Multisig wallet configured as owner
- [ ] Emergency pause mechanism tested
- [ ] Insurance/bug bounty program considered

### Mainnet Steps

```bash
# 1. Triple-check .env uses mainnet RPC
grep BSC_MAINNET_RPC_URL .env

# 2. Verify deployer wallet balance (>0.1 BNB)
npx hardhat run scripts/check-balance.ts --network bscMainnet

# 3. Deploy
npx hardhat run scripts/deploy.ts --network bscMainnet

# 4. Transfer ownership to multisig IMMEDIATELY
npx hardhat run scripts/transfer-ownership.ts --network bscMainnet
```

### Post-Mainnet

- [ ] Contracts verified on BSCScan
- [ ] Ownership transferred to multisig
- [ ] Announce contract addresses publicly
- [ ] Monitor first 24 hours closely
- [ ] Prepare incident response plan

---

## 🆘 Rollback Plan

If critical issues discovered:

1. **FarmCore Issues**
   - [ ] Pause new stakes (if pause function exists)
   - [ ] Allow users to withdraw via `exit()`
   - [ ] Deploy patched version
   - [ ] Migrate to new contract

2. **BoostNFT Issues**
   - [ ] Revoke minter role from compromised wallet
   - [ ] Deploy new NFT contract
   - [ ] Snapshot existing holders
   - [ ] Airdrop equivalent NFTs

3. **Communication**
   - [ ] Notify users via Twitter/Discord
   - [ ] Update frontend with incident banner
   - [ ] Document issue in post-mortem

---

## 📝 Deployment Record Template

```
Deployment Date: _____________________
Network: BSC Testnet / Mainnet
Deployer: _____________________________
Admin: ________________________________

Contract Addresses:
- FarmCore: ___________________________
- BoostNFT: ___________________________
- Stake Token: ________________________
- Reward Token: _______________________

Transaction Hashes:
- FarmCore Deploy: ____________________
- BoostNFT Deploy: ____________________
- Ownership Transfer: _________________

Initial Configuration:
- APY: _________ %
- Min Stake: _________ tokens
- Cooldown: _________ seconds
- Reward Pool: _________ tokens

Notes:
_______________________________________
_______________________________________
_______________________________________
```

---

## ✅ Final Checklist

Before announcing launch:

- [ ] All contracts deployed and verified
- [ ] All tests passed on deployed contracts
- [ ] Backend successfully indexing events
- [ ] Frontend connected to correct addresses
- [ ] Test user flow end-to-end
- [ ] Documentation updated with addresses
- [ ] Team briefed on monitoring procedures
- [ ] Support channels prepared

**You're ready to launch! 🚀**

---

**Remember: DO NOT over-engineer. Keep it simple, secure, and focused on core staking mechanics.**

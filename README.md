# 🏰 FarmQuest RPG - Medieval DeFi Adventure

**"Farm. Level Up. Conquer the Yieldverse."**

## 🎮 Complete BSC Gamified Farming dApp with Medieval RPG Theme

**Status: PRODUCTION READY** ✅ - Full-stack DeFi RPG with immersive medieval theming, Hero Farmers NFTs, and zone-based progression system.

---

## 🏗️ Architecture Overview

### **🎮 FarmQuest RPG Features**
- **🏰 Hero's Tavern**: Medieval dashboard with staking interface
- **⚔️ Hero Farmers**: NFT heroes with rarity tiers and multipliers  
- **🏆 Hall of Fame**: Leaderboard with legendary farmer rankings
- **🎯 Zone Progression**: Green Pastures → Mystic Forest → Dragon's Valley
- **📊 XP System**: Level up through staking, claiming, and hero recruitment

### **🛠️ Technical Stack**
- **Smart Contracts**: Solidity 0.8.30 with OpenZeppelin security
- **Frontend**: Next.js 14 + Wagmi + RainbowKit with medieval theming
- **Backend**: Next.js API routes with Supabase PostgreSQL
- **Deployment**: Vercel hosting with BSC integration

### **🛡️ Security Features**
- ✅ Minimal on-chain logic (no heavy game mechanics)
- ✅ XPEvent emissions for off-chain indexing
- ✅ OpenZeppelin audited base contracts
- ✅ ReentrancyGuard on all state-changing functions
- ✅ Role-based access control (MINTER_ROLE for NFTs)
- ✅ Comprehensive unit tests (>80% coverage)
- ✅ Gas-optimized with Solidity 0.8.30

---

## 🛠️ Tech Stack

| Component    | Version | Purpose                    |
| ------------ | ------- | -------------------------- |
| Solidity     | 0.8.30  | Smart contract language    |
| Hardhat      | 2.19.5  | Development framework      |
| OpenZeppelin | 5.0.1   | Audited contract libraries |
| Ethers.js    | 6.10.0  | Ethereum library           |
| TypeScript   | 5.3.3   | Type-safe scripting        |
| Chai         | 4.3.10  | Test assertions            |

---

## 📦 Installation

### Prerequisites

- Node.js v20.11.0 or higher
- npm v10.4.0 or higher
- Git

### Setup

```bash
# Clone repository
cd bsc-game

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your values (see Configuration section)
```

---

## ⚙️ Configuration

Edit `.env` file with your settings:

```bash
# BSC Network RPC URLs
BSC_TESTNET_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545/
BSC_MAINNET_RPC_URL=https://bsc-dataseed.binance.org/

# Deployer private key (get tBNB from https://testnet.binance.org/faucet-smart)
PRIVATE_KEY=0x... # NEVER COMMIT THIS

# Admin wallet (receives DEFAULT_ADMIN_ROLE)
ADMIN_ADDRESS=0x...

# Token addresses (leave empty to deploy mock tokens)
STAKE_TOKEN_ADDRESS=
REWARD_TOKEN_ADDRESS=

# BSCScan API key (for contract verification)
BSCSCAN_API_KEY=

# Gas reporting (optional)
REPORT_GAS=false
```

---

## 🔨 Compile Contracts

```bash
npm run compile
```

This will:

- Compile all Solidity contracts
- Generate TypeScript types in `typechain-types/`
- Create artifacts in `artifacts/`

---

## 🧪 Run Tests

### Run all tests

```bash
npm test
```

### Run with gas reporting

```bash
REPORT_GAS=true npm test
```

### Run with coverage

```bash
npm run test:coverage
```

### Expected output

```
FarmCore
  Deployment
    ✓ Should set the correct stake and reward tokens
    ✓ Should set the correct owner
    ✓ Should initialize with default APY
    ... (25+ tests)

BoostNFT
  Deployment
    ✓ Should set correct name and symbol
    ✓ Should grant admin role to owner
    ... (20+ tests)

  45 passing (3s)
```

---

## 🚀 Deployment

### Local Network (Hardhat Node)

**Terminal 1: Start local node**

```bash
npm run node
```

**Terminal 2: Deploy contracts**

```bash
npm run deploy:local
```

### BSC Testnet

1. **Get testnet BNB** from [BSC Faucet](https://testnet.binance.org/faucet-smart)

2. **Deploy**

```bash
npm run deploy:testnet
```

3. **Save output addresses** to your `.env`:

```bash
NEXT_PUBLIC_FARM_CORE_ADDRESS=0x...
NEXT_PUBLIC_BOOST_NFT_ADDRESS=0x...
```

### BSC Mainnet (⚠️ Use with caution)

```bash
npx hardhat run scripts/deploy.ts --network bscMainnet
```

---

## 📝 Contract Interactions

### FarmCore Functions

```solidity
// User functions
stake(uint256 amount)           // Stake tokens, emits XPEvent
withdraw(uint256 amount)        // Withdraw staked tokens
claimReward()                   // Claim pending rewards
exit()                          // Withdraw all + claim

// View functions
earned(address account) → uint256
getUserInfo(address) → (stakedBalance, pendingRewards, lastStakeTime)
rewardPerToken() → uint256

// Admin functions (onlyOwner)
setAPY(uint256 newAPYBasisPoints)
setMinStakeAmount(uint256 newMinStake)
setWithdrawCooldown(uint256 newCooldown)
recoverERC20(address token, uint256 amount)
```

### BoostNFT Functions

```solidity
// Minter functions (MINTER_ROLE)
mint(address to, string rarity, uint256 multiplier, string uri) → uint256

// User functions
burn(uint256 tokenId)

// View functions
getBoostInfo(uint256 tokenId) → (multiplier, rarity, mintedAt)
tokensOfOwner(address owner) → uint256[]
totalSupply() → uint256

// Admin functions (DEFAULT_ADMIN_ROLE)
setRarityLimit(string rarity, uint256 maxMultiplier)
grantMinterRole(address account)
revokeMinterRole(address account)
```

---

## 🔍 Contract Verification

After deployment on testnet/mainnet, verify contracts on BSCScan:

```bash
# FarmCore
npx hardhat verify --network bscTestnet \
  FARM_CORE_ADDRESS \
  "STAKE_TOKEN_ADDRESS" \
  "REWARD_TOKEN_ADDRESS" \
  "OWNER_ADDRESS"

# BoostNFT
npx hardhat verify --network bscTestnet \
  BOOST_NFT_ADDRESS \
  "ADMIN_ADDRESS" \
  "MINTER_ADDRESS"
```

---

## 📊 Events Emitted

### FarmCore Events

```solidity
XPEvent(address indexed user, uint256 xpAmount, string action)
Staked(address indexed user, uint256 amount)
Withdrawn(address indexed user, uint256 amount)
RewardClaimed(address indexed user, uint256 reward)
APYUpdated(uint256 oldAPY, uint256 newAPY)
TokensRecovered(address indexed token, uint256 amount)
```

### BoostNFT Events

```solidity
BoostNFTMinted(uint256 indexed tokenId, address indexed to, string rarity, uint256 multiplier)
XPEvent(address indexed user, uint256 xpAmount, string action)
RarityLimitUpdated(string rarity, uint256 maxMultiplier)
```

---

## 🛡️ Security Features

| Feature                | Implementation                     | Purpose                                 |
| ---------------------- | ---------------------------------- | --------------------------------------- |
| **ReentrancyGuard**    | All stake/withdraw/claim functions | Prevent reentrancy attacks              |
| **Ownable**            | Admin functions restricted         | Centralized control for emergencies     |
| **AccessControl**      | NFT minting role-based             | Separate admin and minter permissions   |
| **SafeERC20**          | Token transfers                    | Prevent issues with non-standard tokens |
| **Input Validation**   | All user inputs checked            | Prevent invalid states                  |
| **Emergency Recovery** | `recoverERC20()` function          | Recover mistakenly sent tokens          |

---

## 📈 XP Calculation Formulas

### FarmCore XP

- **Stake**: `xpAmount = stakeAmount / 1e19` (1 XP per 10 tokens)
- **Withdraw**: `xpAmount = withdrawAmount / 2e19` (1 XP per 20 tokens)
- **Claim**: `xpAmount = rewardAmount / 5e18` (1 XP per 5 reward tokens)

### BoostNFT XP (on mint)

- **Common**: 50 XP
- **Rare**: 150 XP
- **Epic**: 300 XP
- **Legendary**: 500 XP

---

## 🧩 Integration with Backend

### Webhook Event Indexing

Your Next.js backend should listen for `XPEvent` emissions:

```typescript
// Example webhook handler
import { ethers } from "ethers";

const provider = new ethers.JsonRpcProvider(BSC_RPC_URL);
const farmCore = new ethers.Contract(FARM_CORE_ADDRESS, ABI, provider);

farmCore.on("XPEvent", async (user, xpAmount, action, event) => {
  console.log(`User ${user} earned ${xpAmount} XP for ${action}`);

  // Insert into Supabase xp_log table
  await supabase.from("xp_log").insert({
    wallet_address: user.toLowerCase(),
    action: action,
    xp_amount: xpAmount.toString(),
    tx_hash: event.log.transactionHash,
    block_number: event.log.blockNumber,
  });
});
```

### NFT Metadata Storage

Store NFT metadata in Supabase Storage or IPFS:

```json
{
  "name": "Legendary Boost NFT #1",
  "description": "Grants 2.0x APY multiplier",
  "image": "https://your-cdn.com/nft/legendary-1.png",
  "attributes": [
    { "trait_type": "Rarity", "value": "Legendary" },
    { "trait_type": "Multiplier", "value": "2.0x" },
    { "trait_type": "APY Boost", "value": "+100%" }
  ]
}
```

---

## 🔧 Troubleshooting

### Common Issues

**Error: "Insufficient balance"**

- Ensure you've approved token spend: `await stakeToken.approve(farmCoreAddress, amount)`

**Error: "AccessControlUnauthorizedAccount"**

- Ensure the caller has the required role (MINTER_ROLE for NFT minting)

**Error: "Cannot recover staked tokens"**

- The contract prevents withdrawing active user stakes via recovery function

**Gas estimation failed**

- Check token approvals
- Ensure contract has sufficient reward tokens
- Verify cooldown periods haven't locked withdrawals

### Test Failures

If tests fail after modifying contracts:

```bash
# Clean and rebuild
rm -rf artifacts cache typechain-types
npm run compile
npm test
```

---

## 📚 Project Structure

```
bsc-game/
├── contracts/
│   ├── FarmCore.sol       # Main staking contract
│   ├── BoostNFT.sol       # NFT boost contract
│   └── MockERC20.sol      # Test token
├── scripts/
│   └── deploy.ts          # Deployment script
├── test/
│   ├── FarmCore.test.ts   # FarmCore unit tests
│   └── BoostNFT.test.ts   # BoostNFT unit tests
├── hardhat.config.ts      # Hardhat configuration
├── package.json           # Dependencies
├── tsconfig.json          # TypeScript config
├── .env.example           # Environment template
└── README.md              # This file
```

---

## 🎯 Design Principles Recap

### ✅ What's In Scope (On-Chain)

- Token staking and withdrawal
- Reward calculation and distribution
- NFT minting with metadata URI
- XP event emission (for indexing)
- Emergency recovery functions

### ❌ What's Out of Scope (Off-Chain via Supabase)

- XP aggregation and leaderboards
- Badge system and achievements
- User profiles and usernames
- Social features (sharing, referrals)
- Historical analytics and charts
- Advanced gamification logic

**Rationale**: This separation keeps contracts simple, auditable, and gas-efficient while allowing rapid iteration on game mechanics without redeployment.

---

## 📄 License

MIT

---

## 🆘 Support

For issues or questions:

1. Check existing tests in `test/` for usage examples
2. Review contract NatSpec comments
3. Consult Hardhat docs: https://hardhat.org/docs
4. Review OpenZeppelin docs: https://docs.openzeppelin.com/

---

## ⚠️ Final Warning

**DO NOT OVER-ENGINEER — Keep on-chain logic minimal; offload gamification to Supabase.**

These contracts are designed as the minimal viable on-chain layer. Resist the temptation to add:

- On-chain leaderboards (use SQL views)
- On-chain badge storage (use Supabase tables)
- Complex game logic (use Next.js API routes)
- User profiles (use Supabase Auth)

Focus on what MUST be on-chain: token custody, immutable rules, and trustless value transfer.

# 👨‍🌾 BSC Farming - User Guide

**How to use the BSC Gamified Farming dApp**

---

## 📋 Table of Contents

1. [What is BSC Farming?](#what-is-bsc-farming)
2. [Getting Started](#getting-started)
3. [Connect Your Wallet](#connect-your-wallet)
4. [Staking Tokens](#staking-tokens)
5. [Using NFT Boosts](#using-nft-boosts)
6. [Viewing the Leaderboard](#viewing-the-leaderboard)
7. [Earning Badges](#earning-badges)
8. [Withdrawing & Claiming](#withdrawing--claiming)
9. [FAQ](#faq)
10. [Troubleshooting](#troubleshooting)

---

## What is BSC Farming?

BSC Farming is a **gamified yield farming** dApp on Binance Smart Chain that makes DeFi more engaging:

- **Stake tokens** → Earn rewards (like traditional farming)
- **Earn XP** → Level up your account
- **Collect NFTs** → Boost your APY (Annual Percentage Yield)
- **Earn badges** → Show off your achievements
- **Climb the leaderboard** → Compete with other farmers

Think of it as **DeFi meets RPG gaming** - you're not just earning yield, you're progressing through levels and unlocking achievements!

---

## Getting Started

### What You Need

1. **A Web3 Wallet**
   - MetaMask (recommended): https://metamask.io
   - Trust Wallet
   - Coinbase Wallet
   - Any WalletConnect-compatible wallet

2. **BNB for Gas**
   - Small amount needed for transaction fees
   - ~$2-5 worth recommended to start

3. **Stake Tokens**
   - The specific BEP-20 token used by this farm
   - You can check which token on the dashboard

### Step 1: Get a Wallet

**If you're new to crypto:**

1. Install MetaMask browser extension: https://metamask.io/download
2. Create a new wallet (save your seed phrase securely!)
3. Never share your seed phrase with anyone

### Step 2: Add BSC Network

MetaMask users - add Binance Smart Chain:

1. Open MetaMask
2. Click network dropdown (top center)
3. Click "Add Network"
4. Enter BSC details:
   - **Network Name**: Binance Smart Chain
   - **RPC URL**: https://bsc-dataseed.binance.org/
   - **Chain ID**: 56
   - **Symbol**: BNB
   - **Block Explorer**: https://bscscan.com
5. Click "Save"

For **testnet** (if you're testing):

- **RPC URL**: https://data-seed-prebsc-1-s1.binance.org:8545/
- **Chain ID**: 97
- **Block Explorer**: https://testnet.bscscan.com

### Step 3: Get BNB

**Mainnet:**

- Buy BNB on an exchange (Binance, Coinbase, etc.)
- Send to your wallet address

**Testnet:**

- Get free test BNB from: https://testnet.binance.org/faucet-smart

### Step 4: Get Stake Tokens

1. Find the stake token address on the dashboard
2. Swap BNB for stake tokens on PancakeSwap: https://pancakeswap.finance
3. Or check if the dApp has a built-in swap feature

---

## Connect Your Wallet

### Desktop

1. Go to the BSC Farming website
2. Click **"Connect Wallet"** in the top right
3. Select your wallet from the list
4. Approve the connection in your wallet
5. ✅ You're connected! Your address shows in the header

### Mobile

1. Open the BSC Farming website in your wallet's built-in browser
   - MetaMask: Open app → Browser → Enter URL
   - Trust Wallet: DApps → Enter URL
2. Click "Connect Wallet"
3. Approve connection
4. ✅ Connected!

### Switching Accounts

1. Open your wallet
2. Switch to the account you want to use
3. Refresh the dApp page
4. Your new account is now connected

---

## Staking Tokens

### Understanding Staking

**Staking** means locking your tokens in a smart contract to earn rewards. Think of it like putting money in a savings account, but with:

- Higher returns (APY)
- Smart contract security (no bank needed)
- You keep ownership (can withdraw anytime)

### How to Stake

1. **Go to Dashboard** - Click "Dashboard" in navigation
2. **Enter Amount** - Type how many tokens to stake
3. **Approve** (First time only)
   - Click "Approve & Stake"
   - Confirm transaction in wallet
   - Wait for confirmation (~3 seconds)
4. **Stake**
   - Click "Stake" (or it happens automatically after approval)
   - Confirm transaction in wallet
   - Wait for confirmation
5. **Earn XP!** - You'll immediately earn XP based on stake amount

### XP Calculation

When you stake, you earn Experience Points (XP):

- **Stake**: 1 XP per 10 tokens
  - Example: Stake 100 tokens → Earn 10 XP
- **Withdraw**: 1 XP per 20 tokens (half of staking)
- **Claim Rewards**: 1 XP per 5 reward tokens

### Levels

Your level is calculated from total XP:

```
Level = floor(sqrt(total_xp / 100))

Examples:
- 100 XP → Level 1
- 400 XP → Level 2
- 900 XP → Level 3
- 2,500 XP → Level 5
- 10,000 XP → Level 10
```

### Viewing Your Stats

On the dashboard, you'll see:

- **Current Level** - Your farming level
- **Total XP** - All-time XP earned
- **XP Progress Bar** - Progress to next level
- **Rank** - Your position on leaderboard
- **Staked Balance** - How much you've staked
- **Pending Rewards** - Rewards you can claim

---

## Using NFT Boosts

### What are Boost NFTs?

Boost NFTs are special **ERC-721 tokens** that increase your farming APY. They're like power-ups in a game!

### Rarity Tiers

| Rarity        | Multiplier | XP Bonus | Effect              |
| ------------- | ---------- | -------- | ------------------- |
| **Common**    | 1.1x       | +50 XP   | +10% APY            |
| **Rare**      | 1.3x       | +150 XP  | +30% APY            |
| **Epic**      | 1.5x       | +300 XP  | +50% APY            |
| **Legendary** | 2.0x       | +500 XP  | +100% APY (double!) |

### How to Mint NFTs

1. **Go to NFTs Page** - Click "NFTs" in navigation
2. **Select Rarity** - Choose which tier you want
3. **Click "Mint NFT"**
   - Confirm transaction in wallet
   - Wait for confirmation
4. **Receive NFT**
   - NFT appears in "Your NFTs" section
   - Automatically applied to your staking
   - You earn XP bonus immediately

### Example: APY Boost Calculation

Without NFT:

- Base APY: 10%
- Your stake: 1000 tokens
- Annual reward: 100 tokens

With Legendary NFT:

- Boosted APY: 10% × 2.0 = 20%
- Your stake: 1000 tokens
- Annual reward: 200 tokens

**You earn 2× the rewards!**

### Viewing Your NFTs

On the dashboard and NFTs page, you'll see:

- All NFTs you own
- Their rarity and multipliers
- Which ones are active (boosting your stakes)
- Visual cards with colors matching rarity

---

## Viewing the Leaderboard

### What is the Leaderboard?

The leaderboard shows top farmers ranked by total XP. It's a fun way to see how you compare to others!

### How to View

1. **Go to Leaderboard** - Click "Leaderboard" in navigation
2. **See Top Farmers** - Ranked by total XP
3. **Find Yourself** - Your row is highlighted
4. **Share** - Click "Share" button to brag about your rank!

### Leaderboard Display

Each row shows:

- **Rank** - Position (🏆 for top 3)
- **Username** - Custom name (or wallet address)
- **Level** - Current farming level
- **Total XP** - Lifetime XP earned

### Climbing the Leaderboard

Want a higher rank? Earn more XP by:

- Staking more tokens
- Staking/unstaking frequently (each action gives XP)
- Claiming rewards regularly
- Minting NFTs (one-time XP bonus)

---

## Earning Badges

### What are Badges?

Badges are **achievements** you earn by reaching XP milestones. They're displayed on your profile and shown to other users.

### Badge Tiers

Badges are automatically awarded when you reach these XP thresholds:

| Badge                | XP Required | Icon |
| -------------------- | ----------- | ---- |
| **First Steps**      | 100 XP      | 🌱   |
| **Early Farmer**     | 500 XP      | 🌾   |
| **Dedicated Farmer** | 1,000 XP    | 👨‍🌾   |
| **Pro Farmer**       | 2,500 XP    | ⭐   |
| **Elite Farmer**     | 5,000 XP    | 💎   |
| **Legendary Farmer** | 10,000 XP   | 🏆   |
| **Whale**            | 25,000 XP   | 🐋   |

### Viewing Your Badges

1. Go to your profile/dashboard
2. Scroll to "Badges" section
3. See all badges you've earned
4. Locked badges show what you can earn next

### Sharing Badges

1. Click "Share Badge" button
2. Chose which badge to share
3. Share to Twitter, Discord, or copy link
4. Show off your achievements!

---

## Withdrawing & Claiming

### Claiming Rewards

**Rewards** are the yield you earn from staking. They accumulate over time.

1. Go to Dashboard
2. See "Pending Rewards" amount
3. Click "Claim Rewards"
4. Confirm transaction in wallet
5. Rewards are sent to your wallet
6. You earn XP for claiming!

### Withdrawing Stake

**Withdrawing** means unstaking tokens and returning them to your wallet.

1. Go to Dashboard
2. Enter amount to withdraw (or click "Max")
3. Click "Withdraw"
4. Confirm transaction in wallet
5. Tokens return to your wallet
6. You earn XP (half of staking XP)

### Important Notes

- ⚠️ You can withdraw anytime (no lock period)
- ⚠️ Withdrawing doesn't automatically claim rewards
- ⚠️ NFT boosts only apply while tokens are staked
- ✅ Claiming rewards doesn't affect your stake
- ✅ You can withdraw partial amounts

### Exit (Withdraw All + Claim)

Want to exit completely?

1. Click "Exit" button (if available)
2. This withdraws all stake AND claims all rewards in one transaction
3. Saves gas compared to two separate transactions

---

## FAQ

### General

**Q: Is this safe?**  
A: Smart contracts are audited and use OpenZeppelin standards. However, all DeFi has risks. See [SECURITY_FAQ.md](./SECURITY_FAQ.md) for details.

**Q: What blockchain is this on?**  
A: Binance Smart Chain (BSC). Make sure your wallet is on BSC network!

**Q: Do I need to pay fees?**  
A: Yes, small BNB gas fees for each transaction (~$0.10-0.50 usually).

**Q: Can I lose my tokens?**  
A: Your staked tokens are in a smart contract. You can withdraw anytime. The main risk is smart contract bugs (rare with audited contracts).

### Staking

**Q: Is there a minimum stake?**  
A: Check the dashboard. Usually a small amount like 1-10 tokens.

**Q: Is there a lock period?**  
A: No! Withdraw anytime. Some farms have cooldowns but this one doesn't.

**Q: What's APY?**  
A: Annual Percentage Yield - how much you'd earn in a year if APY stays constant.

**Q: Can I stake multiple times?**  
A: Yes! Each stake adds to your total staked balance.

### XP & Leveling

**Q: Does XP expire?**  
A: No, XP is permanent and accumulates forever.

**Q: Can I lose XP?**  
A: No, you can only gain XP. Even withdrawing gives you XP!

**Q: What's the max level?**  
A: Theoretically infinite! But reaching high levels requires massive XP.

**Q: Do higher levels give bonuses?**  
A: Not directly, but they show your dedication and unlock harder-to-earn badges.

### NFTs

**Q: Do I need an NFT to stake?**  
A: No, NFTs are optional boosts.

**Q: Can I have multiple NFTs?**  
A: Yes! Multiple NFTs can apply simultaneously (check contract rules).

**Q: Can I sell my NFTs?**  
A: Yes, they're ERC-721 tokens. Trade on OpenSea or other NFT marketplaces.

**Q: Do NFTs expire?**  
A: No, they're permanent once minted.

### Rewards

**Q: How often are rewards calculated?**  
A: Every second! Your rewards grow continuously.

**Q: Do I need to claim daily?**  
A: No, rewards accumulate indefinitely. Claim whenever you want.

**Q: Do rewards compound?**  
A: No, you need to manually restake claimed rewards if you want compound growth.

---

## Troubleshooting

### Transaction Failures

**"Transaction failed" error**

1. Check you have enough BNB for gas
2. Check you've approved tokens (for staking)
3. Try increasing gas limit in wallet
4. Check transaction on BSCScan for specific error

**"Insufficient balance"**

- For staking: You don't have enough stake tokens
- For gas: You need more BNB

**"User denied transaction"**

- You clicked "Reject" in wallet
- Click "Approve" or "Confirm" to proceed

### Wallet Issues

**Wallet won't connect**

1. Refresh the page
2. Disconnect wallet in wallet app
3. Reconnect from dApp
4. Try different browser
5. Clear browser cache

**Wrong network**

1. Open wallet
2. Switch to Binance Smart Chain (BSC)
3. Refresh dApp page

**Transaction stuck**

1. Check transaction on BSCScan
2. If pending, wait (can take 30+ seconds during high traffic)
3. If failed, see error message and retry
4. You can speed up by increasing gas

### Display Issues

**XP not updating**

- XP updates may take 5-10 seconds after transaction
- Refresh page if stuck
- Check "Recent Activity" to confirm transaction processed

**NFT not showing**

- Takes a few seconds to load from blockchain
- Refresh page
- Check NFTs on BSCScan to confirm minting succeeded

**Rewards show as 0**

- You may have just staked (rewards take time to accumulate)
- Try refreshing
- Check you have tokens staked

### Getting Help

1. **Check this guide** - Most questions answered here
2. **Check FAQ** - Common issues listed above
3. **Discord/Telegram** - Join community for help
4. **Twitter** - Check official account for announcements
5. **Support** - Contact team if issue persists

---

## Safety Tips

✅ **DO:**

- Keep your seed phrase secret
- Double-check transaction details before confirming
- Start with small amounts to test
- Use hardware wallet for large amounts
- Research before investing
- Only invest what you can afford to lose

❌ **DON'T:**

- Share your seed phrase with anyone
- Keep large amounts in hot wallets
- Trust random DMs offering help
- Click suspicious links
- Connect wallet to untrusted sites
- Invest more than you can afford to lose

---

## Additional Resources

- **Smart Contracts**: View verified code on BSCScan
- **Security FAQ**: [SECURITY_FAQ.md](./SECURITY_FAQ.md)
- **Developer Docs**: [DEVELOPER_README.md](./DEVELOPER_README.md)
- **Community**: [Discord/Telegram links]
- **Website**: [Official website]
- **Twitter**: [Official Twitter]

---

**Happy farming! May your yields be high and your XP ever-growing!** 🌾🚜💰

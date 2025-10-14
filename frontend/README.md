# 🎨 BSC Farming Frontend

**⚠️ DO NOT over-engineer — create a minimal, clear UI. Complex animations or elaborate state machines are out of scope for MVP.**

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```bash
NEXT_PUBLIC_CHAIN_ID=97
NEXT_PUBLIC_RPC_URL=https://data-seed-prebsc-1-s1.binance.org:8545/
NEXT_PUBLIC_FARM_CORE_ADDRESS=0x...  # From deployment
NEXT_PUBLIC_BOOST_NFT_ADDRESS=0x...  # From deployment
NEXT_PUBLIC_SUPABASE_URL=https://iihkpccagtjvztiecksb.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id
```

### 3. Run Development Server

```bash
npm run dev
```

App runs at: **http://localhost:3000**

---

## 📦 Tech Stack

- **Next.js 14.1** - App Router
- **Wagmi 2.5.7** - Ethereum hooks
- **RainbowKit 2.0.2** - Wallet connection
- **Viem 2.7.10** - Ethereum utilities
- **Tailwind CSS 3.4** - Styling
- **Supabase JS 2.39** - Backend API client
- **Lucide React** - Icons

---

## 📁 Project Structure

```
frontend/
├── app/
│   ├── page.tsx              # Landing page
│   ├── dashboard/page.tsx    # User dashboard (staking, XP, NFTs)
│   ├── leaderboard/page.tsx  # Top users leaderboard
│   ├── nfts/page.tsx         # NFT minting and collection
│   ├── layout.tsx            # Root layout with providers
│   ├── providers.tsx         # Wagmi + RainbowKit setup
│   └── globals.css           # Tailwind base styles
├── components/
│   ├── Navigation.tsx        # Nav bar with wallet connect
│   ├── XPProgress.tsx        # XP bar component
│   ├── NFTCard.tsx           # NFT display card
│   └── LeaderboardRow.tsx    # Leaderboard entry
├── hooks/
│   ├── useStake.ts           # Staking contract interactions
│   └── useUserProfile.ts     # Fetch user data from API
├── lib/
│   ├── wagmi-config.ts       # Wagmi configuration
│   ├── supabase.ts           # Supabase client
│   └── contracts.ts          # Contract ABIs and addresses
├── package.json
├── tailwind.config.ts
├── next.config.js
└── tsconfig.json
```

---

## 🎯 Features

### ✅ Dashboard (`/dashboard`)

- XP progress bar with level display
- Stake/withdraw/claim interface
- Active NFT boosts display
- Optimistic UI updates for staking
- Real-time balance updates

### ✅ Leaderboard (`/leaderboard`)

- Top 20 users per page
- Pagination support
- Highlight current user
- Share button (Web Share API)
- Refresh button

### ✅ NFTs (`/nfts`)

- Mint Boost NFTs (4 rarity tiers)
- View owned NFTs
- Rarity-based styling
- Multiplier display

---

## 🔐 Wallet Integration

Uses **RainbowKit** for wallet connection:

```typescript
// Supports:
- MetaMask
- WalletConnect
- Coinbase Wallet
- Rainbow
- Trust Wallet
- And more...
```

**Network:** BSC Testnet (Chain ID 97) or Mainnet (56)

---

## 📡 API Integration

### Backend Endpoints Used

```typescript
GET  /api/user?wallet=0x...           // User profile
GET  /api/leaderboard?limit=20&page=1  // Leaderboard
GET  /api/nfts?owner=0x...             // User's NFTs
POST /api/user                         // Update username
```

### Contract Interactions

```typescript
// FarmCore
-stake(amount) -
  withdraw(amount) -
  claimReward() -
  getUserInfo(address) -
  earned(address) -
  // BoostNFT
  mint(to, rarity, multiplier, uri) -
  tokensOfOwner(address) -
  getBoostInfo(tokenId) -
  // ERC20 (Stake Token)
  approve(spender, amount) -
  allowance(owner, spender) -
  balanceOf(address);
```

---

## 🎨 UI States

### Transaction States

1. **Idle** - Ready to interact
2. **Pending** - Waiting for wallet signature
3. **Confirming** - Transaction submitted, waiting for confirmation
4. **Success** - Transaction confirmed
5. **Error** - Transaction failed

### Visual Feedback

- ✅ Loading spinners during transactions
- ✅ Disabled buttons during pending states
- ✅ Success/error messages
- ✅ Optimistic UI updates (staking)

---

## 🔧 Common Issues

### Issue: Wallet Not Connecting

**Solution:**

1. Get WalletConnect Project ID: https://cloud.walletconnect.com
2. Add to `.env.local`:

```bash
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-id
```

### Issue: Contract Calls Failing

**Solutions:**

- Verify contract addresses in `.env.local`
- Ensure you're on correct network (BSC Testnet)
- Check wallet has tBNB for gas
- Approve token spend before staking

### Issue: Profile Not Loading

**Solutions:**

- Verify backend API is running
- Check CORS settings
- Ensure wallet address exists in database
- Check browser console for errors

---

## 📱 Responsive Design

**Breakpoints:**

- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

**Features:**

- ✅ Mobile-first design
- ✅ Touch-friendly buttons (min 44x44px)
- ✅ Readable fonts (min 16px)
- ✅ Grid layouts adapt to screen size

---

## ♿ Accessibility

- ✅ Semantic HTML elements
- ✅ ARIA labels on icon buttons
- ✅ Keyboard navigation
- ✅ Focus visible states
- ✅ WCAG AA color contrast

---

## 🚀 Deployment

### Build for Production

```bash
npm run build
```

### Deploy to Vercel

```bash
npm i -g vercel
vercel --prod
```

### Environment Variables

Set in Vercel Dashboard → Project → Settings → Environment Variables:

```
NEXT_PUBLIC_CHAIN_ID=56  # Mainnet
NEXT_PUBLIC_RPC_URL=https://bsc-dataseed.binance.org/
NEXT_PUBLIC_FARM_CORE_ADDRESS=0x...
NEXT_PUBLIC_BOOST_NFT_ADDRESS=0x...
NEXT_PUBLIC_SUPABASE_URL=https://...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_API_URL=https://your-backend.vercel.app/api
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=...
```

---

## 📝 Development Guidelines

### DO ✅

- Keep components simple and focused
- Use Tailwind utility classes
- Handle loading and error states
- Validate user input
- Show clear feedback for actions
- Use optimistic UI for better UX

### DON'T ❌

- Over-engineer with complex state machines
- Add unnecessary animations
- Create deeply nested components
- Ignore error handling
- Skip accessibility features
- Hard-code values

---

## 🧪 Testing Locally

### Test Staking Flow

1. Connect wallet (use BSC Testnet)
2. Get tBNB from faucet
3. Get test tokens from deployed MockERC20
4. Navigate to Dashboard
5. Approve tokens
6. Stake amount
7. Wait 5-10 seconds for XP update
8. Check profile shows updated XP

### Test NFT Minting

1. Ensure backend granted MINTER_ROLE to your wallet
2. Navigate to NFTs page
3. Select rarity
4. Click "Mint NFT"
5. Confirm transaction
6. Wait for confirmation
7. NFT appears in collection

---

## 📊 Performance

**Target Metrics:**

- First Contentful Paint: < 1.5s
- Time to Interactive: < 3.5s
- Largest Contentful Paint: < 2.5s
- Cumulative Layout Shift: < 0.1

**Optimizations:**

- Server components for static content
- Client components only for interactivity
- Image optimization (next/image)
- Code splitting (dynamic imports)
- Font optimization (next/font)

---

## 🔄 State Management

**No external state library needed!**

Uses:

- React hooks (`useState`, `useEffect`)
- Wagmi hooks (contract interactions)
- React Query (via Wagmi)
- URL state (pagination)

---

## 📚 Additional Resources

- **Wagmi Docs**: https://wagmi.sh
- **RainbowKit Docs**: https://rainbowkit.com
- **Next.js Docs**: https://nextjs.org/docs
- **Tailwind Docs**: https://tailwindcss.com/docs
- **Viem Docs**: https://viem.sh

---

**Frontend complete and ready for testing!** 🎉

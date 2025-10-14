# 🏰 FarmQuest RPG - Medieval DeFi Adventure

**"Farm. Level Up. Conquer the Yieldverse."**

<img width="746" height="583" alt="Screenshot 2025-10-14 at 21 34 01" src="https://github.com/user-attachments/assets/6b13c067-986b-43b4-9309-f38c52eaa6ee" />

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-blue.svg)](https://soliditylang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14.1-black.svg)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)

> **Production-Ready** ✅ Complete BSC gamified farming dApp with immersive medieval RPG theming, Hero Farmers NFTs, and zone-based progression system.

## 🎮 Live Demo

- **Frontend**: [farmquest-rpg.vercel.app](https://farmquest-rpg.vercel.app) *(Replace with your URL)*
- **Smart Contracts**: [BSCScan Testnet](https://testnet.bscscan.com) *(Add your contract addresses)*

## ✨ Features

### 🏰 **Hero's Tavern (Dashboard)**
- Medieval headquarters with tavern aesthetics
- Stake/withdraw/claim with real-time feedback
- XP progression system with hero ranks
- Optimistic UI updates for smooth UX

### ⚔️ **Hero Farmers (NFTs)**
- Mint Hero Farmers with rarity tiers (Common → Legendary)
- APY multipliers (1.1x → 2.0x boost)
- Medieval card design with parchment backgrounds
- Zone progression indicators

### 🏆 **Hall of Fame (Leaderboard)**
- Legendary farmer rankings with pagination
- Social sharing functionality
- Top 3 podium with special highlighting
- Real-time updates via backend API

### 🎯 **Zone Progression System**
- **Green Pastures**: Starting farming zone
- **Mystic Forest**: Mid-tier challenges  
- **Dragon's Valley**: End-game content
- Level-based zone unlocking

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Smart Contracts** | Solidity 0.8.30 + OpenZeppelin | Secure staking & NFT logic |
| **Frontend** | Next.js 14 + Wagmi + RainbowKit | Medieval-themed DeFi interface |
| **Backend** | Next.js API + Supabase PostgreSQL | Gamification & leaderboards |
| **Deployment** | Vercel + BSC | Production hosting |
| **Testing** | Hardhat + Jest | Comprehensive test coverage |

## 🚀 Quick Start

### Prerequisites
- Node.js 20.11.0+
- npm 10.4.0+
- Git

### 1. Clone & Install
```bash
git clone https://github.com/yllvar/farmquest-rpg.git
cd farmquest-rpg
npm install
```

### 2. Setup Environment
```bash
# Root (Smart Contracts)
cp .env.example .env
# Add your BSC RPC URL and private key

# Backend
cd backend
cp .env.example .env
# Add Supabase credentials

# Frontend  
cd ../frontend
cp .env.local.example .env.local
# Add contract addresses and API URLs
```

### 3. Deploy Contracts (Local)
```bash
# Terminal 1: Start local blockchain
npx hardhat node

# Terminal 2: Deploy contracts
npx hardhat run scripts/deploy-full.ts --network localhost
```

### 4. Start Development Servers
```bash
# Backend (Terminal 3)
cd backend && npm run dev

# Frontend (Terminal 4)  
cd frontend && npm run dev
```

Visit `http://localhost:3001` to see FarmQuest RPG! 🏰

## 📁 Project Structure

```
farmquest-rpg/
├── contracts/           # Smart contracts (Solidity)
├── frontend/           # Next.js medieval-themed UI
├── backend/            # API routes & webhook handlers
├── scripts/            # Deployment & utility scripts
├── test/              # Contract & integration tests
├── supabase/          # Database schema & migrations
└── docs/              # Comprehensive documentation
```

## 🧪 Testing

```bash
# Smart contract tests
npm test

# Backend API tests
cd backend && npm test

# Run all tests with coverage
npm run test:coverage
```

## 🔐 Security Features

- ✅ **OpenZeppelin**: Audited base contracts
- ✅ **ReentrancyGuard**: Attack prevention
- ✅ **Access Control**: Role-based permissions
- ✅ **Rate Limiting**: API protection
- ✅ **Input Validation**: XSS prevention
- ✅ **Emergency Functions**: Admin recovery tools

## 📊 Game Mechanics

### XP System
- **Staking**: 1 XP per 10 tokens
- **Claiming**: 1 XP per 5 reward tokens  
- **NFT Minting**: 50-500 XP based on rarity

### Hero Progression
- **Level Formula**: `FLOOR(SQRT(total_xp / 100))`
- **Hero Ranks**: Novice Farmer → Mythic Harvest Lord
- **Visual Progress**: Animated XP bars with medieval styling

### NFT Multipliers
| Rarity | Multiplier | XP Reward |
|--------|------------|-----------|
| Common | 1.1x | 50 XP |
| Rare | 1.3x | 150 XP |
| Epic | 1.5x | 300 XP |
| Legendary | 2.0x | 500 XP |

## 🚀 Deployment

### BSC Testnet
```bash
npm run deploy:testnet
```

### Production (BSC Mainnet)
```bash
npm run deploy:mainnet  # ⚠️ Use with caution
```

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for detailed instructions.

## 📚 Documentation

- **[DEVELOPER_README.md](./DEVELOPER_README.md)** - Complete development guide
- **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** - Step-by-step deployment
- **[SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md)** - Pre-launch security
- **[USER_GUIDE.md](./USER_GUIDE.md)** - End-user documentation
- **[API_DOCUMENTATION.md](./backend/API_DOCUMENTATION.md)** - Backend API reference

## 🎨 Design System

### Color Palette
- **Primary**: Binance Yellow (#F0B90B)
- **Secondary**: Emerald Green (#2ECC71)
- **Accents**: Medieval bronze, parchment textures

### UI Components
- **Parchment backgrounds** with medieval borders
- **Floating animations** and glow effects
- **Fantasy icons** (swords, shields, crowns)
- **Responsive design** with mobile-first approach

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check the comprehensive guides in `/docs`
- **Issues**: Open a GitHub issue for bugs or feature requests
- **Discussions**: Use GitHub Discussions for questions

## 🏆 Acknowledgments

- **OpenZeppelin** for secure smart contract libraries
- **Wagmi** for excellent Web3 React hooks
- **Supabase** for powerful backend-as-a-service
- **Vercel** for seamless deployment platform

---

**Built with ❤️ for the DeFi community**

*Transform your yield farming into an epic medieval adventure!* ⚔️🏰✨

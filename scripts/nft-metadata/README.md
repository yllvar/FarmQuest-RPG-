# 🎨 NFT Metadata Pipeline

**⚠️ Do not over-engineer metadata. Keep JSON small and immutable. Pin important items only.**

## 🚀 Quick Start

### 1. Install

```bash
cd scripts/nft-metadata
npm install
```

### 2. Configure

```bash
cp .env.example .env
# Edit .env with your credentials
```

Get Pinata keys from: https://app.pinata.cloud

### 3. Validate

```bash
npm run validate
```

### 4. Upload & Pin

```bash
npm run upload
```

---

## 📊 Metadata Schema

### Required Fields (ERC-721)

- `name` - String
- `description` - String
- `image` - IPFS URI
- `attributes` - Array

### Custom Fields (BoostNFT)

- `rarity` - Common/Rare/Epic/Legendary
- `multiplier` - 100-300
- `xp_bonus` - >= 0

### Validation

All metadata files validated against schema before upload.

---

## 📁 File Structure

```
scripts/nft-metadata/
├── package.json
├── .env.example
├── push-nft-metadata.js    # Main upload script
├── validate-metadata.js     # Validation script
├── metadata-schema.js       # Schema validation
├── metadata/
│   ├── common.json
│   ├── rare.json
│   └── legendary.json
└── images/ (optional)
    ├── common-boost.png
    ├── rare-boost.png
    └── legendary-boost.png
```

---

## 🔄 Pipeline Flow

1. **Validate** metadata JSON files
2. **Upload** images to Supabase Storage (staging)
3. **Pin** images to IPFS via Pinata (permanent)
4. **Update** metadata with IPFS image URLs
5. **Upload** metadata to Supabase (staging)
6. **Pin** metadata to IPFS (permanent, immutable)
7. **Output** final `ipfs://` URIs for minting

---

## 📝 Usage Example

```bash
$ npm run upload

🚀 NFT Metadata Upload & IPFS Pinning Pipeline
================================================

🔑 Testing Pinata authentication...
✅ Pinata connected

🎨 Processing COMMON tier
📤 Uploading image: common-boost.png...
✅ Image uploaded
📌 Pinning image to IPFS...
✅ Image pinned: ipfs://QmXx...
📌 Pinning metadata to IPFS...
✅ Metadata pinned: ipfs://QmYy...

📊 Common Tier Summary:
   Metadata URI: ipfs://QmYy...
   Multiplier: 1.1x
   XP Bonus: 50

✅ All metadata uploaded and pinned!

📝 Final Metadata URIs:
   Common      : ipfs://QmYy...
   Rare        : ipfs://QmZz...
   Legendary   : ipfs://QmAa...
```

---

## 💡 Tips

- Keep metadata < 10KB for gas efficiency
- Pin only final versions to IPFS (immutable)
- Use Supabase Storage for staging/testing
- Test metadata display before minting
- Verify on OpenSea testnet

---

## 🔧 Troubleshooting

**Pinata auth fails:**

- Check API keys are correct
- Verify keys have pinning permissions

**Supabase upload fails:**

- Check service role key
- Ensure bucket exists and is public

**Validation fails:**

- Check all required fields present
- Verify multiplier range (100-300)
- Check rarity spelling

---

**Ready to mint NFTs with proper metadata!** 🎉

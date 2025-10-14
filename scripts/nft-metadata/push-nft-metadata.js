/**
 * NFT Metadata Upload and IPFS Pinning Script
 * Do not over-engineer metadata. Keep JSON small and immutable. Pin important items only.
 *
 * Usage:
 *   node push-nft-metadata.js
 */

import { createClient } from "@supabase/supabase-js";
import pinataSDK from "@pinata/sdk";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { validateMetadata } from "./metadata-schema.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STORAGE_BUCKET = process.env.STORAGE_BUCKET || "nft-metadata";
const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET = process.env.PINATA_SECRET_API_KEY;
const IPFS_GATEWAY = process.env.IPFS_GATEWAY || "gateway.pinata.cloud";

// Validate environment
if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("❌ Missing Supabase credentials");
  process.exit(1);
}

if (!PINATA_API_KEY || !PINATA_SECRET) {
  console.error("❌ Missing Pinata credentials");
  process.exit(1);
}

// Initialize clients
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const pinata = new pinataSDK(PINATA_API_KEY, PINATA_SECRET);

/**
 * Upload image to Supabase Storage
 * @param {string} filePath - Path to image file
 * @param {string} fileName - Destination file name
 * @returns {Promise<string>} Public URL
 */
async function uploadImageToSupabase(filePath, fileName) {
  console.log(`📤 Uploading image: ${fileName}...`);

  const fileBuffer = fs.readFileSync(filePath);
  const contentType = fileName.endsWith(".png") ? "image/png" : "image/jpeg";

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(`images/${fileName}`, fileBuffer, {
      contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  const { data: publicUrl } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(`images/${fileName}`);

  console.log(`✅ Image uploaded: ${publicUrl.publicUrl}`);
  return publicUrl.publicUrl;
}

/**
 * Pin image to IPFS via Pinata
 * @param {string} filePath - Path to image file
 * @param {string} name - Pin name
 * @returns {Promise<string>} IPFS hash
 */
async function pinImageToIPFS(filePath, name) {
  console.log(`📌 Pinning image to IPFS: ${name}...`);

  const readableStream = fs.createReadStream(filePath);

  const options = {
    pinataMetadata: {
      name: name,
    },
    pinataOptions: {
      cidVersion: 0,
    },
  };

  const result = await pinata.pinFileToIPFS(readableStream, options);
  const ipfsHash = result.IpfsHash;
  const ipfsUrl = `ipfs://${ipfsHash}`;

  console.log(`✅ Image pinned: ${ipfsUrl}`);
  console.log(`   View at: https://${IPFS_GATEWAY}/ipfs/${ipfsHash}`);

  return ipfsHash;
}

/**
 * Upload metadata JSON to Supabase Storage
 * @param {object} metadata - Metadata object
 * @param {string} fileName - Destination file name
 * @returns {Promise<string>} Public URL
 */
async function uploadMetadataToSupabase(metadata, fileName) {
  console.log(`📤 Uploading metadata: ${fileName}...`);

  const metadataBuffer = Buffer.from(JSON.stringify(metadata, null, 2));

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(`metadata/${fileName}`, metadataBuffer, {
      contentType: "application/json",
      upsert: true,
    });

  if (error) {
    throw new Error(`Supabase metadata upload failed: ${error.message}`);
  }

  const { data: publicUrl } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(`metadata/${fileName}`);

  console.log(`✅ Metadata uploaded: ${publicUrl.publicUrl}`);
  return publicUrl.publicUrl;
}

/**
 * Pin metadata JSON to IPFS via Pinata
 * @param {object} metadata - Metadata object
 * @param {string} name - Pin name
 * @returns {Promise<string>} IPFS hash
 */
async function pinMetadataToIPFS(metadata, name) {
  console.log(`📌 Pinning metadata to IPFS: ${name}...`);

  const options = {
    pinataMetadata: {
      name: name,
    },
  };

  const result = await pinata.pinJSONToIPFS(metadata, options);
  const ipfsHash = result.IpfsHash;
  const ipfsUrl = `ipfs://${ipfsHash}`;

  console.log(`✅ Metadata pinned: ${ipfsUrl}`);
  console.log(`   View at: https://${IPFS_GATEWAY}/ipfs/${ipfsHash}`);

  return ipfsHash;
}

/**
 * Process single NFT tier
 * @param {string} rarity - Rarity tier (common, rare, legendary)
 * @param {string} imagePath - Path to image file (optional)
 */
async function processNFTTier(rarity, imagePath = null) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`🎨 Processing ${rarity.toUpperCase()} tier`);
  console.log(`${"=".repeat(60)}\n`);

  const rarityLower = rarity.toLowerCase();
  const metadataPath = path.join(__dirname, "metadata", `${rarityLower}.json`);

  // Load metadata
  if (!fs.existsSync(metadataPath)) {
    console.error(`❌ Metadata file not found: ${metadataPath}`);
    return;
  }

  const metadata = JSON.parse(fs.readFileSync(metadataPath, "utf8"));

  // Validate metadata
  console.log("🔍 Validating metadata...");
  const validation = validateMetadata(metadata);
  if (!validation.valid) {
    console.error("❌ Metadata validation failed:");
    validation.errors.forEach((err) => console.error(`   - ${err}`));
    return;
  }
  console.log("✅ Metadata valid");

  // Upload image if provided
  if (imagePath && fs.existsSync(imagePath)) {
    const imageFileName = `${rarityLower}-boost.png`;

    // Upload to Supabase
    await uploadImageToSupabase(imagePath, imageFileName);

    // Pin to IPFS
    const imageHash = await pinImageToIPFS(imagePath, `${rarity} Boost NFT Image`);

    // Update metadata with IPFS image URL
    metadata.image = `ipfs://${imageHash}`;
  } else {
    console.log("⚠️  No image provided, using placeholder from metadata");
  }

  // Upload metadata to Supabase (staging)
  const metadataFileName = `${rarityLower}.json`;
  await uploadMetadataToSupabase(metadata, metadataFileName);

  // Pin metadata to IPFS (final, immutable)
  const metadataHash = await pinMetadataToIPFS(metadata, `${rarity} Boost NFT Metadata`);

  // Summary
  console.log(`\n📊 ${rarity} Tier Summary:`);
  console.log(`   Image: ${metadata.image}`);
  console.log(`   Metadata URI: ipfs://${metadataHash}`);
  console.log(`   Metadata URL: https://${IPFS_GATEWAY}/ipfs/${metadataHash}`);
  console.log(`   Multiplier: ${(metadata.multiplier / 100).toFixed(1)}x`);
  console.log(`   XP Bonus: ${metadata.xp_bonus}`);

  return {
    rarity,
    imageHash: metadata.image.replace("ipfs://", ""),
    metadataHash,
    metadataUri: `ipfs://${metadataHash}`,
  };
}

/**
 * Main execution
 */
async function main() {
  console.log("🚀 NFT Metadata Upload & IPFS Pinning Pipeline");
  console.log("================================================\n");

  // Test Pinata connection
  try {
    console.log("🔑 Testing Pinata authentication...");
    await pinata.testAuthentication();
    console.log("✅ Pinata connected\n");
  } catch (error) {
    console.error("❌ Pinata authentication failed:", error.message);
    process.exit(1);
  }

  // Ensure Supabase bucket exists
  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = buckets?.some((b) => b.name === STORAGE_BUCKET);

  if (!bucketExists) {
    console.log(`📦 Creating Supabase bucket: ${STORAGE_BUCKET}...`);
    const { error } = await supabase.storage.createBucket(STORAGE_BUCKET, {
      public: true,
    });
    if (error && error.message !== "Bucket already exists") {
      console.error("❌ Failed to create bucket:", error.message);
      process.exit(1);
    }
    console.log("✅ Bucket created\n");
  }

  // Process each tier
  const results = [];

  // Check for sample images
  const imagesDir = path.join(__dirname, "images");
  const commonImage = path.join(imagesDir, "common-boost.png");
  const rareImage = path.join(imagesDir, "rare-boost.png");
  const legendaryImage = path.join(imagesDir, "legendary-boost.png");

  results.push(await processNFTTier("Common", fs.existsSync(commonImage) ? commonImage : null));
  results.push(await processNFTTier("Rare", fs.existsSync(rareImage) ? rareImage : null));
  results.push(
    await processNFTTier("Legendary", fs.existsSync(legendaryImage) ? legendaryImage : null)
  );

  // Final summary
  console.log(`\n${"=".repeat(60)}`);
  console.log("✅ All metadata uploaded and pinned!");
  console.log(`${"=".repeat(60)}\n`);

  console.log("📝 Final Metadata URIs:\n");
  results.filter(Boolean).forEach((r) => {
    console.log(`   ${r.rarity.padEnd(12)}: ${r.metadataUri}`);
  });

  console.log(`\n💡 Next steps:`);
  console.log(`   1. Use these metadata URIs when minting NFTs`);
  console.log(`   2. Update contract to use IPFS URIs`);
  console.log(`   3. Test metadata display in frontend`);
  console.log(`   4. Verify on OpenSea/NFT marketplaces`);
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error("\n❌ Error:", error.message);
    process.exit(1);
  });
}

export { processNFTTier, uploadImageToSupabase, pinImageToIPFS };

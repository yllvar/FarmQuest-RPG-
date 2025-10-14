/**
 * Metadata Validation Script
 * Usage: node validate-metadata.js
 */

import { validateMetadata } from "./metadata-schema.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const metadataDir = path.join(__dirname, "metadata");
const metadataFiles = ["common.json", "rare.json", "legendary.json"];

console.log("🔍 Validating NFT Metadata Files\n");

let allValid = true;

for (const file of metadataFiles) {
  const filePath = path.join(metadataDir, file);

  if (!fs.existsSync(filePath)) {
    console.log(`❌ ${file}: File not found`);
    allValid = false;
    continue;
  }

  try {
    const metadata = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const validation = validateMetadata(metadata);

    if (validation.valid) {
      console.log(`✅ ${file}: Valid`);
      console.log(`   - Name: ${metadata.name}`);
      console.log(`   - Rarity: ${metadata.rarity}`);
      console.log(`   - Multiplier: ${(metadata.multiplier / 100).toFixed(1)}x`);
      console.log(`   - XP Bonus: ${metadata.xp_bonus}`);
      console.log(`   - Size: ${JSON.stringify(metadata).length} bytes\n`);
    } else {
      console.log(`❌ ${file}: Invalid`);
      validation.errors.forEach((err) => console.log(`   - ${err}`));
      console.log("");
      allValid = false;
    }
  } catch (error) {
    console.log(`❌ ${file}: ${error.message}\n`);
    allValid = false;
  }
}

if (allValid) {
  console.log("✅ All metadata files are valid!");
  process.exit(0);
} else {
  console.log("❌ Some metadata files are invalid");
  process.exit(1);
}

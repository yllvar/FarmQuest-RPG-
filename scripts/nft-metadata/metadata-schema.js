/**
 * NFT Metadata Schema Validation
 * Do not over-engineer metadata. Keep JSON small and immutable. Pin important items only.
 *
 * ERC-721 Metadata Standard: https://eips.ethereum.org/EIPS/eip-721
 */

/**
 * Validate ERC-721 metadata with BoostNFT extensions
 * @param {object} metadata - Metadata object to validate
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateMetadata(metadata) {
  const errors = [];

  // Required ERC-721 fields
  if (!metadata.name || typeof metadata.name !== "string") {
    errors.push('Missing or invalid "name" (string required)');
  }

  if (!metadata.description || typeof metadata.description !== "string") {
    errors.push('Missing or invalid "description" (string required)');
  }

  if (!metadata.image || typeof metadata.image !== "string") {
    errors.push('Missing or invalid "image" (string required)');
  }

  // Custom BoostNFT fields
  if (metadata.multiplier === undefined || typeof metadata.multiplier !== "number") {
    errors.push('Missing or invalid "multiplier" (number required)');
  } else if (metadata.multiplier < 100 || metadata.multiplier > 300) {
    errors.push('Invalid "multiplier" (must be between 100-300)');
  }

  if (!metadata.rarity || typeof metadata.rarity !== "string") {
    errors.push('Missing or invalid "rarity" (string required)');
  } else if (!["Common", "Rare", "Epic", "Legendary"].includes(metadata.rarity)) {
    errors.push('Invalid "rarity" (must be Common, Rare, Epic, or Legendary)');
  }

  if (metadata.xp_bonus === undefined || typeof metadata.xp_bonus !== "number") {
    errors.push('Missing or invalid "xp_bonus" (number required)');
  } else if (metadata.xp_bonus < 0) {
    errors.push('Invalid "xp_bonus" (must be >= 0)');
  }

  // Optional but recommended fields
  if (metadata.attributes && !Array.isArray(metadata.attributes)) {
    errors.push('Invalid "attributes" (array required)');
  }

  // Warn about large metadata
  const jsonSize = JSON.stringify(metadata).length;
  if (jsonSize > 10000) {
    console.warn(
      `⚠️ Metadata size is ${jsonSize} bytes. Consider reducing to < 10KB for gas efficiency.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Create metadata object from parameters
 * @param {object} params - Metadata parameters
 * @returns {object} Valid metadata object
 */
export function createMetadata(params) {
  const { name, description, image, rarity, multiplier, xp_bonus, attributes = [] } = params;

  return {
    name,
    description,
    image,
    rarity,
    multiplier,
    xp_bonus,
    attributes: [
      { trait_type: "Rarity", value: rarity },
      {
        trait_type: "Multiplier",
        value: `${(multiplier / 100).toFixed(1)}x`,
        display_type: "boost_percentage",
      },
      { trait_type: "XP Bonus", value: xp_bonus, display_type: "number" },
      ...attributes,
    ],
    external_url: "https://your-app.vercel.app",
  };
}

/**
 * Get recommended metadata for rarity tier
 * @param {string} rarity - Rarity tier
 * @returns {object} Recommended values
 */
export function getRecommendedValues(rarity) {
  const tiers = {
    Common: { multiplier: 110, xp_bonus: 50 },
    Rare: { multiplier: 130, xp_bonus: 150 },
    Epic: { multiplier: 150, xp_bonus: 300 },
    Legendary: { multiplier: 200, xp_bonus: 500 },
  };

  return tiers[rarity] || tiers.Common;
}

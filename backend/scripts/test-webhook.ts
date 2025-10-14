/**
 * Webhook Testing Utility
 * Simulate blockchain events and send to webhook endpoint
 *
 * Usage:
 *   npx ts-node scripts/test-webhook.ts
 */

import { generateHmacSignature } from "../lib/webhook-security";

const WEBHOOK_URL = process.env.WEBHOOK_URL || "http://localhost:3000/api/webhooks/events";
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || "test-secret-key";

interface TestEvent {
  user: string;
  xpAmount: number;
  action: "STAKE" | "WITHDRAW" | "CLAIM" | "NFT_MINT";
  txHash: string;
  blockNumber: number;
  contractAddress: string;
}

/**
 * Generate test XPEvent payload
 */
function generateTestEvent(): TestEvent {
  const actions: Array<"STAKE" | "WITHDRAW" | "CLAIM" | "NFT_MINT"> = [
    "STAKE",
    "WITHDRAW",
    "CLAIM",
    "NFT_MINT",
  ];

  return {
    user: "0x" + "a".repeat(40), // Test wallet
    xpAmount: Math.floor(Math.random() * 1000) + 10,
    action: actions[Math.floor(Math.random() * actions.length)],
    txHash: "0x" + Math.random().toString(16).slice(2).padEnd(64, "0"),
    blockNumber: Math.floor(Math.random() * 1000000) + 1000000,
    contractAddress: "0x" + "b".repeat(40),
  };
}

/**
 * Send webhook request
 */
async function sendWebhook(event: TestEvent) {
  const payload = JSON.stringify(event);
  const signature = generateHmacSignature(payload, WEBHOOK_SECRET);

  console.log("\n📤 Sending webhook...");
  console.log("Event:", event);
  console.log("Signature:", signature.slice(0, 16) + "...");

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Signature": signature,
      },
      body: payload,
    });

    const result = await response.json();

    console.log("\n✅ Response:", response.status);
    console.log("Body:", result);

    return result;
  } catch (error) {
    console.error("\n❌ Error:", error);
    throw error;
  }
}

/**
 * Run test suite
 */
async function runTests() {
  console.log("🧪 Webhook Test Suite");
  console.log("====================");
  console.log("Endpoint:", WEBHOOK_URL);
  console.log("Secret:", WEBHOOK_SECRET.slice(0, 8) + "...");

  // Test 1: Single STAKE event
  console.log("\n\n--- Test 1: STAKE Event ---");
  await sendWebhook({
    user: "0x1234567890123456789012345678901234567890",
    xpAmount: 100,
    action: "STAKE",
    txHash: "0xtest1" + "0".repeat(59),
    blockNumber: 1000000,
    contractAddress: "0xfarmcore" + "0".repeat(32),
  });

  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Test 2: CLAIM event (same user)
  console.log("\n\n--- Test 2: CLAIM Event (Same User) ---");
  await sendWebhook({
    user: "0x1234567890123456789012345678901234567890",
    xpAmount: 50,
    action: "CLAIM",
    txHash: "0xtest2" + "0".repeat(59),
    blockNumber: 1000001,
    contractAddress: "0xfarmcore" + "0".repeat(32),
  });

  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Test 3: NFT_MINT event
  console.log("\n\n--- Test 3: NFT_MINT Event ---");
  await sendWebhook({
    user: "0x1234567890123456789012345678901234567890",
    xpAmount: 500,
    action: "NFT_MINT",
    txHash: "0xtest3" + "0".repeat(59),
    blockNumber: 1000002,
    contractAddress: "0xboostnft" + "0".repeat(32),
  });

  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Test 4: Duplicate tx_hash (should be ignored)
  console.log("\n\n--- Test 4: Duplicate TX (Idempotency Check) ---");
  await sendWebhook({
    user: "0x1234567890123456789012345678901234567890",
    xpAmount: 100,
    action: "STAKE",
    txHash: "0xtest1" + "0".repeat(59), // Same as Test 1
    blockNumber: 1000000,
    contractAddress: "0xfarmcore" + "0".repeat(32),
  });

  await new Promise((resolve) => setTimeout(resolve, 1000));

  // Test 5: Different user (should trigger badge)
  console.log("\n\n--- Test 5: New User with Threshold XP ---");
  await sendWebhook({
    user: "0x9999999999999999999999999999999999999999",
    xpAmount: 600, // Should trigger multiple badges
    action: "STAKE",
    txHash: "0xtest5" + "0".repeat(59),
    blockNumber: 1000003,
    contractAddress: "0xfarmcore" + "0".repeat(32),
  });

  console.log("\n\n✅ All tests completed!");
  console.log("\nNext steps:");
  console.log("1. Check Supabase xp_log table for inserted events");
  console.log("2. Check users table for aggregated XP");
  console.log("3. Check badges table for auto-awarded badges");
}

// Run if executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

export { generateTestEvent, sendWebhook };

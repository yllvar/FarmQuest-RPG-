/**
 * Webhook Handler for Blockchain Events
 * DO NOT over-engineer. Write to xp_log and return 200 quickly. Let DB triggers handle aggregation.
 *
 * This endpoint receives XPEvent emissions from smart contracts via:
 * - Alchemy Notify
 * - QuickNode Functions
 * - Custom webhook providers
 *
 * Flow:
 * 1. Verify webhook signature (HMAC)
 * 2. Parse XPEvent from payload
 * 3. Insert into xp_log (idempotent via tx_hash uniqueness)
 * 4. Return 200 immediately
 * 5. DB trigger auto-updates users.total_xp
 * 6. DB trigger auto-awards badges
 */

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import {
  verifyHmacSignature,
  verifyAlchemySignature,
  verifyQuickNodeSignature,
} from "@/lib/webhook-security";

// Types for webhook payloads
interface XPEventLog {
  user: string;
  xpAmount: string | number;
  action: "STAKE" | "WITHDRAW" | "CLAIM" | "NFT_MINT";
}

interface GenericWebhookPayload {
  event: {
    transaction: {
      hash: string;
      blockNumber?: number | string;
    };
    log: {
      address: string; // Contract address
      topics: string[];
      data: string;
    };
  };
}

interface AlchemyWebhookPayload {
  webhookId: string;
  id: string;
  createdAt: string;
  type: "ADDRESS_ACTIVITY";
  event: {
    network: string;
    activity: Array<{
      hash: string;
      blockNum: string;
      fromAddress: string;
      toAddress: string;
      log: {
        address: string;
        topics: string[];
        data: string;
      };
    }>;
  };
}

/**
 * POST /api/webhooks/events
 * Receives blockchain event webhooks
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // 1. Read raw body for signature verification
    const rawBody = await request.text();

    if (!rawBody) {
      return NextResponse.json({ error: "Empty request body" }, { status: 400 });
    }

    // 2. Verify webhook signature
    const signatureHeader =
      request.headers.get("x-webhook-signature") ||
      request.headers.get("x-alchemy-signature") ||
      request.headers.get("x-qn-signature");

    const isVerified = await verifyWebhookSignature(rawBody, signatureHeader, request.headers);

    if (!isVerified) {
      console.error("[Webhook] Signature verification failed");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    // 3. Parse payload
    const payload = JSON.parse(rawBody);

    // 4. Extract XP events from payload
    const xpEvents = await extractXPEvents(payload);

    if (xpEvents.length === 0) {
      return NextResponse.json({ message: "No XP events found in payload" }, { status: 200 });
    }

    // 5. Insert events into xp_log (idempotent via tx_hash uniqueness)
    const results = await Promise.allSettled(xpEvents.map((event) => insertXPLog(event)));

    const successCount = results.filter((r) => r.status === "fulfilled").length;
    const failCount = results.filter((r) => r.status === "rejected").length;

    const duration = Date.now() - startTime;

    console.log(
      `[Webhook] Processed ${xpEvents.length} events in ${duration}ms (✓${successCount} ✗${failCount})`
    );

    // 6. Return success quickly (triggers run async in DB)
    return NextResponse.json(
      {
        success: true,
        processed: successCount,
        failed: failCount,
        duration_ms: duration,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Webhook] Error processing webhook:", error);

    // Return 200 even on error to prevent webhook retry storms
    // Log error for manual review
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 200 }
    );
  }
}

/**
 * Verify webhook signature based on provider
 */
async function verifyWebhookSignature(
  rawBody: string,
  signature: string | null,
  headers: Headers
): Promise<boolean> {
  // Skip verification in development (optional)
  if (process.env.NODE_ENV === "development" && process.env.SKIP_WEBHOOK_VERIFICATION === "true") {
    console.warn("[Webhook] SKIPPING signature verification (development mode)");
    return true;
  }

  if (!signature) {
    console.error("[Webhook] No signature header found");
    return false;
  }

  // Check for Alchemy webhook
  if (headers.get("x-alchemy-signature")) {
    const signingKey = process.env.ALCHEMY_WEBHOOK_SIGNING_KEY;
    if (signingKey) {
      return verifyAlchemySignature(rawBody, signature, signingKey);
    }
  }

  // Check for QuickNode webhook
  if (headers.get("x-qn-signature")) {
    const signingKey = process.env.QUICKNODE_WEBHOOK_SIGNING_KEY;
    if (signingKey) {
      return verifyQuickNodeSignature(rawBody, signature, signingKey);
    }
  }

  // Default: Generic HMAC verification
  const webhookSecret = process.env.WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("[Webhook] No WEBHOOK_SECRET configured");
    return false;
  }

  return verifyHmacSignature(rawBody, signature, webhookSecret);
}

/**
 * Extract XP events from various webhook payload formats
 */
async function extractXPEvents(payload: any): Promise<
  Array<{
    wallet_address: string;
    action: string;
    xp_amount: number;
    tx_hash: string;
    block_number: number | null;
    contract_address: string | null;
  }>
> {
  const events: Array<any> = [];

  // Handle Alchemy format
  if (payload.type === "ADDRESS_ACTIVITY" && payload.event?.activity) {
    for (const activity of payload.event.activity) {
      const parsed = parseXPEventFromLog(activity.log, activity.hash, activity.blockNum);
      if (parsed) {
        events.push(parsed);
      }
    }
  }
  // Handle generic format
  else if (payload.event?.log) {
    const parsed = parseXPEventFromLog(
      payload.event.log,
      payload.event.transaction.hash,
      payload.event.transaction.blockNumber
    );
    if (parsed) {
      events.push(parsed);
    }
  }
  // Handle direct XPEvent format (for testing)
  else if (payload.user && payload.xpAmount && payload.action) {
    events.push({
      wallet_address: payload.user.toLowerCase(),
      action: payload.action,
      xp_amount: parseInt(payload.xpAmount.toString()),
      tx_hash: payload.txHash || `test-${Date.now()}`,
      block_number: payload.blockNumber || null,
      contract_address: payload.contractAddress?.toLowerCase() || null,
    });
  }

  return events;
}

/**
 * Parse XPEvent from Ethereum log
 * Event signature: XPEvent(address indexed user, uint256 xpAmount, string action)
 */
function parseXPEventFromLog(
  log: any,
  txHash: string,
  blockNumber?: string | number
): {
  wallet_address: string;
  action: string;
  xp_amount: number;
  tx_hash: string;
  block_number: number | null;
  contract_address: string | null;
} | null {
  try {
    // XPEvent signature hash
    const XP_EVENT_TOPIC = "0x..."; // TODO: Replace with actual keccak256("XPEvent(address,uint256,string)")

    if (!log.topics || log.topics[0] !== XP_EVENT_TOPIC) {
      return null; // Not an XPEvent
    }

    // Parse topics (indexed parameters)
    const userAddress = "0x" + log.topics[1].slice(26); // Extract address from topic

    // Parse data (non-indexed parameters)
    // TODO: Implement proper ABI decoding for xpAmount and action
    // For now, this is a placeholder. Use ethers.js AbiCoder in production.

    // Simplified parsing (replace with proper ABI decoding)
    const xpAmount = 100; // Placeholder
    const action = "STAKE"; // Placeholder

    return {
      wallet_address: userAddress.toLowerCase(),
      action: action,
      xp_amount: xpAmount,
      tx_hash: txHash.toLowerCase(),
      block_number: blockNumber ? parseInt(blockNumber.toString()) : null,
      contract_address: log.address?.toLowerCase() || null,
    };
  } catch (error) {
    console.error("[Webhook] Error parsing log:", error);
    return null;
  }
}

/**
 * Insert XP log into database (idempotent)
 */
async function insertXPLog(event: {
  wallet_address: string;
  action: string;
  xp_amount: number;
  tx_hash: string;
  block_number: number | null;
  contract_address: string | null;
}): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from("xp_log")
    .insert({
      wallet_address: event.wallet_address,
      action: event.action,
      xp_amount: event.xp_amount,
      tx_hash: event.tx_hash,
      block_number: event.block_number,
      contract_address: event.contract_address,
    })
    .select()
    .single();

  if (error) {
    // Ignore duplicate tx_hash errors (idempotency)
    if (error.code === "23505") {
      console.log(`[Webhook] Duplicate tx_hash ignored: ${event.tx_hash}`);
      return;
    }

    console.error("[Webhook] Error inserting XP log:", error);
    throw error;
  }

  console.log(
    `[Webhook] Inserted XP log: ${event.wallet_address} +${event.xp_amount} XP (${event.action})`
  );
}

/**
 * GET handler - Health check
 */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "webhook-handler",
    timestamp: new Date().toISOString(),
  });
}

/**
 * Webhook Security Utilities
 * DO NOT over-engineer. Simple HMAC verification for webhook authenticity.
 */

import crypto from "crypto";

/**
 * Verify HMAC signature from webhook payload
 * @param payload - Raw request body as string
 * @param signature - Signature from webhook header
 * @param secret - Shared secret key
 * @returns true if signature is valid
 */
export function verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
  if (!signature || !secret) {
    return false;
  }

  // Compute HMAC-SHA256
  const expectedSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");

  // Constant-time comparison to prevent timing attacks
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));
}

/**
 * Verify Alchemy webhook signature (specific format)
 * Alchemy sends signature as: X-Alchemy-Signature
 */
export function verifyAlchemySignature(
  payload: string,
  signature: string,
  signingKey: string
): boolean {
  if (!signature || !signingKey) {
    return false;
  }

  const expectedSignature = crypto.createHmac("sha256", signingKey).update(payload).digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(signature.toLowerCase()),
    Buffer.from(expectedSignature.toLowerCase())
  );
}

/**
 * Verify QuickNode webhook signature
 * QuickNode sends signature as: X-QN-Signature
 */
export function verifyQuickNodeSignature(
  payload: string,
  signature: string,
  signingKey: string
): boolean {
  if (!signature || !signingKey) {
    return false;
  }

  const expectedSignature = crypto.createHmac("sha256", signingKey).update(payload).digest("hex");

  return signature === expectedSignature;
}

/**
 * Generate HMAC signature for testing
 */
export function generateHmacSignature(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

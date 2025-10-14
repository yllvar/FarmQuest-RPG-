/**
 * Badge Image Regeneration API (Admin Only)
 * DO NOT over-engineer: Simple admin endpoint for regenerating OG badge images
 *
 * This endpoint regenerates badge images (e.g., for social sharing)
 * Protected by ADMIN_SECRET environment variable
 */

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

/**
 * Verify admin secret from request
 */
function verifyAdminSecret(request: NextRequest): boolean {
  const adminSecret = process.env.ADMIN_SECRET;

  if (!adminSecret) {
    console.error("[Admin] ADMIN_SECRET not configured");
    return false;
  }

  // Check Authorization header
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    return token === adminSecret;
  }

  // Check X-Admin-Secret header (fallback)
  const secretHeader = request.headers.get("x-admin-secret");
  if (secretHeader) {
    return secretHeader === adminSecret;
  }

  return false;
}

/**
 * Generate OG image URL for badge
 * In production, this would call an image generation service
 * For now, returns a placeholder or Vercel OG Image API URL
 */
function generateBadgeImageUrl(badgeName: string, xpThreshold: number): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://your-app.vercel.app";

  // Example using Vercel OG Image API
  // https://vercel.com/docs/concepts/functions/edge-functions/og-image-generation
  const params = new URLSearchParams({
    badge: badgeName,
    xp: xpThreshold.toString(),
  });

  return `${baseUrl}/api/og/badge?${params.toString()}`;
}

/**
 * POST /api/badges/regen
 * Regenerate badge images for all badges
 *
 * Request Headers:
 *   Authorization: Bearer {ADMIN_SECRET}
 *   or
 *   X-Admin-Secret: {ADMIN_SECRET}
 *
 * Request Body (optional):
 *   { wallet_address?: string } - Regenerate for specific user only
 */
export async function POST(request: NextRequest) {
  // Verify admin secret
  if (!verifyAdminSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { wallet_address } = body;

    // Fetch badges to regenerate
    let query = supabaseAdmin.from("badges").select("id, wallet_address, badge_name, xp_threshold");

    if (wallet_address) {
      if (!/^0x[a-f0-9]{40}$/i.test(wallet_address)) {
        return NextResponse.json({ error: "Invalid wallet address format" }, { status: 400 });
      }
      query = query.eq("wallet_address", wallet_address.toLowerCase());
    }

    const { data: badges, error: fetchError } = await query;

    if (fetchError) throw fetchError;

    if (!badges || badges.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No badges found to regenerate",
        regenerated: 0,
      });
    }

    // Regenerate image URLs for each badge
    const updates = badges.map(async (badge) => {
      const imageUrl = generateBadgeImageUrl(badge.badge_name, badge.xp_threshold || 0);

      const { error } = await supabaseAdmin
        .from("badges")
        .update({ image_url: imageUrl })
        .eq("id", badge.id);

      if (error) {
        console.error(`[Admin] Error updating badge ${badge.id}:`, error);
        return { id: badge.id, success: false, error: error.message };
      }

      return { id: badge.id, success: true, image_url: imageUrl };
    });

    const results = await Promise.all(updates);
    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    console.log(`[Admin] Badge regeneration: ${successful} successful, ${failed} failed`);

    return NextResponse.json({
      success: true,
      message: `Regenerated ${successful} badge images`,
      regenerated: successful,
      failed: failed,
      results: results,
    });
  } catch (error) {
    console.error("[Admin] Error regenerating badges:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/**
 * GET /api/badges/regen
 * Health check for admin endpoint
 */
export async function GET(request: NextRequest) {
  // Verify admin secret
  if (!verifyAdminSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    status: "ok",
    service: "badge-regeneration",
    admin: true,
  });
}

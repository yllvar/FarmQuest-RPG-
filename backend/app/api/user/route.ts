/**
 * User API - Fetch and update user profile
 * DO NOT over-engineer: return only needed data for UI; heavy processing should be performed by DB or background jobs.
 */

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { checkRateLimit, getIdentifier, addRateLimitHeaders } from "@/lib/rate-limit";
import { handleConditionalGet } from "@/lib/cache-utils";

/**
 * GET /api/user?wallet=0x...
 * Fetch comprehensive user profile with NFTs and badges
 */
export async function GET(request: NextRequest) {
  // Rate limiting
  const identifier = getIdentifier(request);
  const rateLimit = checkRateLimit(identifier, {
    maxRequests: 60,
    windowMs: 60000,
  });

  if (!rateLimit.allowed) {
    const headers = new Headers();
    addRateLimitHeaders(headers, rateLimit);
    return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
      status: 429,
      headers: {
        ...Object.fromEntries(headers),
        "Content-Type": "application/json",
      },
    });
  }

  const searchParams = request.nextUrl.searchParams;
  const walletAddress = searchParams.get("wallet")?.toLowerCase();

  if (!walletAddress) {
    return NextResponse.json({ error: "Missing wallet parameter" }, { status: 400 });
  }

  // Validate wallet format (basic check)
  if (!/^0x[a-f0-9]{40}$/i.test(walletAddress)) {
    return NextResponse.json({ error: "Invalid wallet address format" }, { status: 400 });
  }

  try {
    // Fetch user profile with aggregated data
    const { data: userData, error: userError } = await supabaseAdmin.rpc("get_user_by_wallet", {
      p_wallet_address: walletAddress,
    });

    if (userError) throw userError;

    if (!userData || userData.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Fetch user's NFTs
    const { data: nfts, error: nftError } = await supabaseAdmin
      .from("nfts")
      .select("token_id, rarity, multiplier, metadata_uri, minted_at")
      .eq("owner_address", walletAddress)
      .order("minted_at", { ascending: false });

    if (nftError) throw nftError;

    // Fetch user's badges
    const { data: badges, error: badgeError } = await supabaseAdmin
      .from("badges")
      .select("badge_name, badge_description, image_url, earned_at, xp_threshold")
      .eq("wallet_address", walletAddress)
      .order("earned_at", { ascending: false });

    if (badgeError) throw badgeError;

    // Fetch recent activity (last 10 XP events)
    const { data: recentActivity, error: activityError } = await supabaseAdmin
      .from("xp_log")
      .select("action, xp_amount, timestamp, tx_hash")
      .eq("wallet_address", walletAddress)
      .order("timestamp", { ascending: false })
      .limit(10);

    if (activityError) throw activityError;

    const responseData = {
      ...userData[0],
      nfts: nfts || [],
      badges: badges || [],
      recent_activity: recentActivity || [],
    };

    // Add caching headers
    const response = handleConditionalGet(request, responseData, {
      maxAge: 10, // 10 seconds browser cache (user data changes frequently)
      sMaxAge: 30, // 30 seconds CDN cache
      staleWhileRevalidate: 15,
    });

    addRateLimitHeaders(response.headers, rateLimit);

    return response;
  } catch (error) {
    console.error("[API] Error fetching user:", error);

    // Graceful fallback
    return NextResponse.json(
      {
        error: true,
        message: "Service temporarily unavailable",
      },
      { status: 503 }
    );
  }
}

/**
 * POST /api/user
 * Create or update user profile (username only)
 */
export async function POST(request: NextRequest) {
  // Rate limiting (stricter for mutations)
  const identifier = getIdentifier(request);
  const rateLimit = checkRateLimit(identifier, {
    maxRequests: 10, // 10 updates per minute
    windowMs: 60000,
  });

  if (!rateLimit.allowed) {
    const headers = new Headers();
    addRateLimitHeaders(headers, rateLimit);
    return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
      status: 429,
      headers: {
        ...Object.fromEntries(headers),
        "Content-Type": "application/json",
      },
    });
  }

  try {
    const body = await request.json();
    const { wallet_address, username } = body;

    if (!wallet_address) {
      return NextResponse.json({ error: "Missing wallet_address" }, { status: 400 });
    }

    // Validate wallet format
    if (!/^0x[a-f0-9]{40}$/i.test(wallet_address)) {
      return NextResponse.json({ error: "Invalid wallet address format" }, { status: 400 });
    }

    // Validate username (optional)
    if (username !== undefined && username !== null) {
      if (typeof username !== "string" || username.length > 50) {
        return NextResponse.json(
          { error: "Username must be a string with max 50 characters" },
          { status: 400 }
        );
      }

      // Basic sanitization
      const sanitizedUsername = username.trim();
      if (sanitizedUsername.length === 0) {
        return NextResponse.json({ error: "Username cannot be empty" }, { status: 400 });
      }
    }

    // Upsert user
    const { data, error } = await supabaseAdmin
      .from("users")
      .upsert(
        {
          wallet_address: wallet_address.toLowerCase(),
          username: username?.trim() || null,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "wallet_address",
        }
      )
      .select()
      .single();

    if (error) throw error;

    const response = NextResponse.json(data);
    addRateLimitHeaders(response.headers, rateLimit);

    return response;
  } catch (error) {
    console.error("[API] Error upserting user:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

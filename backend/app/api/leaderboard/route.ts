/**
 * Leaderboard API
 * DO NOT over-engineer: return only needed data for UI; heavy processing should be performed by DB or background jobs.
 */

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { checkRateLimit, getIdentifier, addRateLimitHeaders } from "@/lib/rate-limit";
import { handleConditionalGet } from "@/lib/cache-utils";

// Simple in-memory cache (use Redis in production)
let cachedLeaderboard: any = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 30000; // 30 seconds

/**
 * GET /api/leaderboard?limit=10&page=1
 * Fetch top users from leaderboard view with pagination
 */
export async function GET(request: NextRequest) {
  // Rate limiting
  const identifier = getIdentifier(request);
  const rateLimit = checkRateLimit(identifier, {
    maxRequests: 30, // 30 requests per minute for leaderboard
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
    const searchParams = request.nextUrl.searchParams;
    const limit = Math.min(parseInt(searchParams.get("limit") || "10"), 100);
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);
    const offset = (page - 1) * limit;

    // Check cache
    const now = Date.now();
    const useCached = cachedLeaderboard && now - cacheTimestamp < CACHE_TTL_MS;

    let data;
    let total = 0;

    if (useCached) {
      data = cachedLeaderboard.slice(offset, offset + limit);
      total = cachedLeaderboard.length;
    } else {
      // Query leaderboard view
      const {
        data: leaderboardData,
        error,
        count,
      } = await supabaseAdmin
        .from("leaderboard_view")
        .select("*", { count: "exact" })
        .range(offset, offset + limit - 1);

      if (error) throw error;

      // Update cache (only cache first page for efficiency)
      if (page === 1) {
        cachedLeaderboard = leaderboardData;
        cacheTimestamp = now;
      }

      data = leaderboardData;
      total = count || 0;
    }

    const responseData = {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      cached: useCached,
      cache_age_ms: useCached ? now - cacheTimestamp : 0,
    };

    // Add rate limit headers
    const response = handleConditionalGet(request, responseData, {
      maxAge: 30, // 30 seconds browser cache
      sMaxAge: 60, // 1 minute CDN cache
      staleWhileRevalidate: 30,
    });

    addRateLimitHeaders(response.headers, rateLimit);

    return response;
  } catch (error) {
    console.error("[API] Error fetching leaderboard:", error);

    // Graceful fallback: return empty array with error flag
    const fallbackData = {
      data: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      cached: false,
      error: true,
      message: "Service temporarily unavailable",
    };

    return NextResponse.json(fallbackData, { status: 503 });
  }
}

/**
 * NFT API - Fetch NFTs with metadata
 * DO NOT over-engineer: return only needed data for UI; heavy processing should be performed by DB or background jobs.
 */

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { checkRateLimit, getIdentifier, addRateLimitHeaders } from "@/lib/rate-limit";
import { handleConditionalGet } from "@/lib/cache-utils";

/**
 * GET /api/nfts?owner=0x...&limit=50
 * Fetch NFTs owned by address, or all NFTs if no owner specified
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
  const ownerAddress = searchParams.get("owner")?.toLowerCase();
  const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
  const rarity = searchParams.get("rarity"); // Optional filter

  try {
    let query = supabaseAdmin
      .from("nfts")
      .select("*")
      .order("minted_at", { ascending: false })
      .limit(limit);

    // Filter by owner if specified
    if (ownerAddress) {
      if (!/^0x[a-f0-9]{40}$/i.test(ownerAddress)) {
        return NextResponse.json({ error: "Invalid owner address format" }, { status: 400 });
      }
      query = query.eq("owner_address", ownerAddress);
    }

    // Filter by rarity if specified
    if (rarity) {
      const validRarities = ["Common", "Rare", "Epic", "Legendary"];
      if (!validRarities.includes(rarity)) {
        return NextResponse.json(
          { error: "Invalid rarity. Must be one of: Common, Rare, Epic, Legendary" },
          { status: 400 }
        );
      }
      query = query.eq("rarity", rarity);
    }

    const { data, error } = await query;

    if (error) throw error;

    // Group by rarity for summary
    const summary = {
      total: data?.length || 0,
      by_rarity: {
        Common: 0,
        Rare: 0,
        Epic: 0,
        Legendary: 0,
      },
      avg_multiplier: 0,
    };

    if (data && data.length > 0) {
      data.forEach((nft) => {
        if (nft.rarity in summary.by_rarity) {
          summary.by_rarity[nft.rarity as keyof typeof summary.by_rarity]++;
        }
      });
      summary.avg_multiplier =
        data.reduce((sum, nft) => sum + parseFloat(nft.multiplier || "1.0"), 0) / data.length;
    }

    const responseData = {
      data: data || [],
      summary,
    };

    // Add caching headers
    const response = handleConditionalGet(request, responseData, {
      maxAge: 30, // 30 seconds browser cache
      sMaxAge: 60, // 1 minute CDN cache
      staleWhileRevalidate: 30,
    });

    addRateLimitHeaders(response.headers, rateLimit);

    return response;
  } catch (error) {
    console.error("[API] Error fetching NFTs:", error);

    // Graceful fallback
    return NextResponse.json(
      {
        data: [],
        summary: { total: 0, by_rarity: {}, avg_multiplier: 0 },
        error: true,
        message: "Service temporarily unavailable",
      },
      { status: 503 }
    );
  }
}

/**
 * POST /api/nfts
 * Insert NFT record (called after on-chain mint by backend)
 */
export async function POST(request: NextRequest) {
  // Rate limiting (stricter for mutations)
  const identifier = getIdentifier(request);
  const rateLimit = checkRateLimit(identifier, {
    maxRequests: 20,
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
    const { token_id, owner_address, rarity, multiplier, metadata_uri, contract_address } = body;

    // Validation
    if (!token_id || !owner_address || !contract_address) {
      return NextResponse.json(
        { error: "Missing required fields: token_id, owner_address, contract_address" },
        { status: 400 }
      );
    }

    if (!/^0x[a-f0-9]{40}$/i.test(owner_address)) {
      return NextResponse.json({ error: "Invalid owner_address format" }, { status: 400 });
    }

    if (!/^0x[a-f0-9]{40}$/i.test(contract_address)) {
      return NextResponse.json({ error: "Invalid contract_address format" }, { status: 400 });
    }

    const validRarities = ["Common", "Rare", "Epic", "Legendary"];
    const finalRarity = rarity || "Common";
    if (!validRarities.includes(finalRarity)) {
      return NextResponse.json(
        { error: "Invalid rarity. Must be one of: Common, Rare, Epic, Legendary" },
        { status: 400 }
      );
    }

    // Upsert NFT record
    const { data, error } = await supabaseAdmin
      .from("nfts")
      .upsert(
        {
          token_id,
          owner_address: owner_address.toLowerCase(),
          rarity: finalRarity,
          multiplier: multiplier || 1.2,
          metadata_uri: metadata_uri || "",
          contract_address: contract_address.toLowerCase(),
        },
        {
          onConflict: "token_id",
        }
      )
      .select()
      .single();

    if (error) throw error;

    const response = NextResponse.json(data, { status: 201 });
    addRateLimitHeaders(response.headers, rateLimit);

    return response;
  } catch (error) {
    console.error("[API] Error inserting NFT:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

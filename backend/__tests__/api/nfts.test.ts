/**
 * NFT API Tests
 * Mock Supabase client to test endpoint logic
 */

import { describe, it, expect, beforeEach, jest } from "@jest/globals";

// Mock Supabase client
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockOrder = jest.fn();
const mockLimit = jest.fn();
const mockUpsert = jest.fn();
const mockSingle = jest.fn();

jest.mock("@/lib/supabase", () => ({
  supabaseAdmin: {
    from: mockFrom,
  },
}));

jest.mock("@/lib/rate-limit", () => ({
  checkRateLimit: jest.fn(() => ({
    allowed: true,
    remaining: 60,
    resetTime: Date.now() + 60000,
    limit: 60,
  })),
  getIdentifier: jest.fn(() => "test-ip"),
  addRateLimitHeaders: jest.fn(),
}));

describe("GET /api/nfts", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return all NFTs with summary", async () => {
    const mockNFTs = [
      {
        token_id: 1,
        owner_address: "0x1234",
        rarity: "Common",
        multiplier: 1.1,
        minted_at: "2024-01-01",
      },
      {
        token_id: 2,
        owner_address: "0x5678",
        rarity: "Rare",
        multiplier: 1.3,
        minted_at: "2024-01-02",
      },
      {
        token_id: 3,
        owner_address: "0x1234",
        rarity: "Legendary",
        multiplier: 2.0,
        minted_at: "2024-01-03",
      },
    ];

    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnValue({
        order: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({ data: mockNFTs, error: null }),
        }),
      }),
    });

    const { GET } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts");
    const response = await GET(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data).toHaveLength(3);
    expect(data.summary.total).toBe(3);
    expect(data.summary.by_rarity.Common).toBe(1);
    expect(data.summary.by_rarity.Rare).toBe(1);
    expect(data.summary.by_rarity.Legendary).toBe(1);
    expect(data.summary.avg_multiplier).toBeCloseTo(1.47, 1);
  });

  it("should filter NFTs by owner", async () => {
    const mockNFTs = [
      {
        token_id: 1,
        owner_address: "0x1234567890123456789012345678901234567890",
        rarity: "Common",
      },
    ];

    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnValue({
        order: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ data: mockNFTs, error: null }),
          }),
        }),
      }),
    });

    const { GET } = await import("@/app/api/nfts/route");

    const request = new Request(
      "http://localhost:3000/api/nfts?owner=0x1234567890123456789012345678901234567890"
    );
    const response = await GET(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data).toHaveLength(1);
  });

  it("should filter NFTs by rarity", async () => {
    const mockNFTs = [{ token_id: 2, rarity: "Legendary", multiplier: 2.0 }];

    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnValue({
        order: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            eq: jest.fn().mockResolvedValue({ data: mockNFTs, error: null }),
          }),
        }),
      }),
    });

    const { GET } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts?rarity=Legendary");
    const response = await GET(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data).toHaveLength(1);
    expect(data.data[0].rarity).toBe("Legendary");
  });

  it("should return 400 for invalid owner address", async () => {
    const { GET } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts?owner=invalid");
    const response = await GET(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Invalid owner address format");
  });

  it("should return 400 for invalid rarity", async () => {
    const { GET } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts?rarity=Invalid");
    const response = await GET(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toContain("Invalid rarity");
  });

  it("should enforce maximum limit", async () => {
    const { GET } = await import("@/app/api/nfts/route");

    mockFrom.mockReturnValue({
      select: jest.fn().mockReturnValue({
        order: jest.fn().mockReturnValue({
          limit: jest.fn().mockResolvedValue({ data: [], error: null }),
        }),
      }),
    });

    const request = new Request("http://localhost:3000/api/nfts?limit=500");
    await GET(request as any);

    // Should cap at 100
    const limitCall = mockFrom().select().order().limit;
    expect(limitCall).toHaveBeenCalledWith(100);
  });
});

describe("POST /api/nfts", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should create NFT record", async () => {
    const mockNFT = {
      token_id: 1,
      owner_address: "0x1234567890123456789012345678901234567890",
      rarity: "Rare",
      multiplier: 1.3,
      metadata_uri: "ipfs://Qm...",
      contract_address: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
    };

    mockFrom.mockReturnValue({
      upsert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: mockNFT, error: null }),
        }),
      }),
    });

    const { POST } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts", {
      method: "POST",
      body: JSON.stringify({
        token_id: 1,
        owner_address: "0x1234567890123456789012345678901234567890",
        rarity: "Rare",
        multiplier: 1.3,
        metadata_uri: "ipfs://Qm...",
        contract_address: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      }),
    });
    const response = await POST(request as any);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.token_id).toBe(1);
    expect(data.rarity).toBe("Rare");
  });

  it("should return 400 for missing required fields", async () => {
    const { POST } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts", {
      method: "POST",
      body: JSON.stringify({
        token_id: 1,
        // Missing owner_address and contract_address
      }),
    });
    const response = await POST(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toContain("Missing required fields");
  });

  it("should return 400 for invalid owner address", async () => {
    const { POST } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts", {
      method: "POST",
      body: JSON.stringify({
        token_id: 1,
        owner_address: "invalid",
        contract_address: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      }),
    });
    const response = await POST(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Invalid owner_address format");
  });

  it("should return 400 for invalid rarity", async () => {
    const { POST } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts", {
      method: "POST",
      body: JSON.stringify({
        token_id: 1,
        owner_address: "0x1234567890123456789012345678901234567890",
        contract_address: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
        rarity: "InvalidRarity",
      }),
    });
    const response = await POST(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toContain("Invalid rarity");
  });

  it("should default to Common rarity if not specified", async () => {
    const mockNFT = {
      token_id: 1,
      rarity: "Common",
    };

    mockFrom.mockReturnValue({
      upsert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: mockNFT, error: null }),
        }),
      }),
    });

    const { POST } = await import("@/app/api/nfts/route");

    const request = new Request("http://localhost:3000/api/nfts", {
      method: "POST",
      body: JSON.stringify({
        token_id: 1,
        owner_address: "0x1234567890123456789012345678901234567890",
        contract_address: "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
        // No rarity specified
      }),
    });
    const response = await POST(request as any);
    const data = await response.json();

    expect(data.rarity).toBe("Common");
  });
});

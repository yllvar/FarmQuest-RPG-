/**
 * User API Tests
 * Mock Supabase client to test endpoint logic
 */

import { describe, it, expect, beforeEach, jest } from "@jest/globals";

// Mock Supabase client
const mockRpc = jest.fn();
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockOrder = jest.fn();
const mockLimit = jest.fn();
const mockUpsert = jest.fn();
const mockSingle = jest.fn();

jest.mock("@/lib/supabase", () => ({
  supabaseAdmin: {
    rpc: mockRpc,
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

describe("GET /api/user", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return user profile with NFTs and badges", async () => {
    const mockUser = {
      wallet_address: "0x1234567890123456789012345678901234567890",
      username: "TestUser",
      total_xp: 1500,
      level: 3,
      badge_count: 2,
      nft_count: 1,
      rank: 5,
    };

    const mockNFTs = [
      {
        token_id: 1,
        rarity: "Rare",
        multiplier: 1.3,
        metadata_uri: "ipfs://...",
        minted_at: "2024-01-01",
      },
    ];

    const mockBadges = [
      {
        badge_name: "First Steps",
        badge_description: "First XP",
        earned_at: "2024-01-01",
        xp_threshold: 10,
      },
    ];

    const mockActivity = [
      { action: "STAKE", xp_amount: 100, timestamp: "2024-01-01", tx_hash: "0xabc" },
    ];

    // Mock RPC call
    mockRpc.mockResolvedValueOnce({ data: [mockUser], error: null });

    // Mock NFTs query
    mockFrom.mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({ data: mockNFTs, error: null }),
        }),
      }),
    });

    // Mock badges query
    mockFrom.mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockResolvedValue({ data: mockBadges, error: null }),
        }),
      }),
    });

    // Mock activity query
    mockFrom.mockReturnValueOnce({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue({ data: mockActivity, error: null }),
          }),
        }),
      }),
    });

    const { GET } = await import("@/app/api/user/route");

    const request = new Request(
      "http://localhost:3000/api/user?wallet=0x1234567890123456789012345678901234567890"
    );
    const response = await GET(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.wallet_address).toBe("0x1234567890123456789012345678901234567890");
    expect(data.nfts).toHaveLength(1);
    expect(data.badges).toHaveLength(1);
    expect(data.recent_activity).toHaveLength(1);
  });

  it("should return 400 for missing wallet parameter", async () => {
    const { GET } = await import("@/app/api/user/route");

    const request = new Request("http://localhost:3000/api/user");
    const response = await GET(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Missing wallet parameter");
  });

  it("should return 400 for invalid wallet format", async () => {
    const { GET } = await import("@/app/api/user/route");

    const request = new Request("http://localhost:3000/api/user?wallet=invalid");
    const response = await GET(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Invalid wallet address format");
  });

  it("should return 404 for non-existent user", async () => {
    mockRpc.mockResolvedValueOnce({ data: [], error: null });

    const { GET } = await import("@/app/api/user/route");

    const request = new Request(
      "http://localhost:3000/api/user?wallet=0x1234567890123456789012345678901234567890"
    );
    const response = await GET(request as any);

    expect(response.status).toBe(404);
    const data = await response.json();
    expect(data.error).toBe("User not found");
  });
});

describe("POST /api/user", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should create or update user profile", async () => {
    const mockUser = {
      wallet_address: "0x1234567890123456789012345678901234567890",
      username: "NewUser",
      total_xp: 0,
      level: 0,
    };

    mockFrom.mockReturnValue({
      upsert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: mockUser, error: null }),
        }),
      }),
    });

    const { POST } = await import("@/app/api/user/route");

    const request = new Request("http://localhost:3000/api/user", {
      method: "POST",
      body: JSON.stringify({
        wallet_address: "0x1234567890123456789012345678901234567890",
        username: "NewUser",
      }),
    });
    const response = await POST(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.wallet_address).toBe("0x1234567890123456789012345678901234567890");
    expect(data.username).toBe("NewUser");
  });

  it("should return 400 for missing wallet_address", async () => {
    const { POST } = await import("@/app/api/user/route");

    const request = new Request("http://localhost:3000/api/user", {
      method: "POST",
      body: JSON.stringify({ username: "TestUser" }),
    });
    const response = await POST(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Missing wallet_address");
  });

  it("should return 400 for invalid wallet format", async () => {
    const { POST } = await import("@/app/api/user/route");

    const request = new Request("http://localhost:3000/api/user", {
      method: "POST",
      body: JSON.stringify({
        wallet_address: "invalid",
        username: "TestUser",
      }),
    });
    const response = await POST(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toBe("Invalid wallet address format");
  });

  it("should validate username length", async () => {
    const { POST } = await import("@/app/api/user/route");

    const request = new Request("http://localhost:3000/api/user", {
      method: "POST",
      body: JSON.stringify({
        wallet_address: "0x1234567890123456789012345678901234567890",
        username: "a".repeat(51), // 51 characters, exceeds limit
      }),
    });
    const response = await POST(request as any);

    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toContain("Username must be a string");
  });

  it("should trim whitespace from username", async () => {
    const mockUser = {
      wallet_address: "0x1234567890123456789012345678901234567890",
      username: "TrimmedUser",
    };

    mockFrom.mockReturnValue({
      upsert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({ data: mockUser, error: null }),
        }),
      }),
    });

    const { POST } = await import("@/app/api/user/route");

    const request = new Request("http://localhost:3000/api/user", {
      method: "POST",
      body: JSON.stringify({
        wallet_address: "0x1234567890123456789012345678901234567890",
        username: "  TrimmedUser  ",
      }),
    });
    const response = await POST(request as any);
    const data = await response.json();

    expect(data.username).toBe("TrimmedUser");
  });
});

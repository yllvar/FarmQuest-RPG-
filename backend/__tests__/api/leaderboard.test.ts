/**
 * Leaderboard API Tests
 * Mock Supabase client to test endpoint logic
 */

import { describe, it, expect, beforeEach, jest } from "@jest/globals";

// Mock Supabase client
const mockFrom = jest.fn();
const mockSelect = jest.fn();
const mockRange = jest.fn();
const mockEq = jest.fn();

jest.mock("@/lib/supabase", () => ({
  supabaseAdmin: {
    from: mockFrom,
  },
}));

// Mock rate limit (allow all requests in tests)
jest.mock("@/lib/rate-limit", () => ({
  checkRateLimit: jest.fn(() => ({
    allowed: true,
    remaining: 30,
    resetTime: Date.now() + 60000,
    limit: 30,
  })),
  getIdentifier: jest.fn(() => "test-ip"),
  addRateLimitHeaders: jest.fn(),
}));

describe("GET /api/leaderboard", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Setup default mock chain
    mockFrom.mockReturnValue({ select: mockSelect });
    mockSelect.mockReturnValue({ range: mockRange });
    mockRange.mockResolvedValue({
      data: [],
      error: null,
      count: 0,
    });
  });

  it("should return leaderboard data with pagination", async () => {
    const mockLeaderboard = [
      { wallet_address: "0x1234", username: "User1", total_xp: 1000, level: 3, rank: 1 },
      { wallet_address: "0x5678", username: "User2", total_xp: 500, level: 2, rank: 2 },
    ];

    mockRange.mockResolvedValueOnce({
      data: mockLeaderboard,
      error: null,
      count: 2,
    });

    // Import route handler dynamically to use mocks
    const { GET } = await import("@/app/api/leaderboard/route");

    const request = new Request("http://localhost:3000/api/leaderboard?limit=10&page=1");
    const response = await GET(request as any);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.data).toHaveLength(2);
    expect(data.pagination).toEqual({
      page: 1,
      limit: 10,
      total: 2,
      totalPages: 1,
    });
  });

  it("should enforce maximum limit of 100", async () => {
    const { GET } = await import("@/app/api/leaderboard/route");

    const request = new Request("http://localhost:3000/api/leaderboard?limit=500");
    await GET(request as any);

    // Check that range was called with max 100
    expect(mockRange).toHaveBeenCalledWith(0, 99);
  });

  it("should handle pagination correctly", async () => {
    const { GET } = await import("@/app/api/leaderboard/route");

    const request = new Request("http://localhost:3000/api/leaderboard?limit=10&page=3");
    await GET(request as any);

    // Page 3 with limit 10 = offset 20
    expect(mockRange).toHaveBeenCalledWith(20, 29);
  });

  it("should return cached data when cache is fresh", async () => {
    const mockLeaderboard = [{ wallet_address: "0x1234", total_xp: 1000, rank: 1 }];

    mockRange.mockResolvedValue({
      data: mockLeaderboard,
      error: null,
      count: 1,
    });

    const { GET } = await import("@/app/api/leaderboard/route");

    // First request - populates cache
    const request1 = new Request("http://localhost:3000/api/leaderboard");
    const response1 = await GET(request1 as any);
    const data1 = await response1.json();

    expect(data1.cached).toBe(false);

    // Second request immediately after - should use cache
    const request2 = new Request("http://localhost:3000/api/leaderboard");
    const response2 = await GET(request2 as any);
    const data2 = await response2.json();

    expect(data2.cached).toBe(true);
    expect(data2.cache_age_ms).toBeGreaterThan(0);
  });

  it("should return graceful fallback on database error", async () => {
    mockRange.mockResolvedValueOnce({
      data: null,
      error: { message: "Database connection failed" },
      count: 0,
    });

    const { GET } = await import("@/app/api/leaderboard/route");

    const request = new Request("http://localhost:3000/api/leaderboard");
    const response = await GET(request as any);
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toBe(true);
    expect(data.message).toBe("Service temporarily unavailable");
    expect(data.data).toEqual([]);
  });

  it("should include cache headers in response", async () => {
    const { GET } = await import("@/app/api/leaderboard/route");

    const request = new Request("http://localhost:3000/api/leaderboard");
    const response = await GET(request as any);

    expect(response.headers.has("cache-control")).toBe(true);
    expect(response.headers.has("etag")).toBe(true);
  });
});

describe("Rate Limiting", () => {
  it("should return 429 when rate limit exceeded", async () => {
    // Mock rate limit exceeded
    const { checkRateLimit } = await import("@/lib/rate-limit");
    (checkRateLimit as jest.Mock).mockReturnValueOnce({
      allowed: false,
      remaining: 0,
      resetTime: Date.now() + 60000,
      limit: 30,
    });

    const { GET } = await import("@/app/api/leaderboard/route");

    const request = new Request("http://localhost:3000/api/leaderboard");
    const response = await GET(request as any);

    expect(response.status).toBe(429);
    const data = await response.json();
    expect(data.error).toBe("Rate limit exceeded");
  });
});

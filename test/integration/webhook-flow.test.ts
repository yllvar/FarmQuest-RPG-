/**
 * Integration Test: Event → Webhook → Supabase
 * Simulates full flow from contract event to database update
 *
 * Prerequisites:
 * - Supabase local instance running OR use test credentials
 * - Backend API running on localhost:3000
 */

import { expect } from "chai";
import { ethers } from "hardhat";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
// Dynamic import for node-fetch (ES module compatibility)
const fetch = (...args: any[]) => import('node-fetch').then(({default: fetch}) => fetch(...args));
import crypto from "crypto";

// Test configuration
const SUPABASE_URL = process.env.TEST_SUPABASE_URL || "http://localhost:54321";
const SUPABASE_KEY = process.env.TEST_SUPABASE_KEY || "test-key";
const API_URL = process.env.TEST_API_URL || "http://localhost:3000/api";
const WEBHOOK_SECRET = process.env.TEST_WEBHOOK_SECRET || "test-webhook-secret";

describe("Integration: Contract → Webhook → Supabase", function () {
  let supabase: SupabaseClient;
  let farmCore: any;
  let stakeToken: any;
  let user: any;

  before(async function () {
    // Initialize Supabase client
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

    // Deploy contracts
    const [owner, testUser] = await ethers.getSigners();
    user = testUser;

    const MockERC20Factory = await ethers.getContractFactory("MockERC20");
    stakeToken = await MockERC20Factory.deploy("Stake Token", "STK", 18, ethers.parseEther("1000000"));
    const rewardToken = await MockERC20Factory.deploy("Reward Token", "RWD", 18, ethers.parseEther("1000000"));

    const FarmCoreFactory = await ethers.getContractFactory("FarmCore");
    farmCore = await FarmCoreFactory.deploy(await stakeToken.getAddress(), await rewardToken.getAddress(), owner.address);

    await stakeToken.mint(user.address, ethers.parseEther("1000"));

    // Clean test data
    await supabase.from("xp_log").delete().eq("wallet_address", user.address.toLowerCase());
    await supabase.from("users").delete().eq("wallet_address", user.address.toLowerCase());
  });

  /**
   * Generate HMAC signature for webhook
   */
  function generateSignature(payload: string): string {
    return crypto.createHmac("sha256", WEBHOOK_SECRET).update(payload).digest("hex");
  }

  /**
   * Send webhook to backend API
   */
  async function sendWebhook(eventData: any): Promise<any> {
    const payload = JSON.stringify(eventData);
    const signature = generateSignature(payload);

    const response = await fetch(`${API_URL}/webhooks/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Webhook-Signature": signature,
      },
      body: payload,
    });

    if (!response.ok) {
      throw new Error(`Webhook failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Wait for database update with timeout
   */
  async function waitForDatabaseUpdate(wallet: string, timeoutMs = 5000): Promise<any> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      const { data } = await supabase
        .from("users")
        .select("*")
        .eq("wallet_address", wallet.toLowerCase())
        .single();

      if (data) return data;

      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    throw new Error("Database update timeout");
  }

  describe("Stake Event Flow", function () {
    it("Should process stake event through full pipeline", async function () {
      this.timeout(10000); // Increase timeout for integration test

      // 1. Execute stake transaction
      await stakeToken.connect(user).approve(await farmCore.getAddress(), ethers.parseEther("100"));
      const tx = await farmCore.connect(user).stake(ethers.parseEther("100"));
      const receipt = await tx.wait();

      // 2. Extract XPEvent from transaction
      const xpEvent = receipt?.logs.find((log: any) => log.fragment?.name === "XPEvent");

      expect(xpEvent).to.not.be.undefined;

      // 3. Simulate webhook payload
      const webhookPayload = {
        user: user.address,
        xpAmount: 100,
        action: "STAKE",
        txHash: receipt?.hash,
        blockNumber: receipt?.blockNumber,
        contractAddress: await farmCore.getAddress(),
      };

      // 4. Send webhook to backend
      const webhookResponse = await sendWebhook(webhookPayload);
      expect(webhookResponse.success).to.be.true;

      // 5. Wait for database update
      const userData = await waitForDatabaseUpdate(user.address);

      // 6. Verify database state
      expect(userData.wallet_address).to.equal(user.address.toLowerCase());
      expect(parseInt(userData.total_xp)).to.equal(100);
      expect(userData.level).to.equal(1); // floor(sqrt(100 / 100)) = 1

      // 7. Verify xp_log entry
      const { data: xpLogs } = await supabase
        .from("xp_log")
        .select("*")
        .eq("tx_hash", receipt?.hash.toLowerCase());

      expect(xpLogs).to.have.lengthOf(1);
      expect(xpLogs![0].xp_amount).to.equal(100);
      expect(xpLogs![0].action).to.equal("STAKE");
    });
  });

  describe("Multiple Events Flow", function () {
    it("Should process multiple events and aggregate XP", async function () {
      this.timeout(15000);

      const events = [
        { amount: ethers.parseEther("50"), expectedXP: 50 },
        { amount: ethers.parseEther("75"), expectedXP: 75 },
        { amount: ethers.parseEther("25"), expectedXP: 25 },
      ];

      let totalXP = 100; // From previous test

      for (const event of events) {
        // Execute stake
        await stakeToken.connect(user).approve(await farmCore.getAddress(), event.amount);
        const tx = await farmCore.connect(user).stake(event.amount);
        const receipt = await tx.wait();

        // Send webhook
        await sendWebhook({
          user: user.address,
          xpAmount: event.expectedXP,
          action: "STAKE",
          txHash: receipt?.hash,
          blockNumber: receipt?.blockNumber,
          contractAddress: await farmCore.getAddress(),
        });

        totalXP += event.expectedXP;

        // Small delay between events
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      // Verify final XP
      const userData = await waitForDatabaseUpdate(user.address);
      expect(parseInt(userData.total_xp)).to.equal(totalXP);
    });
  });

  describe("Idempotency", function () {
    it("Should handle duplicate webhooks gracefully", async function () {
      this.timeout(10000);

      // Execute stake
      await stakeToken.connect(user).approve(await farmCore.getAddress(), ethers.parseEther("100"));
      const tx = await farmCore.connect(user).stake(ethers.parseEther("100"));
      const receipt = await tx.wait();

      const webhookPayload = {
        user: user.address,
        xpAmount: 100,
        action: "STAKE",
        txHash: receipt?.hash,
        blockNumber: receipt?.blockNumber,
        contractAddress: await farmCore.getAddress(),
      };

      // Send webhook first time
      await sendWebhook(webhookPayload);
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const xpBefore = await supabase
        .from("users")
        .select("total_xp")
        .eq("wallet_address", user.address.toLowerCase())
        .single();

      // Send same webhook again (duplicate)
      await sendWebhook(webhookPayload);
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const xpAfter = await supabase
        .from("users")
        .select("total_xp")
        .eq("wallet_address", user.address.toLowerCase())
        .single();

      // XP should not change (idempotent)
      expect(xpAfter.data?.total_xp).to.equal(xpBefore.data?.total_xp);
    });
  });

  describe("Badge Awarding", function () {
    it("Should auto-award badges when XP thresholds crossed", async function () {
      this.timeout(15000);

      // Clean user data
      await supabase.from("xp_log").delete().eq("wallet_address", user.address.toLowerCase());
      await supabase.from("users").delete().eq("wallet_address", user.address.toLowerCase());
      await supabase.from("badges").delete().eq("wallet_address", user.address.toLowerCase());

      // Stake enough to cross badge threshold (e.g., 100 XP for "First Steps")
      await stakeToken.connect(user).approve(await farmCore.getAddress(), ethers.parseEther("150"));
      const tx = await farmCore.connect(user).stake(ethers.parseEther("150"));
      const receipt = await tx.wait();

      await sendWebhook({
        user: user.address,
        xpAmount: 150,
        action: "STAKE",
        txHash: receipt?.hash,
        blockNumber: receipt?.blockNumber,
        contractAddress: await farmCore.getAddress(),
      });

      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Check badges awarded
      const { data: badges } = await supabase
        .from("badges")
        .select("*")
        .eq("wallet_address", user.address.toLowerCase());

      expect(badges).to.have.length.at.least(1);
      expect(badges?.some((b) => b.badge_name === "First Steps")).to.be.true;
      expect(badges?.some((b) => b.badge_name === "Early Farmer")).to.be.true;
    });
  });

  after(async function () {
    // Cleanup test data
    await supabase.from("xp_log").delete().eq("wallet_address", user.address.toLowerCase());
    await supabase.from("users").delete().eq("wallet_address", user.address.toLowerCase());
    await supabase.from("badges").delete().eq("wallet_address", user.address.toLowerCase());
  });
});

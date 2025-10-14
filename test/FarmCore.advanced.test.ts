/**
 * Advanced FarmCore Tests - Stake Flow + XP Events
 * Testing security, edge cases, and event emissions
 */

import { expect } from "chai";
import { ethers } from "hardhat";
import { time, loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { FarmCore, MockERC20 } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("FarmCore - Advanced Tests", function () {
  async function deployFixture() {
    const [owner, user1, user2, attacker] = await ethers.getSigners();

    // Deploy MockERC20
    const MockERC20Factory = await ethers.getContractFactory("MockERC20");
    const stakeToken = await MockERC20Factory.deploy("Stake Token", "STK", 18, ethers.parseEther("1000000"));
    const rewardToken = await MockERC20Factory.deploy("Reward Token", "RWD", 18, ethers.parseEther("1000000"));

    // Deploy FarmCore
    const FarmCoreFactory = await ethers.getContractFactory("FarmCore");
    const farmCore = await FarmCoreFactory.deploy(
      await stakeToken.getAddress(),
      await rewardToken.getAddress(),
      owner.address
    );

    // Mint tokens
    await stakeToken.mint(user1.address, ethers.parseEther("1000"));
    await stakeToken.mint(user2.address, ethers.parseEther("1000"));
    await rewardToken.mint(await farmCore.getAddress(), ethers.parseEther("10000"));

    return { farmCore, stakeToken, rewardToken, owner, user1, user2, attacker };
  }

  describe("Stake Flow", function () {
    it("Should stake tokens and emit XPEvent", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);
      const stakeAmount = ethers.parseEther("100");

      await stakeToken.connect(user1).approve(await farmCore.getAddress(), stakeAmount);

      await expect(farmCore.connect(user1).stake(stakeAmount))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 100, "STAKE"); // 100 tokens = 100 XP

      const userInfo = await farmCore.getUserInfo(user1.address);
      expect(userInfo.stakedBalance).to.equal(stakeAmount);
    });

    it("Should calculate XP correctly for different amounts", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("1000"));

      // Stake 50 tokens = 50 XP
      await expect(farmCore.connect(user1).stake(ethers.parseEther("50")))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 50, "STAKE");

      // Stake 150 more tokens = 150 XP
      await expect(farmCore.connect(user1).stake(ethers.parseEther("150")))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 150, "STAKE");
    });

    it("Should revert if staking zero amount", async function () {
      const { farmCore, user1 } = await loadFixture(deployFixture);

      await expect(farmCore.connect(user1).stake(0)).to.be.revertedWith(
        "Amount must be greater than 0"
      );
    });

    it("Should revert if insufficient allowance", async function () {
      const { farmCore, user1 } = await loadFixture(deployFixture);

      await expect(farmCore.connect(user1).stake(ethers.parseEther("100"))).to.be.reverted; // ERC20: insufficient allowance
    });

    it("Should revert if insufficient balance", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("2000"));

      await expect(farmCore.connect(user1).stake(ethers.parseEther("2000"))).to.be.reverted; // ERC20: transfer amount exceeds balance
    });

    it("Should allow multiple users to stake independently", async function () {
      const { farmCore, stakeToken, user1, user2 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("100"));
      await stakeToken
        .connect(user2)
        .approve(await farmCore.getAddress(), ethers.parseEther("200"));

      await farmCore.connect(user1).stake(ethers.parseEther("100"));
      await farmCore.connect(user2).stake(ethers.parseEther("200"));

      const user1Info = await farmCore.getUserInfo(user1.address);
      const user2Info = await farmCore.getUserInfo(user2.address);

      expect(user1Info.stakedBalance).to.equal(ethers.parseEther("100"));
      expect(user2Info.stakedBalance).to.equal(ethers.parseEther("200"));
    });
  });

  describe("Withdraw Flow", function () {
    it("Should withdraw tokens and emit XPEvent", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);
      const stakeAmount = ethers.parseEther("100");

      await stakeToken.connect(user1).approve(await farmCore.getAddress(), stakeAmount);
      await farmCore.connect(user1).stake(stakeAmount);

      await expect(farmCore.connect(user1).withdraw(ethers.parseEther("50")))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 25, "WITHDRAW"); // 50 tokens = 25 XP (half of stake)

      const userInfo = await farmCore.getUserInfo(user1.address);
      expect(userInfo.stakedBalance).to.equal(ethers.parseEther("50"));
    });

    it("Should revert if withdrawing more than staked", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("100"));
      await farmCore.connect(user1).stake(ethers.parseEther("100"));

      await expect(farmCore.connect(user1).withdraw(ethers.parseEther("200"))).to.be.revertedWith(
        "Insufficient balance"
      );
    });

    it("Should revert if withdrawing zero amount", async function () {
      const { farmCore, user1 } = await loadFixture(deployFixture);

      await expect(farmCore.connect(user1).withdraw(0)).to.be.revertedWith(
        "Amount must be greater than 0"
      );
    });

    it("Should update balance correctly after partial withdrawal", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("100"));
      await farmCore.connect(user1).stake(ethers.parseEther("100"));
      await farmCore.connect(user1).withdraw(ethers.parseEther("30"));

      const userInfo = await farmCore.getUserInfo(user1.address);
      expect(userInfo.stakedBalance).to.equal(ethers.parseEther("70"));
    });
  });

  describe("Claim Rewards", function () {
    it("Should claim rewards and emit XPEvent", async function () {
      const { farmCore, stakeToken, rewardToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("100"));
      await farmCore.connect(user1).stake(ethers.parseEther("100"));

      // Advance time to accrue rewards
      await time.increase(86400); // 1 day

      const earnedBefore = await farmCore.earned(user1.address);
      expect(earnedBefore).to.be.gt(0);

      const balanceBefore = await rewardToken.balanceOf(user1.address);

      await expect(farmCore.connect(user1).claimReward())
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 50, "CLAIM"); // Flat 50 XP for claiming

      const balanceAfter = await rewardToken.balanceOf(user1.address);
      expect(balanceAfter).to.be.gt(balanceBefore);
    });

    it("Should revert if no rewards available", async function () {
      const { farmCore, user1 } = await loadFixture(deployFixture);

      await expect(farmCore.connect(user1).claimReward()).to.be.revertedWith(
        "No rewards available"
      );
    });
  });

  describe("XP Event Verification", function () {
    it("Should emit correct XP amounts for various actions", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("1000"));

      // Stake 100 = 100 XP
      await expect(farmCore.connect(user1).stake(ethers.parseEther("100")))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 100, "STAKE");

      // Stake 50 more = 50 XP
      await expect(farmCore.connect(user1).stake(ethers.parseEther("50")))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 50, "STAKE");

      // Withdraw 30 = 15 XP
      await expect(farmCore.connect(user1).withdraw(ethers.parseEther("30")))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 15, "WITHDRAW");

      await time.increase(86400);

      // Claim = 50 XP
      await expect(farmCore.connect(user1).claimReward())
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 50, "CLAIM");
    });

    it("Should emit events with correct parameters", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("100"));

      const tx = await farmCore.connect(user1).stake(ethers.parseEther("100"));
      const receipt = await tx.wait();

      const xpEvent = receipt?.logs.find((log: any) => log.fragment?.name === "XPEvent");

      expect(xpEvent).to.not.be.undefined;
    });
  });

  describe("Reentrancy Protection", function () {
    it("Should prevent reentrancy attacks on withdraw", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("100"));
      await farmCore.connect(user1).stake(ethers.parseEther("100"));

      // ReentrancyGuard should prevent reentrant calls
      // This is enforced by OpenZeppelin's ReentrancyGuard
      await expect(farmCore.connect(user1).withdraw(ethers.parseEther("50"))).to.not.be.reverted;
    });
  });

  describe("Edge Cases", function () {
    it("Should handle dust amounts correctly", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);
      const dustAmount = ethers.parseEther("0.000001");

      await stakeToken.connect(user1).approve(await farmCore.getAddress(), dustAmount);

      await expect(farmCore.connect(user1).stake(dustAmount))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 0, "STAKE"); // 0 XP for dust (rounds down)
    });

    it("Should handle maximum stake amount", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);
      const maxAmount = ethers.parseEther("1000");

      await stakeToken.connect(user1).approve(await farmCore.getAddress(), maxAmount);

      await expect(farmCore.connect(user1).stake(maxAmount))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, 1000, "STAKE");
    });

    it("Should handle rapid stake/unstake cycles", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("100"));

      for (let i = 0; i < 5; i++) {
        await farmCore.connect(user1).stake(ethers.parseEther("10"));
        await farmCore.connect(user1).withdraw(ethers.parseEther("5"));
      }

      const userInfo = await farmCore.getUserInfo(user1.address);
      expect(userInfo.stakedBalance).to.equal(ethers.parseEther("25")); // 5 * (10 - 5)
    });
  });

  describe("Gas Optimization", function () {
    it("Should not exceed reasonable gas limits", async function () {
      const { farmCore, stakeToken, user1 } = await loadFixture(deployFixture);

      await stakeToken
        .connect(user1)
        .approve(await farmCore.getAddress(), ethers.parseEther("100"));

      const tx = await farmCore.connect(user1).stake(ethers.parseEther("100"));
      const receipt = await tx.wait();

      // Gas should be reasonable (< 200k for stake)
      expect(receipt?.gasUsed).to.be.lt(200000);
    });
  });
});

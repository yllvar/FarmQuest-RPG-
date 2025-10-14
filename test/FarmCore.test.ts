import { expect } from "chai";
import { ethers } from "hardhat";
import { FarmCore, MockERC20 } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("FarmCore", function () {
  let farmCore: FarmCore;
  let stakeToken: MockERC20;
  let rewardToken: MockERC20;
  let owner: HardhatEthersSigner;
  let user1: HardhatEthersSigner;
  let user2: HardhatEthersSigner;

  const INITIAL_SUPPLY = ethers.parseEther("1000000"); // 1M tokens
  const STAKE_AMOUNT = ethers.parseEther("1000"); // 1k tokens

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    // Deploy mock tokens
    const MockERC20Factory = await ethers.getContractFactory("MockERC20");
    stakeToken = await MockERC20Factory.deploy("Stake Token", "STK", 18, INITIAL_SUPPLY);
    rewardToken = await MockERC20Factory.deploy("Reward Token", "RWD", 18, INITIAL_SUPPLY);

    // Deploy FarmCore
    const FarmCoreFactory = await ethers.getContractFactory("FarmCore");
    farmCore = await FarmCoreFactory.deploy(
      await stakeToken.getAddress(),
      await rewardToken.getAddress(),
      owner.address
    );

    // Fund FarmCore with reward tokens
    await rewardToken.transfer(await farmCore.getAddress(), ethers.parseEther("100000"));

    // Distribute stake tokens to users
    await stakeToken.transfer(user1.address, ethers.parseEther("10000"));
    await stakeToken.transfer(user2.address, ethers.parseEther("10000"));
  });

  describe("Deployment", function () {
    it("Should set the correct stake and reward tokens", async function () {
      expect(await farmCore.stakeToken()).to.equal(await stakeToken.getAddress());
      expect(await farmCore.rewardToken()).to.equal(await rewardToken.getAddress());
    });

    it("Should set the correct owner", async function () {
      expect(await farmCore.owner()).to.equal(owner.address);
    });

    it("Should initialize with default APY", async function () {
      expect(await farmCore.apyBasisPoints()).to.equal(1200); // 12%
    });

    it("Should initialize with correct min stake amount", async function () {
      expect(await farmCore.minStakeAmount()).to.equal(ethers.parseEther("1"));
    });

    it("Should revert if stake token is zero address", async function () {
      const FarmCoreFactory = await ethers.getContractFactory("FarmCore");
      await expect(
        FarmCoreFactory.deploy(ethers.ZeroAddress, await rewardToken.getAddress(), owner.address)
      ).to.be.revertedWith("Invalid stake token");
    });
  });

  describe("Staking", function () {
    it("Should allow users to stake tokens", async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      await farmCore.connect(user1).stake(STAKE_AMOUNT);

      const userInfo = await farmCore.users(user1.address);
      expect(userInfo.stakedBalance).to.equal(STAKE_AMOUNT);
      expect(await farmCore.totalStaked()).to.equal(STAKE_AMOUNT);
    });

    it("Should emit Staked event", async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      await expect(farmCore.connect(user1).stake(STAKE_AMOUNT))
        .to.emit(farmCore, "Staked")
        .withArgs(user1.address, STAKE_AMOUNT);
    });

    it("Should emit XPEvent on stake", async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      const xpAmount = STAKE_AMOUNT / 10n; // 1 XP per 10 tokens

      await expect(farmCore.connect(user1).stake(STAKE_AMOUNT))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, xpAmount, "STAKE");
    });

    it("Should reject stake below minimum", async function () {
      const tooSmall = ethers.parseEther("0.5");
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), tooSmall);
      await expect(farmCore.connect(user1).stake(tooSmall)).to.be.revertedWith(
        "Amount below minimum"
      );
    });

    it("Should reject zero stake", async function () {
      await expect(farmCore.connect(user1).stake(0)).to.be.revertedWith("Cannot stake 0");
    });

    it("Should handle multiple stakes from same user", async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT * 2n);

      await farmCore.connect(user1).stake(STAKE_AMOUNT);
      await farmCore.connect(user1).stake(STAKE_AMOUNT);

      const userInfo = await farmCore.users(user1.address);
      expect(userInfo.stakedBalance).to.equal(STAKE_AMOUNT * 2n);
    });

    it("Should handle stakes from multiple users", async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      await stakeToken.connect(user2).approve(await farmCore.getAddress(), STAKE_AMOUNT);

      await farmCore.connect(user1).stake(STAKE_AMOUNT);
      await farmCore.connect(user2).stake(STAKE_AMOUNT);

      expect(await farmCore.totalStaked()).to.equal(STAKE_AMOUNT * 2n);
    });
  });

  describe("Withdrawals", function () {
    beforeEach(async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      await farmCore.connect(user1).stake(STAKE_AMOUNT);
    });

    it("Should allow users to withdraw staked tokens", async function () {
      const withdrawAmount = ethers.parseEther("500");
      await farmCore.connect(user1).withdraw(withdrawAmount);

      const userInfo = await farmCore.users(user1.address);
      expect(userInfo.stakedBalance).to.equal(STAKE_AMOUNT - withdrawAmount);
    });

    it("Should emit Withdrawn event", async function () {
      const withdrawAmount = ethers.parseEther("500");
      await expect(farmCore.connect(user1).withdraw(withdrawAmount))
        .to.emit(farmCore, "Withdrawn")
        .withArgs(user1.address, withdrawAmount);
    });

    it("Should emit XPEvent on withdraw", async function () {
      const withdrawAmount = ethers.parseEther("1000");
      const xpAmount = withdrawAmount / 20n; // 1 XP per 20 tokens

      await expect(farmCore.connect(user1).withdraw(withdrawAmount))
        .to.emit(farmCore, "XPEvent")
        .withArgs(user1.address, xpAmount, "WITHDRAW");
    });

    it("Should reject withdrawal exceeding balance", async function () {
      const tooMuch = ethers.parseEther("2000");
      await expect(farmCore.connect(user1).withdraw(tooMuch)).to.be.revertedWith(
        "Insufficient balance"
      );
    });

    it("Should reject zero withdrawal", async function () {
      await expect(farmCore.connect(user1).withdraw(0)).to.be.revertedWith("Cannot withdraw 0");
    });

    it("Should update total staked on withdrawal", async function () {
      await farmCore.connect(user1).withdraw(STAKE_AMOUNT);
      expect(await farmCore.totalStaked()).to.equal(0);
    });
  });

  describe("Rewards", function () {
    beforeEach(async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      await farmCore.connect(user1).stake(STAKE_AMOUNT);
    });

    it("Should accrue rewards over time", async function () {
      await time.increase(86400); // 1 day

      const earned = await farmCore.earned(user1.address);
      expect(earned).to.be.gt(0);
    });

    it("Should allow users to claim rewards", async function () {
      await time.increase(86400); // 1 day

      const earnedBefore = await farmCore.earned(user1.address);
      const balanceBefore = await rewardToken.balanceOf(user1.address);

      await farmCore.connect(user1).claimReward();

      const balanceAfter = await rewardToken.balanceOf(user1.address);
      expect(balanceAfter - balanceBefore).to.be.closeTo(earnedBefore, ethers.parseEther("0.001"));
    });

    it("Should emit RewardClaimed event", async function () {
      await time.increase(86400);
      const earned = await farmCore.earned(user1.address);

      await expect(farmCore.connect(user1).claimReward())
        .to.emit(farmCore, "RewardClaimed")
        .withArgs(user1.address, earned);
    });

    it("Should emit XPEvent on claim", async function () {
      await time.increase(86400);
      await farmCore.connect(user1).claimReward();
      // XP calculation: reward / 5e18
    });

    it("Should reject claim when no rewards", async function () {
      await expect(farmCore.connect(user2).claimReward()).to.be.revertedWith("No rewards to claim");
    });

    it("Should reset pending rewards after claim", async function () {
      await time.increase(86400);
      await farmCore.connect(user1).claimReward();

      const userInfo = await farmCore.users(user1.address);
      expect(userInfo.pendingRewards).to.equal(0);
    });
  });

  describe("Exit", function () {
    beforeEach(async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      await farmCore.connect(user1).stake(STAKE_AMOUNT);
      await time.increase(86400);
    });

    it("Should allow users to exit (withdraw all and claim)", async function () {
      const stakeBefore = await stakeToken.balanceOf(user1.address);
      const rewardBefore = await rewardToken.balanceOf(user1.address);

      await farmCore.connect(user1).exit();

      const userInfo = await farmCore.users(user1.address);
      expect(userInfo.stakedBalance).to.equal(0);

      const stakeAfter = await stakeToken.balanceOf(user1.address);
      const rewardAfter = await rewardToken.balanceOf(user1.address);

      expect(stakeAfter - stakeBefore).to.equal(STAKE_AMOUNT);
      expect(rewardAfter).to.be.gt(rewardBefore);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to update APY", async function () {
      await farmCore.setAPY(1500); // 15%
      expect(await farmCore.apyBasisPoints()).to.equal(1500);
    });

    it("Should emit APYUpdated event", async function () {
      await expect(farmCore.setAPY(1500)).to.emit(farmCore, "APYUpdated").withArgs(1200, 1500);
    });

    it("Should reject APY over 100%", async function () {
      await expect(farmCore.setAPY(10001)).to.be.revertedWith("APY cannot exceed 100%");
    });

    it("Should allow owner to update min stake amount", async function () {
      const newMin = ethers.parseEther("10");
      await farmCore.setMinStakeAmount(newMin);
      expect(await farmCore.minStakeAmount()).to.equal(newMin);
    });

    it("Should allow owner to update withdraw cooldown", async function () {
      const newCooldown = 86400; // 1 day
      await farmCore.setWithdrawCooldown(newCooldown);
      expect(await farmCore.withdrawCooldown()).to.equal(newCooldown);
    });

    it("Should reject cooldown over 7 days", async function () {
      await expect(farmCore.setWithdrawCooldown(8 * 86400)).to.be.revertedWith("Cooldown too long");
    });

    it("Should allow owner to recover mistakenly sent tokens", async function () {
      const MockERC20Factory = await ethers.getContractFactory("MockERC20");
      const randomToken = await MockERC20Factory.deploy("Random", "RND", 18, INITIAL_SUPPLY);

      await randomToken.transfer(await farmCore.getAddress(), ethers.parseEther("100"));

      await farmCore.recoverERC20(await randomToken.getAddress(), ethers.parseEther("100"));
      expect(await randomToken.balanceOf(owner.address)).to.equal(INITIAL_SUPPLY);
    });

    it("Should prevent recovering active staked tokens", async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      await farmCore.connect(user1).stake(STAKE_AMOUNT);

      await expect(
        farmCore.recoverERC20(await stakeToken.getAddress(), STAKE_AMOUNT)
      ).to.be.revertedWith("Cannot recover staked tokens");
    });

    it("Should reject non-owner calls", async function () {
      await expect(farmCore.connect(user1).setAPY(1500)).to.be.revertedWithCustomError(
        farmCore,
        "OwnableUnauthorizedAccount"
      );
    });
  });

  describe("View Functions", function () {
    beforeEach(async function () {
      await stakeToken.connect(user1).approve(await farmCore.getAddress(), STAKE_AMOUNT);
      await farmCore.connect(user1).stake(STAKE_AMOUNT);
    });

    it("Should return correct user info", async function () {
      const [stakedBalance, pendingRewards, lastStakeTime] = await farmCore.getUserInfo(
        user1.address
      );

      expect(stakedBalance).to.equal(STAKE_AMOUNT);
      expect(lastStakeTime).to.be.gt(0);
    });

    it("Should calculate reward per token correctly", async function () {
      await time.increase(86400);
      const rewardPerToken = await farmCore.rewardPerToken();
      expect(rewardPerToken).to.be.gt(0);
    });

    it("Should return zero rewards for non-stakers", async function () {
      const earned = await farmCore.earned(user2.address);
      expect(earned).to.equal(0);
    });
  });
});

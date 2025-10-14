import { ethers } from "hardhat";
import * as dotenv from "dotenv";

dotenv.config();

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);
  console.log(
    "Account balance:",
    ethers.formatEther(await ethers.provider.getBalance(deployer.address))
  );

  const network = await ethers.provider.getNetwork();
  console.log("Network:", network.name, "Chain ID:", network.chainId);

  // Get token addresses from environment or deploy mock tokens for testing
  let stakeTokenAddress = process.env.STAKE_TOKEN_ADDRESS;
  let rewardTokenAddress = process.env.REWARD_TOKEN_ADDRESS;
  const adminAddress = process.env.ADMIN_ADDRESS || deployer.address;

  // If no token addresses provided, deploy mock tokens (for testnet/localhost)
  if (!stakeTokenAddress || stakeTokenAddress === "0x0000000000000000000000000000000000000000") {
    console.log("\n📝 No STAKE_TOKEN_ADDRESS provided, deploying MockERC20...");
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const stakeToken = await MockERC20.deploy(
      "Mock Stake Token",
      "MSTK",
      18,
      ethers.parseEther("1000000") // 1M tokens
    );
    await stakeToken.waitForDeployment();
    stakeTokenAddress = await stakeToken.getAddress();
    console.log("✅ Mock Stake Token deployed to:", stakeTokenAddress);
  }

  if (!rewardTokenAddress || rewardTokenAddress === "0x0000000000000000000000000000000000000000") {
    console.log("\n📝 No REWARD_TOKEN_ADDRESS provided, using same as stake token");
    rewardTokenAddress = stakeTokenAddress;
  }

  console.log("\n🚀 Deploying FarmCore...");
  const FarmCore = await ethers.getContractFactory("FarmCore");
  const farmCore = await FarmCore.deploy(stakeTokenAddress, rewardTokenAddress, deployer.address);
  await farmCore.waitForDeployment();
  const farmCoreAddress = await farmCore.getAddress();
  console.log("✅ FarmCore deployed to:", farmCoreAddress);

  console.log("\n🚀 Deploying BoostNFT...");
  const BoostNFT = await ethers.getContractFactory("BoostNFT");
  const boostNFT = await BoostNFT.deploy(
    adminAddress,
    deployer.address // Deployer gets minter role initially
  );
  await boostNFT.waitForDeployment();
  const boostNFTAddress = await boostNFT.getAddress();
  console.log("✅ BoostNFT deployed to:", boostNFTAddress);

  // Fund FarmCore with reward tokens if they're the same as stake tokens
  if (stakeTokenAddress === rewardTokenAddress) {
    console.log("\n💰 Funding FarmCore with reward tokens...");
    const stakeToken = await ethers.getContractAt("MockERC20", stakeTokenAddress);
    const rewardAmount = ethers.parseEther("100000"); // 100k tokens for rewards
    await stakeToken.transfer(farmCoreAddress, rewardAmount);
    console.log("✅ Transferred", ethers.formatEther(rewardAmount), "tokens to FarmCore");
  }

  console.log("\n📋 Deployment Summary:");
  console.log("====================================");
  console.log("Network:", network.name);
  console.log("Deployer:", deployer.address);
  console.log("Admin:", adminAddress);
  console.log("Stake Token:", stakeTokenAddress);
  console.log("Reward Token:", rewardTokenAddress);
  console.log("FarmCore:", farmCoreAddress);
  console.log("BoostNFT:", boostNFTAddress);
  console.log("====================================");

  console.log("\n📝 Add these to your .env file:");
  console.log(`NEXT_PUBLIC_FARM_CORE_ADDRESS=${farmCoreAddress}`);
  console.log(`NEXT_PUBLIC_BOOST_NFT_ADDRESS=${boostNFTAddress}`);
  console.log(`STAKE_TOKEN_ADDRESS=${stakeTokenAddress}`);
  console.log(`REWARD_TOKEN_ADDRESS=${rewardTokenAddress}`);

  // Verify contracts on BSCScan if on testnet/mainnet
  if (network.chainId === 97n || network.chainId === 56n) {
    console.log("\n⏳ Waiting 30 seconds before verification...");
    await new Promise((resolve) => setTimeout(resolve, 30000));

    console.log("\n🔍 Verifying contracts on BSCScan...");
    try {
      await verifyContract(farmCoreAddress, [
        stakeTokenAddress,
        rewardTokenAddress,
        deployer.address,
      ]);
      await verifyContract(boostNFTAddress, [adminAddress, deployer.address]);
      console.log("✅ Contracts verified successfully");
    } catch (error) {
      console.log("⚠️ Verification failed:", error);
      console.log("You can verify manually later using:");
      console.log(
        `npx hardhat verify --network ${network.name} ${farmCoreAddress} ${stakeTokenAddress} ${rewardTokenAddress} ${deployer.address}`
      );
      console.log(
        `npx hardhat verify --network ${network.name} ${boostNFTAddress} ${adminAddress} ${deployer.address}`
      );
    }
  }
}

async function verifyContract(address: string, constructorArguments: any[]) {
  const hre = require("hardhat");
  await hre.run("verify:verify", {
    address: address,
    constructorArguments: constructorArguments,
  });
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

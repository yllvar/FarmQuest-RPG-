/**
 * Complete Deployment Script for BSC
 * Deploys FarmCore, BoostNFT, and MockERC20 (testnet only)
 * Keep pipeline minimal and easily reversible
 */

import { ethers, run, network } from "hardhat";
import * as fs from "fs";
import * as path from "path";

interface DeploymentResult {
  network: string;
  chainId: number;
  deployer: string;
  timestamp: string;
  contracts: {
    stakeToken?: string;
    rewardToken?: string;
    farmCore: string;
    boostNFT: string;
  };
  gasUsed: {
    farmCore: string;
    boostNFT: string;
  };
}

async function main() {
  console.log("🚀 Starting Deployment");
  console.log("=".repeat(60));

  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);
  const chainId = (await ethers.provider.getNetwork()).chainId;

  console.log(`\n📍 Network: ${network.name}`);
  console.log(`📍 Chain ID: ${chainId}`);
  console.log(`👤 Deployer: ${deployer.address}`);
  console.log(`💰 Balance: ${ethers.formatEther(balance)} BNB`);

  // Safety checks
  if (balance < ethers.parseEther("0.1")) {
    throw new Error("❌ Insufficient balance. Need at least 0.1 BNB for deployment");
  }

  const isTestnet = chainId === 97n;
  const isMainnet = chainId === 56n;
  const isLocal = chainId === 31337n; // Hardhat local network

  if (!isTestnet && !isMainnet && !isLocal) {
    throw new Error("❌ Must deploy to BSC Testnet (97), Mainnet (56), or Local (31337)");
  }

  if (isMainnet) {
    console.log("\n⚠️  MAINNET DEPLOYMENT");
    console.log("⚠️  This will deploy to BSC MAINNET");
    console.log("⚠️  Contracts will be immutable");
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }

  console.log("\n" + "=".repeat(60));

  const deployment: DeploymentResult = {
    network: network.name,
    chainId: Number(chainId),
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      farmCore: "",
      boostNFT: "",
    },
    gasUsed: {
      farmCore: "",
      boostNFT: "",
    },
  };

  // Step 1: Deploy Stake and Reward Tokens (Testnet only)
  let stakeTokenAddress: string;
  let rewardTokenAddress: string;

  if (isTestnet || isLocal) {
    console.log(`\n📦 Step 1/3: Deploying Mock Tokens (${isLocal ? "Local" : "Testnet"})...`);
    console.log("-".repeat(60));

    const MockERC20 = await ethers.getContractFactory("MockERC20");

    console.log("  Deploying Stake Token...");
    const stakeToken = await MockERC20.deploy(
      "Test Stake Token",
      "TST",
      18,
      ethers.parseEther("1000000")
    );
    await stakeToken.waitForDeployment();
    stakeTokenAddress = await stakeToken.getAddress();
    console.log(`  ✅ Stake Token: ${stakeTokenAddress}`);

    console.log("  Deploying Reward Token...");
    const rewardToken = await MockERC20.deploy(
      "Test Reward Token",
      "TRT",
      18,
      ethers.parseEther("1000000")
    );
    await rewardToken.waitForDeployment();
    rewardTokenAddress = await rewardToken.getAddress();
    console.log(`  ✅ Reward Token: ${rewardTokenAddress}`);

    deployment.contracts.stakeToken = stakeTokenAddress;
    deployment.contracts.rewardToken = rewardTokenAddress;

    // Mint test tokens to deployer
    console.log("\n  Minting test tokens...");
    await stakeToken.mint(deployer.address, ethers.parseEther("1000000"));
    await rewardToken.mint(deployer.address, ethers.parseEther("1000000"));
    console.log("  ✅ Minted 1M tokens each to deployer");
  } else {
    // Mainnet: Use existing token addresses
    stakeTokenAddress = process.env.MAINNET_STAKE_TOKEN || "";
    rewardTokenAddress = process.env.MAINNET_REWARD_TOKEN || "";

    if (!stakeTokenAddress || !rewardTokenAddress) {
      throw new Error(
        "❌ MAINNET_STAKE_TOKEN and MAINNET_REWARD_TOKEN must be set in .env for mainnet"
      );
    }

    console.log("\n📦 Step 1/3: Using Existing Tokens (Mainnet)...");
    console.log("-".repeat(60));
    console.log(`  Stake Token: ${stakeTokenAddress}`);
    console.log(`  Reward Token: ${rewardTokenAddress}`);
  }

  // Step 2: Deploy FarmCore
  console.log("\n📦 Step 2/3: Deploying FarmCore...");
  console.log("-".repeat(60));

  const FarmCore = await ethers.getContractFactory("FarmCore");
  console.log("  Deploying with:", {
    stakeToken: stakeTokenAddress,
    rewardToken: rewardTokenAddress,
  });

  const farmCore = await FarmCore.deploy(stakeTokenAddress, rewardTokenAddress, deployer.address);
  await farmCore.waitForDeployment();
  const farmCoreAddress = await farmCore.getAddress();

  const farmCoreReceipt = await farmCore.deploymentTransaction()?.wait();
  deployment.contracts.farmCore = farmCoreAddress;
  deployment.gasUsed.farmCore = farmCoreReceipt?.gasUsed.toString() || "0";

  console.log(`  ✅ FarmCore: ${farmCoreAddress}`);
  console.log(`  ⛽ Gas Used: ${deployment.gasUsed.farmCore}`);

  // Step 3: Deploy BoostNFT
  console.log("\n📦 Step 3/3: Deploying BoostNFT...");
  console.log("-".repeat(60));

  const BoostNFT = await ethers.getContractFactory("BoostNFT");
  const boostNFT = await BoostNFT.deploy(deployer.address, deployer.address);
  await boostNFT.waitForDeployment();
  const boostNFTAddress = await boostNFT.getAddress();

  const boostNFTReceipt = await boostNFT.deploymentTransaction()?.wait();
  deployment.contracts.boostNFT = boostNFTAddress;
  deployment.gasUsed.boostNFT = boostNFTReceipt?.gasUsed.toString() || "0";

  console.log(`  ✅ BoostNFT: ${boostNFTAddress}`);
  console.log(`  ⛽ Gas Used: ${deployment.gasUsed.boostNFT}`);

  // Grant MINTER_ROLE to deployer
  console.log("\n  Granting MINTER_ROLE to deployer...");
  const MINTER_ROLE = await boostNFT.MINTER_ROLE();
  await boostNFT.grantRole(MINTER_ROLE, deployer.address);
  console.log("  ✅ MINTER_ROLE granted");

  // Step 4: Fund FarmCore with rewards (Testnet)
  if (isTestnet) {
    console.log("\n💰 Funding FarmCore with rewards...");
    const rewardToken = await ethers.getContractAt("MockERC20", rewardTokenAddress);
    await rewardToken.transfer(farmCoreAddress, ethers.parseEther("100000"));
    console.log("  ✅ Transferred 100k reward tokens to FarmCore");
  }

  // Save deployment
  console.log("\n💾 Saving deployment info...");
  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  const filename = `${network.name}-${Date.now()}.json`;
  const filepath = path.join(deploymentsDir, filename);
  fs.writeFileSync(filepath, JSON.stringify(deployment, null, 2));
  console.log(`  ✅ Saved to: ${filepath}`);

  // Also save as latest
  const latestPath = path.join(deploymentsDir, `${network.name}-latest.json`);
  fs.writeFileSync(latestPath, JSON.stringify(deployment, null, 2));
  console.log(`  ✅ Updated: ${latestPath}`);

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("✅ Deployment Complete!");
  console.log("=".repeat(60));
  console.log("\n📋 Summary:");
  console.log(`  Network: ${deployment.network}`);
  console.log(`  Chain ID: ${deployment.chainId}`);
  if (deployment.contracts.stakeToken) {
    console.log(`  Stake Token: ${deployment.contracts.stakeToken}`);
    console.log(`  Reward Token: ${deployment.contracts.rewardToken}`);
  }
  console.log(`  FarmCore: ${deployment.contracts.farmCore}`);
  console.log(`  BoostNFT: ${deployment.contracts.boostNFT}`);

  // Verification instructions
  if (process.env.BSCSCAN_API_KEY) {
    console.log("\n🔍 Verifying contracts on BSCScan...");
    console.log("-".repeat(60));

    try {
      console.log("  Verifying FarmCore...");
      await run("verify:verify", {
        address: farmCoreAddress,
        constructorArguments: [stakeTokenAddress, rewardTokenAddress],
      });
      console.log("  ✅ FarmCore verified");
    } catch (error: any) {
      if (error.message.includes("Already Verified")) {
        console.log("  ℹ️  FarmCore already verified");
      } else {
        console.log(`  ⚠️  FarmCore verification failed: ${error.message}`);
      }
    }

    try {
      console.log("  Verifying BoostNFT...");
      await run("verify:verify", {
        address: boostNFTAddress,
        constructorArguments: [],
      });
      console.log("  ✅ BoostNFT verified");
    } catch (error: any) {
      if (error.message.includes("Already Verified")) {
        console.log("  ℹ️  BoostNFT already verified");
      } else {
        console.log(`  ⚠️  BoostNFT verification failed: ${error.message}`);
      }
    }
  } else {
    console.log("\n⚠️  BSCSCAN_API_KEY not set. Skipping verification.");
    console.log("  To verify later, run:");
    console.log(
      `  npx hardhat verify --network ${network.name} ${farmCoreAddress} ${stakeTokenAddress} ${rewardTokenAddress}`
    );
    console.log(`  npx hardhat verify --network ${network.name} ${boostNFTAddress}`);
  }

  // Next steps
  console.log("\n📝 Next Steps:");
  console.log("  1. Update .env files with contract addresses");
  console.log("  2. Update backend webhook to listen for events");
  console.log("  3. Grant MINTER_ROLE to backend if needed");
  console.log("  4. Deploy frontend with updated contract addresses");
  console.log("  5. Test stake/withdraw/claim flows");
  console.log("  6. Monitor transactions on BSCScan");

  console.log("\n🔗 Useful Links:");
  const explorerBase = chainId === 97n ? "https://testnet.bscscan.com" : "https://bscscan.com";
  console.log(`  FarmCore: ${explorerBase}/address/${farmCoreAddress}`);
  console.log(`  BoostNFT: ${explorerBase}/address/${boostNFTAddress}`);

  console.log("\n✅ Deployment script completed successfully!\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

/**
 * Deployment Verification Script
 * Checks that all contracts are deployed and configured correctly
 */

import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

async function main() {
  console.log("🔍 Verifying Deployment");
  console.log("=".repeat(60));

  // Load deployment info
  const deploymentsDir = path.join(__dirname, "../deployments");
  const network = process.env.HARDHAT_NETWORK || "bscTestnet";
  const deploymentFile = path.join(deploymentsDir, `${network}-latest.json`);

  if (!fs.existsSync(deploymentFile)) {
    throw new Error(`❌ No deployment found for ${network}`);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentFile, "utf8"));
  console.log(`\n📍 Network: ${deployment.network}`);
  console.log(`📍 Deployed at: ${deployment.timestamp}`);
  console.log();

  let allChecks = true;

  // Check FarmCore
  console.log("1️⃣  Checking FarmCore...");
  try {
    const farmCore = await ethers.getContractAt("FarmCore", deployment.contracts.farmCore);

    const stakeToken = await farmCore.stakeToken();
    const rewardToken = await farmCore.rewardToken();

    console.log(`   ✅ Contract deployed at: ${deployment.contracts.farmCore}`);
    console.log(`   ✅ Stake token: ${stakeToken}`);
    console.log(`   ✅ Reward token: ${rewardToken}`);

    // Check bytecode
    const code = await ethers.provider.getCode(deployment.contracts.farmCore);
    if (code === "0x") {
      console.log(`   ❌ No bytecode found!`);
      allChecks = false;
    } else {
      console.log(`   ✅ Bytecode size: ${code.length / 2 - 1} bytes`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error}`);
    allChecks = false;
  }

  console.log();

  // Check BoostNFT
  console.log("2️⃣  Checking BoostNFT...");
  try {
    const boostNFT = await ethers.getContractAt("BoostNFT", deployment.contracts.boostNFT);

    const name = await boostNFT.name();
    const symbol = await boostNFT.symbol();
    const [owner] = await ethers.getSigners();
    const MINTER_ROLE = await boostNFT.MINTER_ROLE();
    const hasMinterRole = await boostNFT.hasRole(MINTER_ROLE, owner.address);

    console.log(`   ✅ Contract deployed at: ${deployment.contracts.boostNFT}`);
    console.log(`   ✅ Name: ${name}`);
    console.log(`   ✅ Symbol: ${symbol}`);
    console.log(`   ${hasMinterRole ? "✅" : "❌"} Deployer has MINTER_ROLE: ${hasMinterRole}`);

    if (!hasMinterRole) {
      console.log(`   ⚠️  Grant MINTER_ROLE to backend for minting!`);
    }

    const code = await ethers.provider.getCode(deployment.contracts.boostNFT);
    if (code === "0x") {
      console.log(`   ❌ No bytecode found!`);
      allChecks = false;
    } else {
      console.log(`   ✅ Bytecode size: ${code.length / 2 - 1} bytes`);
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error}`);
    allChecks = false;
  }

  console.log();

  // Check token balances (if testnet)
  if (deployment.contracts.stakeToken && deployment.contracts.rewardToken) {
    console.log("3️⃣  Checking Token Balances...");
    try {
      const stakeToken = await ethers.getContractAt("MockERC20", deployment.contracts.stakeToken);
      const rewardToken = await ethers.getContractAt("MockERC20", deployment.contracts.rewardToken);
      const [owner] = await ethers.getSigners();

      const ownerStakeBalance = await stakeToken.balanceOf(owner.address);
      const ownerRewardBalance = await rewardToken.balanceOf(owner.address);
      const farmCoreRewardBalance = await rewardToken.balanceOf(deployment.contracts.farmCore);

      console.log(`   Deployer stake balance: ${ethers.formatEther(ownerStakeBalance)}`);
      console.log(`   Deployer reward balance: ${ethers.formatEther(ownerRewardBalance)}`);
      console.log(`   FarmCore reward balance: ${ethers.formatEther(farmCoreRewardBalance)}`);

      if (farmCoreRewardBalance === 0n) {
        console.log(`   ⚠️  FarmCore has no rewards! Users won't be able to claim.`);
      } else {
        console.log(`   ✅ FarmCore funded with rewards`);
      }
    } catch (error) {
      console.log(`   ⚠️  Could not check balances: ${error}`);
    }
  }

  console.log();

  // Summary
  console.log("=".repeat(60));
  if (allChecks) {
    console.log("✅ All checks passed!");
    console.log();
    console.log("📝 Next steps:");
    console.log("  1. Verify contracts on BSCScan");
    console.log("  2. Update frontend .env.local with contract addresses");
    console.log("  3. Deploy frontend and backend");
    console.log("  4. Test stake/withdraw/claim flows");
    console.log("  5. Grant MINTER_ROLE to backend if needed");
  } else {
    console.log("❌ Some checks failed. Review errors above.");
  }
  console.log("=".repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

/**
 * Wagmi Configuration for BSC
 * DO NOT over-engineer — minimal chain setup
 */

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { bscTestnet, bsc, hardhat } from "wagmi/chains";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "demo-project-id";
const chainId = process.env.NEXT_PUBLIC_CHAIN_ID || "97";

// Select chain based on environment
let selectedChain;
if (chainId === "56") {
  selectedChain = bsc; // BSC Mainnet
} else if (chainId === "31337") {
  selectedChain = hardhat; // Local Hardhat
} else {
  selectedChain = bscTestnet; // BSC Testnet (default)
}

export const wagmiConfig = getDefaultConfig({
  appName: "BSC Farming",
  projectId,
  chains: [selectedChain],
  ssr: true,
});

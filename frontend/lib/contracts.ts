/**
 * Contract ABIs and Addresses
 * DO NOT over-engineer — minimal ABI with only needed functions
 */

export const FARM_CORE_ADDRESS = process.env.NEXT_PUBLIC_FARM_CORE_ADDRESS as `0x${string}`;
export const BOOST_NFT_ADDRESS = process.env.NEXT_PUBLIC_BOOST_NFT_ADDRESS as `0x${string}`;

// Minimal FarmCore ABI - only functions we need
export const FARM_CORE_ABI = [
  {
    inputs: [{ name: "amount", type: "uint256" }],
    name: "stake",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "amount", type: "uint256" }],
    name: "withdraw",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [],
    name: "claimReward",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "account", type: "address" }],
    name: "earned",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "account", type: "address" }],
    name: "getUserInfo",
    outputs: [
      { name: "stakedBalance", type: "uint256" },
      { name: "pendingRewards", type: "uint256" },
      { name: "lastStakeTime", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "stakeToken",
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

// Minimal BoostNFT ABI
export const BOOST_NFT_ABI = [
  {
    inputs: [
      { name: "to", type: "address" },
      { name: "rarity", type: "string" },
      { name: "multiplier", type: "uint256" },
      { name: "uri", type: "string" },
    ],
    name: "mint",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ name: "owner", type: "address" }],
    name: "tokensOfOwner",
    outputs: [{ name: "", type: "uint256[]" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "getBoostInfo",
    outputs: [
      { name: "multiplier", type: "uint256" },
      { name: "rarity", type: "string" },
      { name: "mintedAt", type: "uint256" },
    ],
    stateMutability: "view",
    type: "function",
  },
] as const;

// ERC20 ABI for token approval
export const ERC20_ABI = [
  {
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    name: "approve",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    name: "allowance",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

/**
 * Staking Hook with Optimistic UI
 * DO NOT over-engineer — simple stake/withdraw/claim with optimistic updates
 */

"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from "wagmi";
import { parseEther } from "viem";
import { FARM_CORE_ADDRESS, FARM_CORE_ABI, ERC20_ABI } from "@/lib/contracts";

export function useStake() {
  const { address } = useAccount();
  const [optimisticStake, setOptimisticStake] = useState<bigint | null>(null);

  // Read current stake
  const { data: userInfo, refetch: refetchUserInfo } = useReadContract({
    address: FARM_CORE_ADDRESS,
    abi: FARM_CORE_ABI,
    functionName: "getUserInfo",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address,
    },
  });

  // Get stake token address
  const { data: stakeTokenAddress } = useReadContract({
    address: FARM_CORE_ADDRESS,
    abi: FARM_CORE_ABI,
    functionName: "stakeToken",
  });

  // Write functions
  const {
    writeContract: writeStake,
    data: stakeHash,
    isPending: isStakePending,
  } = useWriteContract();
  const {
    writeContract: writeWithdraw,
    data: withdrawHash,
    isPending: isWithdrawPending,
  } = useWriteContract();
  const {
    writeContract: writeClaim,
    data: claimHash,
    isPending: isClaimPending,
  } = useWriteContract();
  const {
    writeContract: writeApprove,
    data: approveHash,
    isPending: isApprovePending,
  } = useWriteContract();

  // Wait for transactions
  const { isLoading: isStakeConfirming } = useWaitForTransactionReceipt({ hash: stakeHash });
  const { isLoading: isWithdrawConfirming } = useWaitForTransactionReceipt({ hash: withdrawHash });
  const { isLoading: isClaimConfirming } = useWaitForTransactionReceipt({ hash: claimHash });
  const { isLoading: isApproveConfirming } = useWaitForTransactionReceipt({ hash: approveHash });

  // Check allowance
  const { data: allowance } = useReadContract({
    address: stakeTokenAddress,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: address && stakeTokenAddress ? [address, FARM_CORE_ADDRESS] : undefined,
    query: {
      enabled: !!address && !!stakeTokenAddress,
    },
  });

  const stake = async (amount: string) => {
    if (!address) throw new Error("Wallet not connected");

    const amountWei = parseEther(amount);

    // Optimistic update
    setOptimisticStake(amountWei);

    try {
      writeStake({
        address: FARM_CORE_ADDRESS,
        abi: FARM_CORE_ABI,
        functionName: "stake",
        args: [amountWei],
      });

      // Clear optimistic state after a delay (will be replaced by real data)
      setTimeout(() => {
        setOptimisticStake(null);
        refetchUserInfo();
      }, 5000);
    } catch (error) {
      setOptimisticStake(null);
      throw error;
    }
  };

  const withdraw = async (amount: string) => {
    if (!address) throw new Error("Wallet not connected");

    const amountWei = parseEther(amount);
    writeWithdraw({
      address: FARM_CORE_ADDRESS,
      abi: FARM_CORE_ABI,
      functionName: "withdraw",
      args: [amountWei],
    });

    // Refetch after delay
    setTimeout(() => refetchUserInfo(), 5000);
  };

  const claim = async () => {
    if (!address) throw new Error("Wallet not connected");

    writeClaim({
      address: FARM_CORE_ADDRESS,
      abi: FARM_CORE_ABI,
      functionName: "claimReward",
    });

    setTimeout(() => refetchUserInfo(), 5000);
  };

  const approve = async (amount: string) => {
    if (!address || !stakeTokenAddress) throw new Error("Wallet not connected");

    const amountWei = parseEther(amount);
    writeApprove({
      address: stakeTokenAddress,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [FARM_CORE_ADDRESS, amountWei],
    });
  };

  const stakedBalance = userInfo ? userInfo[0] : 0n;
  const pendingRewards = userInfo ? userInfo[1] : 0n;
  const needsApproval = allowance !== undefined && allowance === 0n;

  // Add optimistic stake to display
  const displayStake = optimisticStake ? stakedBalance + optimisticStake : stakedBalance;

  return {
    stakedBalance: displayStake,
    pendingRewards,
    needsApproval,
    stake,
    withdraw,
    claim,
    approve,
    isStaking: isStakePending || isStakeConfirming,
    isWithdrawing: isWithdrawPending || isWithdrawConfirming,
    isClaiming: isClaimPending || isClaimConfirming,
    isApproving: isApprovePending || isApproveConfirming,
    refetch: refetchUserInfo,
  };
}

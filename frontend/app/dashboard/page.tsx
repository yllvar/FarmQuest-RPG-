/**
 * Dashboard Page - Hero's Tavern (FarmQuest RPG Style)
 * Medieval tavern-themed farming headquarters with RPG elements
 */

"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { formatEther } from "viem";
import { XPProgress } from "@/components/XPProgress";
import { NFTCard } from "@/components/NFTCard";
import { useStake } from "@/hooks/useStake";
import { useUserProfile } from "@/hooks/useUserProfile";
import {
  Loader2,
  AlertCircle,
  Coins,
  Zap,
  TrendingUp,
  Users,
  Scroll,
  Sword,
  Shield,
  Crown,
  MapPin,
} from "lucide-react";

export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const { profile, isLoading: isLoadingProfile, refetch: refetchProfile } = useUserProfile();
  const {
    stakedBalance,
    pendingRewards,
    needsApproval,
    stake,
    withdraw,
    claim,
    approve,
    isStaking,
    isWithdrawing,
    isClaiming,
    isApproving,
  } = useStake();

  const [stakeAmount, setStakeAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [txStatus, setTxStatus] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-tavern flex items-center justify-center p-4">
        <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-8 max-w-md mx-auto text-center space-y-6 shadow-medieval">
          <div className="text-6xl animate-float">🏰</div>
          <h2 className="text-2xl font-bold text-medieval-ink">Welcome to the Tavern</h2>
          <p className="text-gray-700">
            Connect your wallet to begin your farming adventure in the Yieldverse
          </p>
          <div className="bg-yellow-100 border border-yellow-400 rounded-lg p-4">
            <div className="flex items-center space-x-2 text-yellow-800">
              <Crown className="w-5 h-5" />
              <span className="font-semibold">Ready to become a Hero Farmer?</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleStake = async () => {
    try {
      setTxStatus(null);
      if (needsApproval) {
        await approve(stakeAmount);
        setTxStatus({ type: "success", message: "Approval submitted! Now stake your tokens." });
      } else {
        await stake(stakeAmount);
        setTxStatus({
          type: "success",
          message: "Stake transaction submitted! XP will update shortly.",
        });
        setStakeAmount("");
        // Refetch profile after delay
        setTimeout(() => refetchProfile(), 6000);
      }
    } catch (error) {
      setTxStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Transaction failed",
      });
    }
  };

  const handleWithdraw = async () => {
    try {
      setTxStatus(null);
      await withdraw(withdrawAmount);
      setTxStatus({ type: "success", message: "Withdrawal submitted!" });
      setWithdrawAmount("");
      setTimeout(() => refetchProfile(), 6000);
    } catch (error) {
      setTxStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Transaction failed",
      });
    }
  };

  const handleClaim = async () => {
    try {
      setTxStatus(null);
      await claim();
      setTxStatus({ type: "success", message: "Claim submitted!" });
      setTimeout(() => refetchProfile(), 6000);
    } catch (error) {
      setTxStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Transaction failed",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-tavern">
      {/* Tavern Header */}
      <div className="bg-black bg-opacity-30 border-b-2 border-medieval-bronze">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="text-4xl animate-float">🏰</div>
              <div>
                <h1 className="text-3xl font-bold text-primary-500 text-glow">The Hero's Tavern</h1>
                <p className="text-medieval-parchment">
                  Your farming headquarters in the Yieldverse
                </p>
              </div>
            </div>
            {/* Quick Stats */}
            {profile && (
              <div className="hidden md:flex items-center space-x-6 text-medieval-parchment">
                <div className="text-center">
                  <div className="text-lg font-bold text-primary-500">
                    {formatEther(stakedBalance)}
                  </div>
                  <div className="text-xs">BNB Staked</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-emerald-400">
                    {formatEther(pendingRewards)}
                  </div>
                  <div className="text-xs">Pending Rewards</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-yellow-400">#{profile.rank}</div>
                  <div className="text-xs">Global Rank</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Hero Profile Section */}
          {isLoadingProfile ? (
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-8 text-center shadow-medieval">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-600" />
              <p className="mt-2 text-gray-600">Loading your hero profile...</p>
            </div>
          ) : profile ? (
            <XPProgress
              currentXP={profile.total_xp}
              level={profile.level}
              heroName={profile.username || undefined}
              className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-6 shadow-medieval"
            />
          ) : (
            <div className="bg-gradient-to-br from-yellow-100 to-yellow-200 rounded-medieval border-2 border-yellow-400 p-6 shadow-medieval">
              <div className="flex items-center space-x-3">
                <div className="text-3xl">⭐</div>
                <div>
                  <h3 className="font-bold text-yellow-800">Begin Your Adventure!</h3>
                  <p className="text-yellow-700">
                    Start staking to create your hero profile and earn XP!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Transaction Status */}
          {txStatus && (
            <div
              className={`p-4 rounded-lg ${txStatus.type === "success" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}
            >
              {txStatus.message}
            </div>
          )}

          {/* Transaction Status */}
          {txStatus && (
            <div
              className={`p-4 rounded-medieval border-2 shadow-medieval ${txStatus.type === "success" ? "bg-green-100 border-green-400 text-green-800" : "bg-red-100 border-red-400 text-red-800"}`}
            >
              <div className="flex items-center space-x-2">
                <span className="text-lg">{txStatus.type === "success" ? "✅" : "❌"}</span>
                <span className="font-semibold">{txStatus.message}</span>
              </div>
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Farming Operations */}
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-6 space-y-6 shadow-medieval">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">⚔️</div>
                <h2 className="text-xl font-bold text-medieval-ink">Farming Operations</h2>
              </div>

              {/* Current Status */}
              <div className="bg-white rounded-lg p-4 space-y-3 border border-gray-200">
                <h3 className="font-semibold text-gray-800 flex items-center">
                  <Coins className="w-4 h-4 mr-2 text-yellow-600" />
                  Current Holdings
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="text-center p-3 bg-blue-50 rounded">
                    <div className="font-bold text-lg text-blue-600">
                      {formatEther(stakedBalance)}
                    </div>
                    <div className="text-blue-700">BNB Staked</div>
                  </div>
                  <div className="text-center p-3 bg-emerald-50 rounded">
                    <div className="font-bold text-lg text-emerald-600">
                      {formatEther(pendingRewards)}
                    </div>
                    <div className="text-emerald-700">Pending Rewards</div>
                  </div>
                </div>
              </div>

              {/* Stake Form */}
              <div className="space-y-3">
                <label className="block text-sm font-medium">Stake Amount</label>
                <input
                  type="number"
                  value={stakeAmount}
                  onChange={(e) => setStakeAmount(e.target.value)}
                  placeholder="0.0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  disabled={isStaking || isApproving}
                />
                <button
                  onClick={handleStake}
                  disabled={!stakeAmount || isStaking || isApproving}
                  className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  {isStaking || isApproving ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      {isApproving ? "Approving..." : "Staking..."}
                    </>
                  ) : needsApproval ? (
                    "Approve & Stake"
                  ) : (
                    "Stake"
                  )}
                </button>
              </div>

              {/* Withdraw Form */}
              <div className="space-y-3 pt-4 border-t border-gray-200">
                <label className="block text-sm font-medium">Withdraw Amount</label>
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="0.0"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  disabled={isWithdrawing}
                />
                <button
                  onClick={handleWithdraw}
                  disabled={!withdrawAmount || isWithdrawing}
                  className="w-full px-6 py-3 border-2 border-gray-300 rounded-lg font-semibold hover:border-gray-400 disabled:border-gray-200 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  {isWithdrawing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Withdrawing...
                    </>
                  ) : (
                    "Withdraw"
                  )}
                </button>
              </div>

              {/* Claim Button */}
              <button
                onClick={handleClaim}
                disabled={pendingRewards === 0n || isClaiming}
                className="w-full px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {isClaiming ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Claiming...
                  </>
                ) : (
                  "Claim Rewards"
                )}
              </button>
            </div>

            {/* Hero Barracks Section */}
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-6 space-y-6 shadow-medieval">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">⚔️</div>
                <h2 className="text-xl font-bold text-medieval-ink">Hero Barracks</h2>
              </div>

              {isLoadingProfile ? (
                <div className="text-center py-8">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-600" />
                  <p className="mt-2 text-gray-600">Loading your heroes...</p>
                </div>
              ) : profile?.nfts && profile.nfts.length > 0 ? (
                <div className="space-y-4">
                  {profile.nfts.map((nft) => (
                    <NFTCard
                      key={nft.token_id}
                      tokenId={nft.token_id}
                      rarity={nft.rarity as any}
                      multiplier={nft.multiplier}
                      _metadataUri={nft.metadata_uri}
                      heroClass="Farmer"
                      level={Math.floor(Math.sqrt(profile.total_xp / 100)) || 1}
                      currentZone="Green Pastures"
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                  <div className="text-4xl mb-3">🏰</div>
                  <h3 className="font-bold text-gray-700 mb-2">No Heroes Recruited</h3>
                  <p className="text-gray-600 mb-4">
                    Recruit your first hero to boost your farming power!
                  </p>
                  <a
                    href="/nfts"
                    className="inline-flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg font-semibold hover:bg-primary-600 transition-colors"
                  >
                    <Sword className="w-4 h-4 mr-2" />
                    Recruit Heroes
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Additional Dashboard Sections */}
          <div className="grid md:grid-cols-3 gap-6">
            {/* Quick Actions */}
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-4 shadow-medieval">
              <h3 className="font-bold text-medieval-ink mb-3 flex items-center">
                <Scroll className="w-4 h-4 mr-2" />
                Quick Actions
              </h3>
              <div className="space-y-2">
                <a
                  href="/leaderboard"
                  className="block p-2 bg-white rounded hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <span>🏆</span>
                    <span className="text-sm font-medium">View Leaderboard</span>
                  </div>
                </a>
                <a
                  href="/nfts"
                  className="block p-2 bg-white rounded hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <span>⚔️</span>
                    <span className="text-sm font-medium">Manage Heroes</span>
                  </div>
                </a>
              </div>
            </div>

            {/* Zone Status */}
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-4 shadow-medieval">
              <h3 className="font-bold text-medieval-ink mb-3 flex items-center">
                <MapPin className="w-4 h-4 mr-2" />
                Current Zone
              </h3>
              <div className="text-center">
                <div className="text-2xl mb-2">🌾</div>
                <div className="font-semibold text-zone-green">Green Pastures</div>
                <div className="text-xs text-gray-600">Safe farming zone</div>
              </div>
            </div>

            {/* Stats Summary */}
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-4 shadow-medieval">
              <h3 className="font-bold text-medieval-ink mb-3 flex items-center">
                <Users className="w-4 h-4 mr-2" />
                Your Stats
              </h3>
              {profile && (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Global Rank:</span>
                    <span className="font-bold text-yellow-600">#{profile.rank}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Badges:</span>
                    <span className="font-bold text-blue-600">{profile.badge_count}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Heroes:</span>
                    <span className="font-bold text-purple-600">{profile.nft_count}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Hero Barracks - FarmQuest NFT Heroes
 * Recruit and manage your legendary Hero Farmers
 */

"use client";

import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { BOOST_NFT_ADDRESS, BOOST_NFT_ABI } from "@/lib/contracts";
import { NFTCard } from "@/components/NFTCard";
import { useUserProfile } from "@/hooks/useUserProfile";
import {
  Loader2,
  AlertCircle,
  Sword,
  Shield,
  Crown,
  Star,
  Users,
  Scroll,
  Sparkles,
} from "lucide-react";

export default function NFTsPage() {
  const { address, isConnected } = useAccount();
  const { profile, refetch } = useUserProfile();
  const [selectedRarity, setSelectedRarity] = useState<string>("Common");
  const [txStatus, setTxStatus] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const { writeContract: mintNFT, data: mintHash, isPending } = useWriteContract();
  const { isLoading: isMinting, isSuccess: mintSuccess } = useWaitForTransactionReceipt({
    hash: mintHash,
  });

  // Handle successful mint
  useEffect(() => {
    if (mintSuccess) {
      setTxStatus({ type: "success", message: "NFT minted successfully! XP awarded." });
      setTimeout(() => refetch(), 3000);
    }
  }, [mintSuccess, refetch]);

  const heroClasses = [
    {
      name: "Common",
      multiplier: 110,
      color: "gray",
      description: "Novice Farmer - 1.1x APY boost",
      class: "Farmer",
      icon: "🌾",
    },
    {
      name: "Rare",
      multiplier: 130,
      color: "blue",
      description: "Skilled Warrior - 1.3x APY boost",
      class: "Warrior",
      icon: "⚔️",
    },
    {
      name: "Epic",
      multiplier: 150,
      color: "purple",
      description: "Mystic Mage - 1.5x APY boost",
      class: "Mage",
      icon: "🔮",
    },
    {
      name: "Legendary",
      multiplier: 200,
      color: "yellow",
      description: "Legendary Paladin - 2.0x APY boost",
      class: "Paladin",
      icon: "👑",
    },
  ];

  const handleMint = async () => {
    if (!address) {
      setTxStatus({ type: "error", message: "Please connect your wallet" });
      return;
    }

    try {
      setTxStatus(null);
      const rarity = heroClasses.find((r) => r.name === selectedRarity);
      if (!rarity) return;

      const uri = `ipfs://placeholder/${selectedRarity.toLowerCase()}-boost`;

      mintNFT({
        address: BOOST_NFT_ADDRESS,
        abi: BOOST_NFT_ABI,
        functionName: "mint",
        args: [address, selectedRarity, BigInt(rarity.multiplier), uri],
      });
    } catch (error) {
      setTxStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Mint failed",
      });
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-tavern flex items-center justify-center p-4">
        <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-8 max-w-md mx-auto text-center space-y-6 shadow-medieval">
          <div className="text-6xl animate-float">⚔️</div>
          <h2 className="text-2xl font-bold text-medieval-ink">Hero Barracks Locked</h2>
          <p className="text-gray-700">
            Connect your wallet to recruit and manage your Hero Farmers
          </p>
          <div className="bg-yellow-100 border border-yellow-400 rounded-lg p-4">
            <div className="flex items-center space-x-2 text-yellow-800">
              <Crown className="w-5 h-5" />
              <span className="font-semibold">Ready to build your army?</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-tavern">
      {/* Hero Barracks Header */}
      <div className="bg-black bg-opacity-30 border-b-2 border-medieval-bronze">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center space-y-4">
            <div className="flex justify-center items-center space-x-4">
              <Sword className="w-12 h-12 text-primary-500 animate-float" />
              <h1 className="text-5xl font-bold text-primary-500 text-glow-strong font-medieval">
                Hero Barracks
              </h1>
              <Shield
                className="w-12 h-12 text-primary-500 animate-float"
                style={{ animationDelay: "0.5s" }}
              />
            </div>
            <p className="text-xl text-medieval-parchment">
              Recruit legendary Hero Farmers to boost your yield
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto space-y-8">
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

          {/* Recruitment Section */}
          <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-6 space-y-6 shadow-medieval">
            <div className="flex items-center gap-3">
              <Sparkles className="w-6 h-6 text-primary-600" />
              <h2 className="text-xl font-bold text-medieval-ink">Recruit New Hero</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-3 text-medieval-ink">
                  Choose Hero Class
                </label>
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {heroClasses.map((heroClass) => (
                    <button
                      key={heroClass.name}
                      onClick={() => setSelectedRarity(heroClass.name)}
                      disabled={isPending || isMinting}
                      className={`p-4 rounded-medieval border-2 transition-all duration-300 ${
                        selectedRarity === heroClass.name
                          ? "border-primary-500 bg-primary-50 shadow-glow-gold"
                          : "border-medieval-bronze bg-white hover:shadow-medieval"
                      } disabled:opacity-50 disabled:cursor-not-allowed`}
                    >
                      <div className="text-3xl mb-2">{heroClass.icon}</div>
                      <div className="font-bold text-medieval-ink">{heroClass.name}</div>
                      <div className="text-sm text-gray-600 mt-1">{heroClass.description}</div>
                      <div className="text-xs text-primary-600 mt-2 font-semibold">
                        {(heroClass.multiplier / 100).toFixed(1)}x Yield
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleMint}
                disabled={isPending || isMinting}
                className="w-full px-6 py-3 bg-gradient-gold text-white rounded-medieval font-bold hover:shadow-glow-gold disabled:bg-gray-300 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2 border-2 border-yellow-600"
              >
                {isPending || isMinting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {isPending ? "Awaiting Signature..." : "Recruiting Hero..."}
                  </>
                ) : (
                  <>
                    <Sword className="w-5 h-5" />
                    Recruit {selectedRarity} Hero
                  </>
                )}
              </button>

              <div className="bg-yellow-100 border border-yellow-400 rounded-lg p-3">
                <p className="text-sm text-yellow-800 text-center">
                  ⚠️ <strong>Development Note:</strong> Requires MINTER_ROLE. In production, heroes
                  are recruited with XP.
                </p>
              </div>
            </div>
          </div>

          {/* Hero Collection */}
          <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-6 shadow-medieval">
            <div className="flex items-center space-x-3 mb-6">
              <Users className="w-6 h-6 text-medieval-bronze" />
              <h2 className="text-xl font-bold text-medieval-ink">Your Hero Army</h2>
            </div>

            {profile?.nfts && profile.nfts.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {profile.nfts.map((nft) => (
                  <NFTCard
                    key={nft.token_id}
                    tokenId={nft.token_id}
                    rarity={nft.rarity as any}
                    multiplier={nft.multiplier}
                    _metadataUri={nft.metadata_uri}
                    heroClass="Farmer"
                    level={Math.floor(Math.sqrt((profile.total_xp || 0) / 100)) || 1}
                    currentZone="Green Pastures"
                    isActive={nft.token_id === 1} // First NFT is active by default
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                <div className="text-6xl mb-4">⚔️</div>
                <h3 className="text-xl font-bold text-gray-700 mb-2">No Heroes Recruited</h3>
                <p className="text-gray-600 mb-4">
                  Your barracks are empty! Recruit your first hero above to begin your farming
                  adventure.
                </p>
                <div className="text-sm text-gray-500">
                  Heroes provide powerful yield multipliers and unlock special abilities
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

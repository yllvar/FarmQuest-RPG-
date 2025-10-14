/**
 * Hall of Fame - FarmQuest Leaderboard
 * Medieval-themed leaderboard showcasing legendary farmers
 */

"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { LeaderboardRow } from "@/components/LeaderboardRow";
import { Loader2, Share2, RefreshCw, Crown, Trophy, Star, Scroll } from "lucide-react";

export default function LeaderboardPage() {
  const { address } = useAccount();
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLeaderboard = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/leaderboard?limit=20&page=${page}`
      );
      const data = await response.json();
      setLeaderboard(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch (error) {
      console.error("Failed to fetch leaderboard:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [page]);

  const shareBadge = async () => {
    const text = `I'm ranked in the FarmQuest Hall of Fame! ⚔️🏆`;
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title: "FarmQuest Hall of Fame", text, url });
      } catch (error) {
        // User cancelled share
      }
    } else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      alert("Badge shared to clipboard!");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-tavern">
      {/* Hall of Fame Header */}
      <div className="bg-black bg-opacity-30 border-b-2 border-medieval-bronze">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center space-y-4">
            <div className="flex justify-center items-center space-x-4">
              <Crown className="w-12 h-12 text-primary-500 animate-float" />
              <h1 className="text-5xl font-bold text-primary-500 text-glow-strong font-medieval">
                Hall of Fame
              </h1>
              <Trophy
                className="w-12 h-12 text-primary-500 animate-float"
                style={{ animationDelay: "0.5s" }}
              />
            </div>
            <p className="text-xl text-medieval-parchment">
              Legendary farmers who conquered the Yieldverse
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Action Bar */}
          <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-4 shadow-medieval">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Scroll className="w-6 h-6 text-medieval-bronze" />
                <h2 className="text-xl font-bold text-medieval-ink">Farmer Rankings</h2>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={fetchLeaderboard}
                  className="px-4 py-2 bg-white border-2 border-medieval-bronze rounded-medieval hover:shadow-medieval transition-all duration-300 flex items-center gap-2 disabled:opacity-50"
                  disabled={isLoading}
                >
                  <RefreshCw
                    className={`w-4 h-4 text-medieval-bronze ${isLoading ? "animate-spin" : ""}`}
                  />
                  <span className="font-semibold text-medieval-ink">Refresh</span>
                </button>
                <button
                  onClick={shareBadge}
                  className="px-4 py-2 bg-gradient-gold text-white rounded-medieval font-bold hover:shadow-glow-gold transition-all duration-300 flex items-center gap-2 border-2 border-yellow-600"
                >
                  <Share2 className="w-4 h-4" />
                  Share Glory
                </button>
              </div>
            </div>
          </div>

          {/* Leaderboard Content */}
          {isLoading ? (
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-16 text-center shadow-medieval">
              <Loader2 className="w-12 h-12 animate-spin text-primary-600 mx-auto mb-4" />
              <p className="text-medieval-ink font-semibold">Loading the Hall of Fame...</p>
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-16 text-center shadow-medieval">
              <div className="text-6xl mb-4">🏰</div>
              <h3 className="text-xl font-bold text-medieval-ink mb-2">The Hall Awaits Heroes</h3>
              <p className="text-gray-700">
                No legendary farmers yet. Begin your quest to claim your place!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Top 3 Podium */}
              {leaderboard.slice(0, 3).map((user, index) => (
                <div key={user.wallet_address} className="relative">
                  {index === 0 && (
                    <div className="absolute -top-2 -right-2 z-10">
                      <div className="bg-gradient-gold text-white px-3 py-1 rounded-full text-sm font-bold border-2 border-yellow-600 animate-pulse">
                        👑 CHAMPION
                      </div>
                    </div>
                  )}
                  <LeaderboardRow
                    key={user.wallet_address}
                    rank={user.rank}
                    walletAddress={user.wallet_address}
                    username={user.username}
                    totalXP={user.total_xp}
                    level={user.level}
                    isCurrentUser={address?.toLowerCase() === user.wallet_address.toLowerCase()}
                  />
                </div>
              ))}

              {/* Rest of leaderboard */}
              {leaderboard.slice(3).map((user) => (
                <LeaderboardRow
                  key={user.wallet_address}
                  rank={user.rank}
                  walletAddress={user.wallet_address}
                  username={user.username}
                  totalXP={user.total_xp}
                  level={user.level}
                  isCurrentUser={address?.toLowerCase() === user.wallet_address.toLowerCase()}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-4 shadow-medieval">
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || isLoading}
                  className="px-6 py-2 bg-white border-2 border-medieval-bronze rounded-medieval hover:shadow-medieval disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold text-medieval-ink"
                >
                  ← Previous
                </button>
                <div className="flex items-center space-x-2">
                  <Star className="w-5 h-5 text-primary-600" />
                  <span className="px-4 py-2 text-medieval-ink font-bold">
                    Page {page} of {totalPages}
                  </span>
                  <Star className="w-5 h-5 text-primary-600" />
                </div>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || isLoading}
                  className="px-6 py-2 bg-white border-2 border-medieval-bronze rounded-medieval hover:shadow-medieval disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold text-medieval-ink"
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

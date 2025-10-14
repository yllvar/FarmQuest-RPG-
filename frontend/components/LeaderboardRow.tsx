/**
 * Leaderboard Row Component
 * DO NOT over-engineer — simple table row with user info
 */

"use client";

import { clsx } from "clsx";
import { Trophy, Medal, Award } from "lucide-react";

interface LeaderboardRowProps {
  rank: number;
  walletAddress: string;
  username?: string;
  totalXP: number;
  level: number;
  isCurrentUser?: boolean;
  className?: string;
}

function getRankIcon(rank: number) {
  if (rank === 1) return <Trophy className="w-6 h-6 text-yellow-500" />;
  if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />;
  if (rank === 3) return <Award className="w-6 h-6 text-orange-600" />;
  return null;
}

function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function LeaderboardRow({
  rank,
  walletAddress,
  username,
  totalXP,
  level,
  isCurrentUser,
  className,
}: LeaderboardRowProps) {
  return (
    <div
      className={clsx(
        "flex items-center gap-4 p-4 rounded-lg border transition-colors",
        isCurrentUser
          ? "bg-primary-50 border-primary-300"
          : "bg-white border-gray-200 hover:bg-gray-50",
        className
      )}
    >
      {/* Rank */}
      <div className="flex items-center justify-center w-12">
        {rank <= 3 ? (
          getRankIcon(rank)
        ) : (
          <span className="text-2xl font-bold text-gray-400">#{rank}</span>
        )}
      </div>

      {/* User Info */}
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-gray-900 truncate">
          {username || truncateAddress(walletAddress)}
        </div>
        {username && (
          <div className="text-sm text-gray-500 truncate">{truncateAddress(walletAddress)}</div>
        )}
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6 text-sm">
        <div className="text-right">
          <div className="text-gray-500">Level</div>
          <div className="font-bold text-primary-600">{level}</div>
        </div>
        <div className="text-right">
          <div className="text-gray-500">Total XP</div>
          <div className="font-bold">{totalXP.toLocaleString()}</div>
        </div>
      </div>

      {/* Current User Badge */}
      {isCurrentUser && (
        <div className="px-3 py-1 bg-primary-600 text-white text-xs font-semibold rounded-full">
          You
        </div>
      )}
    </div>
  );
}

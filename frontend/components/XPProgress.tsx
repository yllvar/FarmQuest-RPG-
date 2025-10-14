/**
 * XP Progress Bar Component - FarmQuest RPG Style
 * Medieval-themed level progression with hero rank display
 */

"use client";

import { useState, useEffect } from "react";
import { clsx } from "clsx";
import { Star, Crown, Sword, Shield } from "lucide-react";

interface XPProgressProps {
  currentXP: number;
  level: number;
  className?: string;
  heroName?: string;
  showLevelUpAnimation?: boolean;
}

// Hero rank titles based on level
const heroRanks = [
  { minLevel: 1, title: "Novice Farmer", icon: "🌱", color: "text-green-600" },
  { minLevel: 5, title: "Apprentice Harvester", icon: "🌾", color: "text-yellow-600" },
  { minLevel: 10, title: "Skilled Cultivator", icon: "🚜", color: "text-blue-600" },
  { minLevel: 15, title: "Master Farmer", icon: "👨‍🌾", color: "text-purple-600" },
  { minLevel: 20, title: "Legendary Yieldmaster", icon: "🏆", color: "text-yellow-500" },
  { minLevel: 30, title: "Mythic Harvest Lord", icon: "👑", color: "text-orange-500" },
];

// Calculate XP needed for next level: Level = floor(sqrt(total_xp / 100))
function getXPForNextLevel(level: number): number {
  return Math.pow(level + 1, 2) * 100;
}

function getXPForCurrentLevel(level: number): number {
  return Math.pow(level, 2) * 100;
}

function getHeroRank(level: number) {
  return (
    heroRanks
      .slice()
      .reverse()
      .find((rank) => level >= rank.minLevel) || heroRanks[0]
  );
}

export function XPProgress({
  currentXP,
  level,
  className,
  heroName,
  showLevelUpAnimation = false,
}: XPProgressProps) {
  const [isAnimating, setIsAnimating] = useState(false);
  const currentLevelXP = getXPForCurrentLevel(level);
  const nextLevelXP = getXPForNextLevel(level);
  const xpIntoLevel = currentXP - currentLevelXP;
  const xpNeeded = nextLevelXP - currentLevelXP;
  const progress = Math.min((xpIntoLevel / xpNeeded) * 100, 100);
  const heroRank = getHeroRank(level);

  // Level up animation effect
  useEffect(() => {
    if (showLevelUpAnimation) {
      setIsAnimating(true);
      const timer = setTimeout(() => setIsAnimating(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [showLevelUpAnimation]);

  return (
    <div className={clsx("space-y-4", className)}>
      {/* Hero Header */}
      <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* Hero Avatar */}
            <div className="relative">
              <div
                className={clsx(
                  "w-12 h-12 rounded-full bg-gradient-to-br flex items-center justify-center text-2xl border-2",
                  heroRank.color.replace("text-", "border-"),
                  "from-white to-gray-100"
                )}
              >
                {heroRank.icon}
              </div>
              {/* Level badge */}
              <div className="absolute -bottom-1 -right-1 bg-primary-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                {level}
              </div>
            </div>

            {/* Hero Info */}
            <div>
              <h3 className="font-bold text-medieval-ink">{heroName || "Hero Farmer"}</h3>
              <p className={clsx("text-sm font-semibold", heroRank.color)}>{heroRank.title}</p>
            </div>
          </div>

          {/* XP Display */}
          <div className="text-right">
            <div className="flex items-center space-x-1">
              <Star className="w-4 h-4 text-yellow-500" />
              <span className="font-bold text-lg text-primary-600">
                {currentXP.toLocaleString()}
              </span>
              <span className="text-sm text-gray-500">XP</span>
            </div>
            <p className="text-xs text-gray-500">Total Experience</p>
          </div>
        </div>
      </div>

      {/* Level Progress */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
        {/* Progress Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Crown className="w-5 h-5 text-primary-600" />
            <span className="font-bold text-medieval-ink">Level {level} Progress</span>
          </div>
          <span className="text-sm text-gray-600">
            {xpIntoLevel.toLocaleString()} / {xpNeeded.toLocaleString()}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="relative">
          <div className="h-6 bg-gray-200 rounded-full overflow-hidden border border-gray-300">
            <div
              className={clsx(
                "h-full transition-all duration-1000 ease-out relative",
                "bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-600",
                isAnimating && "animate-shimmer"
              )}
              style={{ width: `${progress}%` }}
            >
              {/* Shine effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30 animate-shimmer" />

              {/* Progress text overlay */}
              {progress > 20 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs font-bold text-white drop-shadow">
                    {progress.toFixed(0)}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* XP Particles */}
          {isAnimating && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-0 left-1/4 w-1 h-1 bg-yellow-400 rounded-full animate-xp-gain" />
              <div
                className="absolute top-0 left-1/2 w-1 h-1 bg-yellow-300 rounded-full animate-xp-gain"
                style={{ animationDelay: "0.2s" }}
              />
              <div
                className="absolute top-0 left-3/4 w-1 h-1 bg-yellow-400 rounded-full animate-xp-gain"
                style={{ animationDelay: "0.4s" }}
              />
            </div>
          )}
        </div>

        {/* Next Level Info */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-2 text-gray-600">
            <Sword className="w-4 h-4" />
            <span>Next Level:</span>
          </div>
          <div className="text-right">
            {nextLevelXP - currentXP > 0 ? (
              <div>
                <span className="font-bold text-primary-600">
                  {(nextLevelXP - currentXP).toLocaleString()} XP
                </span>
                <span className="text-gray-500 ml-1">to go</span>
              </div>
            ) : (
              <span className="font-bold text-green-600">Max Level!</span>
            )}
          </div>
        </div>

        {/* Level Up Animation */}
        {isAnimating && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-gradient-gold text-white px-6 py-3 rounded-lg font-bold text-lg animate-level-up shadow-glow-gold">
              🎉 LEVEL UP! 🎉
            </div>
          </div>
        )}
      </div>

      {/* Rank Progression Preview */}
      <div className="bg-gray-50 rounded-lg p-3">
        <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
          <Shield className="w-4 h-4 mr-1" />
          Rank Progression
        </h4>
        <div className="flex items-center space-x-2 overflow-x-auto">
          {heroRanks.map((rank, index) => (
            <div
              key={rank.minLevel}
              className={clsx(
                "flex flex-col items-center p-2 rounded min-w-0 flex-shrink-0",
                level >= rank.minLevel
                  ? "bg-white border-2 border-primary-300"
                  : "bg-gray-100 border border-gray-300 opacity-50"
              )}
            >
              <span className="text-lg">{rank.icon}</span>
              <span className="text-xs font-semibold text-center">Lv.{rank.minLevel}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

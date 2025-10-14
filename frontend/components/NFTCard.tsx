/**
 * NFT Card Component - FarmQuest RPG Style
 * Displays NFT heroes with medieval card design and RPG attributes
 */

"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { Sword, Shield, Star, Zap } from "lucide-react";

interface NFTCardProps {
  tokenId: number;
  rarity: "Common" | "Rare" | "Epic" | "Legendary";
  multiplier: number;
  _metadataUri?: string;
  mintedAt?: string;
  className?: string;
  // Extended RPG properties
  heroName?: string;
  heroClass?: string;
  level?: number;
  experience?: number;
  strength?: number;
  defense?: number;
  luck?: number;
  currentZone?: string;
  isActive?: boolean;
}

const rarityStyles = {
  Common: {
    border: "border-rarity-common",
    bg: "bg-gradient-to-br from-gray-100 to-gray-200",
    glow: "shadow-lg",
    text: "text-rarity-common",
    accent: "bg-gray-500",
  },
  Rare: {
    border: "border-rarity-rare",
    bg: "bg-gradient-to-br from-blue-100 to-blue-200",
    glow: "shadow-lg shadow-blue-200",
    text: "text-rarity-rare",
    accent: "bg-blue-500",
  },
  Epic: {
    border: "border-rarity-epic",
    bg: "bg-gradient-to-br from-purple-100 to-purple-200",
    glow: "shadow-lg shadow-purple-200",
    text: "text-rarity-epic",
    accent: "bg-purple-500",
  },
  Legendary: {
    border: "border-rarity-legendary",
    bg: "bg-gradient-to-br from-yellow-100 to-yellow-200",
    glow: "shadow-glow-gold animate-glow",
    text: "text-rarity-legendary",
    accent: "bg-yellow-500",
  },
};

const classIcons = {
  Farmer: "🌾",
  Warrior: "⚔️",
  Mage: "🔮",
  Rogue: "🗡️",
  Paladin: "🛡️",
};

const zoneColors = {
  "Green Pastures": "text-zone-green",
  "Mystic Forest": "text-zone-mystic",
  "Dragon's Valley": "text-zone-dragon",
};

export function NFTCard({
  tokenId,
  rarity,
  multiplier,
  _metadataUri,
  mintedAt,
  className,
  heroName,
  heroClass = "Farmer",
  level = 1,
  experience = 0,
  strength = 10,
  defense = 10,
  luck = 10,
  currentZone = "Green Pastures",
  isActive = false,
}: NFTCardProps) {
  const [showDetails, setShowDetails] = useState(false);
  const style = rarityStyles[rarity];
  const classIcon = classIcons[heroClass as keyof typeof classIcons] || "🌾";
  const multiplierDisplay = (multiplier / 100).toFixed(1);
  const displayName = heroName || `Hero Farmer #${tokenId}`;
  // Calculate level progress
  const nextLevelXP = Math.pow(level + 1, 2) * 50;
  const currentLevelXP = Math.pow(level, 2) * 50;
  const progressXP = experience - currentLevelXP;
  const neededXP = nextLevelXP - currentLevelXP;
  const xpProgress = Math.max(0, Math.min(100, (progressXP / neededXP) * 100));

  return (
    <div className={clsx("relative group", className)}>
      {/* Card Container */}
      <div
        className={clsx(
          "relative bg-parchment-texture rounded-medieval overflow-hidden",
          "border-2 transition-all duration-300 cursor-pointer",
          "hover:scale-105 hover:-translate-y-1",
          style.border,
          style.glow,
          isActive && "ring-4 ring-primary-500 ring-opacity-50"
        )}
        onClick={() => setShowDetails(!showDetails)}
      >
        {/* Rarity Glow Overlay */}
        <div className={clsx("absolute inset-0 opacity-10", style.bg)} />
        {/* Active Hero Badge */}
        {isActive && (
          <div className="absolute -top-2 -right-2 z-20">
            <div className="bg-primary-500 text-white text-xs px-2 py-1 rounded-full font-bold animate-pulse">
              ACTIVE
            </div>
          </div>
        )}

        {/* Hero Portrait */}
        <div className="relative h-32 bg-gradient-to-br from-medieval-stone to-medieval-copper flex items-center justify-center overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 bg-parchment-texture opacity-30" />
          {/* Hero Icon */}
          <div className="relative z-10 text-center">
            <div className="text-4xl mb-1 animate-float">{classIcon}</div>
            <div
              className={clsx("text-xs font-bold px-2 py-1 rounded", style.accent, "text-white")}
            >
              Lv.{level}
            </div>
          </div>

          {/* Legendary Sparkles */}
          {rarity === "Legendary" && (
            <div className="absolute inset-0 pointer-events-none">
              <Star className="absolute top-2 left-2 w-3 h-3 text-yellow-400 animate-pulse" />
              <Star
                className="absolute top-4 right-3 w-2 h-2 text-yellow-300 animate-pulse"
                style={{ animationDelay: "0.5s" }}
              />
              <Star
                className="absolute bottom-3 left-4 w-2 h-2 text-yellow-400 animate-pulse"
                style={{ animationDelay: "1s" }}
              />
            </div>
          )}
        </div>

        {/* Hero Info */}
        <div className="relative p-3 bg-white bg-opacity-90 space-y-2">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-sm text-medieval-ink truncate">{displayName}</h3>
              <div className={clsx("text-xs font-semibold", style.text)}>
                {rarity} {heroClass}
              </div>
            </div>
            <div className="text-right ml-2">
              <div className="text-xs text-gray-600">#{tokenId}</div>
            </div>
          </div>
          <div className="text-xs text-gray-500">Class: {heroClass}</div>
          <div className="text-xs text-gray-500">Level: {level}</div>
          <div className="text-xs text-gray-500">Strength: {strength}</div>
          <div className="text-xs text-gray-500">Defense: {defense}</div>
          <div className="text-xs text-gray-500">Luck: {luck}</div>
          <div className="text-xs text-gray-500">Multiplier: {multiplierDisplay}x</div>

          {/* XP Progress (if level > 1 or has experience) */}
          {(level > 1 || experience > 0) && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-gray-600">
                <span>XP</span>
                <span>
                  {progressXP}/{neededXP}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className="bg-gradient-emerald h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${xpProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-1 text-center">
            <div className="bg-red-50 rounded px-1 py-1">
              <Sword className="w-3 h-3 mx-auto text-red-600 mb-0.5" />
              <div className="text-xs font-bold text-red-700">{strength}</div>
            </div>
            <div className="bg-blue-50 rounded px-1 py-1">
              <Shield className="w-3 h-3 mx-auto text-blue-600 mb-0.5" />
              <div className="text-xs font-bold text-blue-700">{defense}</div>
            </div>
            <div className="bg-yellow-50 rounded px-1 py-1">
              <Star className="w-3 h-3 mx-auto text-yellow-600 mb-0.5" />
              <div className="text-xs font-bold text-yellow-700">{luck}</div>
            </div>
          </div>

          {/* Yield Boost */}
          <div className="bg-emerald-50 rounded-lg p-2 text-center">
            <div className="flex items-center justify-center space-x-1">
              <Zap className="w-3 h-3 text-emerald-600" />
              <span className="text-xs font-semibold text-emerald-700">
                +{((multiplier / 100 - 1) * 100).toFixed(0)}% Yield
              </span>
            </div>
          </div>

          {/* Current Zone */}
          <div className="text-center">
            <div className="text-xs text-gray-500">Currently in</div>
            <div
              className={clsx(
                "text-xs font-bold",
                zoneColors[currentZone as keyof typeof zoneColors] || "text-gray-700"
              )}
            >
              {currentZone}
            </div>
          </div>

          {/* Minted Date */}
          {mintedAt && (
            <div className="text-xs text-gray-400 text-center border-t pt-2">
              Recruited: {new Date(mintedAt).toLocaleDateString()}
            </div>
          )}
        </div>

        {/* Hover Details Overlay */}
        {showDetails && (
          <div className="absolute inset-0 bg-black bg-opacity-90 text-white p-3 flex flex-col justify-center space-y-2 z-10">
            <div className="text-center">
              <h4 className="font-bold text-sm mb-2">{displayName}</h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>Class: {heroClass}</div>
                <div>Level: {level}</div>
                <div>Strength: {strength}</div>
                <div>Defense: {defense}</div>
                <div>Luck: {luck}</div>
                <div>Multiplier: {multiplierDisplay}x</div>
              </div>
              <div className="mt-2 text-xs text-gray-300">Click again to close</div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Particles for Legendary */}
      {rarity === "Legendary" && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1 left-1 w-1 h-1 bg-yellow-400 rounded-full animate-float" />
          <div
            className="absolute top-3 right-2 w-1 h-1 bg-yellow-300 rounded-full animate-float"
            style={{ animationDelay: "1s" }}
          />
          <div
            className="absolute bottom-4 left-3 w-1 h-1 bg-yellow-400 rounded-full animate-float"
            style={{ animationDelay: "2s" }}
          />
        </div>
      )}
    </div>
  );
}

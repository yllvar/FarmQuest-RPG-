/**
 * FarmQuest Landing Page - RPG Adventure Theme
 * "Farm. Level Up. Conquer the Yieldverse."
 */

import Link from "next/link";
import { ArrowRight, Sword, Crown, Map, Star, Zap, Shield } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-tavern relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-parchment-texture opacity-10" />
      <div className="absolute top-20 left-10 text-6xl opacity-20 animate-float">🏰</div>
      <div
        className="absolute top-40 right-20 text-4xl opacity-20 animate-float"
        style={{ animationDelay: "1s" }}
      >
        ⚔️
      </div>
      <div
        className="absolute bottom-20 left-20 text-5xl opacity-20 animate-float"
        style={{ animationDelay: "2s" }}
      >
        🌾
      </div>

      <div className="relative z-10 container mx-auto px-4 py-16">
        <div className="max-w-6xl mx-auto text-center space-y-12">
          {/* Hero Section */}
          <div className="space-y-8">
            <div className="flex justify-center mb-8">
              <div className="relative">
                <div className="text-8xl animate-float">🏰</div>
                <div className="absolute inset-0 text-8xl animate-pulse opacity-50">🏰</div>
              </div>
            </div>

            <h1 className="text-6xl md:text-7xl font-bold text-primary-500 text-glow-strong font-medieval">
              FarmQuest
            </h1>

            <p className="text-2xl md:text-3xl font-bold text-medieval-parchment mb-4">
              "Farm. Level Up. Conquer the Yieldverse."
            </p>

            <p className="text-xl text-medieval-parchment max-w-3xl mx-auto leading-relaxed">
              Embark on the ultimate DeFi adventure! Stake tokens to gain XP, recruit mighty Hero
              Farmers, and battle for supremacy in the yield farming realms of BSC.
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <Link
              href="/dashboard"
              className="group px-10 py-4 bg-gradient-gold text-white rounded-medieval font-bold text-lg hover:shadow-glow-gold transition-all duration-300 flex items-center gap-3 shadow-medieval border-2 border-yellow-600"
            >
              <Sword className="w-6 h-6 group-hover:animate-bounce" />
              Begin Your Quest
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/leaderboard"
              className="px-10 py-4 bg-parchment-texture border-2 border-medieval-bronze rounded-medieval font-bold text-lg text-medieval-ink hover:shadow-medieval transition-all duration-300 flex items-center gap-3"
            >
              <Crown className="w-6 h-6 text-yellow-600" />
              Hall of Fame
            </Link>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mt-20">
            {/* Stake & Level Up */}
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-8 shadow-medieval hover:shadow-glow-emerald transition-all duration-300 group">
              <div className="text-5xl mb-6 group-hover:animate-bounce">🌾</div>
              <h3 className="text-xl font-bold mb-4 text-medieval-ink">Stake & Level Up</h3>
              <p className="text-gray-700 leading-relaxed">
                Stake BNB tokens in mystical farming zones to gain XP and level up your hero. Unlock
                higher zones for greater rewards!
              </p>
              <div className="mt-4 flex items-center text-emerald-600 font-semibold">
                <Zap className="w-4 h-4 mr-2" />
                <span>Earn XP & Rewards</span>
              </div>
            </div>

            {/* Recruit Heroes */}
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-8 shadow-medieval hover:shadow-glow-mystic transition-all duration-300 group">
              <div className="text-5xl mb-6 group-hover:animate-bounce">⚔️</div>
              <h3 className="text-xl font-bold mb-4 text-medieval-ink">Recruit Hero Farmers</h3>
              <p className="text-gray-700 leading-relaxed">
                Mint powerful NFT heroes with unique abilities and yield multipliers. Equip them
                with legendary gear to maximize your farming power!
              </p>
              <div className="mt-4 flex items-center text-purple-600 font-semibold">
                <Shield className="w-4 h-4 mr-2" />
                <span>Boost Your APY</span>
              </div>
            </div>

            {/* Conquer Zones */}
            <div className="bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-8 shadow-medieval hover:shadow-glow-dragon transition-all duration-300 group">
              <div className="text-5xl mb-6 group-hover:animate-bounce">🏆</div>
              <h3 className="text-xl font-bold mb-4 text-medieval-ink">Conquer the Leaderboard</h3>
              <p className="text-gray-700 leading-relaxed">
                Battle other farmers for leaderboard supremacy! Complete quests, earn badges, and
                claim your place among the legendary yield masters.
              </p>
              <div className="mt-4 flex items-center text-yellow-600 font-semibold">
                <Star className="w-4 h-4 mr-2" />
                <span>Earn Glory & Badges</span>
              </div>
            </div>
          </div>

          {/* Zone Preview */}
          <div className="mt-20 bg-parchment-texture rounded-medieval border-2 border-medieval-bronze p-8 shadow-medieval">
            <h2 className="text-3xl font-bold text-medieval-ink mb-8 flex items-center justify-center">
              <Map className="w-8 h-8 mr-3 text-primary-600" />
              Explore the Yieldverse
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center p-6 bg-gradient-to-br from-green-100 to-green-200 rounded-lg border-2 border-green-400">
                <div className="text-4xl mb-3">🌾</div>
                <h4 className="font-bold text-green-800">Green Pastures</h4>
                <p className="text-sm text-green-700">Safe farming for beginners</p>
                <div className="mt-2 text-xs text-green-600">Base APY + Hero Boosts</div>
              </div>
              <div className="text-center p-6 bg-gradient-to-br from-purple-100 to-purple-200 rounded-lg border-2 border-purple-400">
                <div className="text-4xl mb-3">🌲</div>
                <h4 className="font-bold text-purple-800">Mystic Forest</h4>
                <p className="text-sm text-purple-700">Enchanted yields await</p>
                <div className="mt-2 text-xs text-purple-600">+2% APY Bonus</div>
              </div>
              <div className="text-center p-6 bg-gradient-to-br from-red-100 to-red-200 rounded-lg border-2 border-red-400">
                <div className="text-4xl mb-3">🐉</div>
                <h4 className="font-bold text-red-800">Dragon's Valley</h4>
                <p className="text-sm text-red-700">High risk, legendary rewards</p>
                <div className="mt-2 text-xs text-red-600">+5% APY Bonus</div>
              </div>
            </div>
          </div>

          {/* Call to Adventure */}
          <div className="mt-16 p-8 bg-gradient-gold rounded-medieval border-2 border-yellow-600 shadow-glow-gold">
            <h2 className="text-3xl font-bold text-white mb-4">Ready to Begin Your Adventure?</h2>
            <p className="text-yellow-100 text-lg mb-6">
              Join thousands of Hero Farmers already conquering the Yieldverse!
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center px-8 py-3 bg-white text-yellow-600 rounded-lg font-bold text-lg hover:bg-yellow-50 transition-colors shadow-lg"
            >
              <Sword className="w-5 h-5 mr-2" />
              Enter the Tavern
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

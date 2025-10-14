/**
 * Navigation Component - FarmQuest RPG Style
 * Medieval tavern-style navigation with fantasy theming
 */

"use client";

import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Trophy, Home, Scroll, Sword } from "lucide-react";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

export function Navigation() {
  const pathname = usePathname();

  const navItems = [
    {
      href: "/dashboard",
      label: "Hero's Tavern",
      icon: Home,
      emoji: "🏰",
      description: "Your farming headquarters",
    },
    {
      href: "/leaderboard",
      label: "Hall of Fame",
      icon: Trophy,
      emoji: "🏆",
      description: "Top farmers leaderboard",
    },
    {
      href: "/nfts",
      label: "Hero Barracks",
      icon: Sword,
      emoji: "⚔️",
      description: "Manage your heroes",
    },
  ];

  return (
    <nav className="bg-gradient-tavern border-b-2 border-medieval-bronze shadow-medieval">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <Link
              href="/"
              className="flex items-center space-x-3 group hover:scale-105 transition-transform duration-200"
            >
              <div className="relative">
                <div className="text-3xl animate-float">🏰</div>
                {/* Glow effect */}
                <div className="absolute inset-0 text-3xl animate-pulse opacity-50">🏰</div>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-primary-500 text-glow">FarmQuest</h1>
                <p className="text-xs text-medieval-parchment font-medieval">
                  Farm. Level Up. Conquer the Yieldverse.
                </p>
              </div>
            </Link>
          </div>

          {/* Navigation Items */}
          <div className="hidden md:flex items-center space-x-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "group relative flex items-center space-x-2 px-4 py-3 rounded-medieval transition-all duration-200",
                    "hover:bg-white hover:bg-opacity-20 hover:shadow-medieval",
                    isActive
                      ? "bg-white bg-opacity-30 shadow-inset-medieval text-primary-500"
                      : "text-medieval-parchment hover:text-white"
                  )}
                  title={item.description}
                >
                  <span className="text-lg">{item.emoji}</span>
                  <Icon className="w-4 h-4" />
                  <span className="font-semibold text-sm">{item.label}</span>

                  {/* Active indicator */}
                  {isActive && (
                    <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2">
                      <div className="w-2 h-2 bg-primary-500 rounded-full animate-pulse" />
                    </div>
                  )}

                  {/* Hover tooltip */}
                  <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 px-2 py-1 bg-black text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                    {item.description}
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Wallet Connection */}
          <div className="flex items-center space-x-4">
            {/* Quest notification (placeholder) */}
            <div className="relative hidden lg:block">
              <button className="p-2 text-medieval-parchment hover:text-white transition-colors">
                <Scroll className="w-5 h-5" />
                {/* Notification badge */}
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-500 rounded-full animate-pulse" />
              </button>
            </div>

            {/* Custom styled wallet button container */}
            <div className="bg-white bg-opacity-10 rounded-medieval p-1 backdrop-blur-sm">
              <ConnectButton />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className="md:hidden border-t border-medieval-bronze bg-black bg-opacity-20">
        <div className="container mx-auto px-4 py-2">
          <div className="flex justify-around">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={clsx(
                    "flex flex-col items-center space-y-1 px-3 py-2 rounded transition-colors",
                    isActive ? "text-primary-500" : "text-medieval-parchment hover:text-white"
                  )}
                >
                  <span className="text-lg">{item.emoji}</span>
                  <span className="text-xs font-semibold">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}

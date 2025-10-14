/**
 * Root Layout - Wagmi Provider Setup
 * DO NOT over-engineer — create a minimal, clear UI. Complex animations or elaborate state machines are out of scope for MVP.
 */

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Navigation } from "@/components/Navigation";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "BSC Farming - Gamified Yield Farming",
  description: "Stake tokens, earn XP, collect NFT boosts, and climb the leaderboard",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <div className="min-h-screen flex flex-col">
            <Navigation />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-gray-200 py-6">
              <div className="container mx-auto px-4 text-center text-sm text-gray-600">
                <p>BSC Gamified Farming • MVP • {new Date().getFullYear()}</p>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  );
}

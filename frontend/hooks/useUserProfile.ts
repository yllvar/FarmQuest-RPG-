/**
 * User Profile Hook - Fetches from Backend API
 * DO NOT over-engineer — simple SWR-like pattern with fetch
 */

"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";

interface UserProfile {
  wallet_address: string;
  username?: string;
  total_xp: number;
  level: number;
  rank: number;
  badge_count: number;
  nft_count: number;
  nfts: Array<{
    token_id: number;
    rarity: string;
    multiplier: number;
    metadata_uri: string;
  }>;
  badges: Array<{
    badge_name: string;
    earned_at: string;
  }>;
  recent_activity: Array<{
    action: string;
    xp_amount: number;
    timestamp: string;
  }>;
}

export function useUserProfile() {
  const { address } = useAccount();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    if (!address) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user?wallet=${address}`);

      if (!response.ok) {
        if (response.status === 404) {
          setProfile(null);
          return;
        }
        throw new Error("Failed to fetch profile");
      }

      const data = await response.json();
      setProfile(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [address]);

  return { profile, isLoading, error, refetch: fetchProfile };
}

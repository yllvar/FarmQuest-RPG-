/**
 * Supabase Client Configuration
 * DO NOT over-engineer. Use server-side client with service role for backend operations.
 */

import { createClient } from "@supabase/supabase-js";

if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
  throw new Error("Missing env.NEXT_PUBLIC_SUPABASE_URL");
}

if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Missing env.SUPABASE_SERVICE_ROLE_KEY");
}

/**
 * Server-side Supabase client with service role
 * Use this for backend operations that bypass RLS
 */
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

/**
 * Database types (auto-generated or manually defined)
 */
export interface User {
  id: string;
  wallet_address: string;
  username: string | null;
  total_xp: number;
  level: number;
  created_at: string;
  updated_at: string;
}

export interface XPLog {
  id: number;
  wallet_address: string;
  action: "STAKE" | "WITHDRAW" | "CLAIM" | "NFT_MINT";
  xp_amount: number;
  tx_hash: string;
  block_number: number | null;
  contract_address: string | null;
  timestamp: string;
}

export interface NFT {
  token_id: number;
  owner_address: string;
  rarity: "Common" | "Rare" | "Epic" | "Legendary";
  multiplier: number;
  metadata_uri: string;
  contract_address: string;
  minted_at: string;
  updated_at: string;
}

export interface Badge {
  id: string;
  wallet_address: string;
  badge_name: string;
  badge_description: string | null;
  image_url: string | null;
  xp_threshold: number | null;
  earned_at: string;
}

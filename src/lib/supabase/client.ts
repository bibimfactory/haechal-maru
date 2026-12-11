"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseEnabled, supabaseKey, supabaseUrl } from "./env";

let client: SupabaseClient | null = null;

/** 브라우저용 Supabase 클라이언트. 설정이 없으면 null 이에요. */
export function getSupabase(): SupabaseClient | null {
  if (!supabaseEnabled) return null;
  if (!client) client = createBrowserClient(supabaseUrl, supabaseKey);
  return client;
}

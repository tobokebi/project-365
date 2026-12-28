import { createClient, type SupabaseClient } from "@supabase/supabase-js";

declare global {
  interface Window {
    __PROJECT365_SUPABASE_CONFIG__?: {
      url?: string;
      anonKey?: string;
    };
  }
}

let browserClient: SupabaseClient | null | undefined;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClient !== undefined) return browserClient;
  if (typeof window === "undefined") return null;

  const { url, anonKey } = window.__PROJECT365_SUPABASE_CONFIG__ ?? {};
  if (!url || !anonKey) {
    browserClient = null;
    return browserClient;
  }

  browserClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  return browserClient;
}

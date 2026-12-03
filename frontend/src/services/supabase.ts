import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuthStorageController } from "../utils/authStorage.ts";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const authStorageController = createAuthStorageController(
  typeof window !== "undefined" ? window.localStorage : null,
  typeof window !== "undefined" ? window.sessionStorage : null
);

export const getRememberSession = authStorageController.getRememberSession;
export const setRememberSession = authStorageController.setRememberSession;

let clientPromise: Promise<SupabaseClient | null> | null = null;

/**
 * Checks synchronously whether a returning Supabase session or OAuth/recovery
 * callback is present so first-time guests on `/` avoid downloading the
 * 230 KB Supabase SDK on initial paint.
 */
export function hasStoredSupabaseSession(): boolean {
  if (!isSupabaseConfigured || typeof window === "undefined") return false;
  try {
    const { hash, search } = window.location;
    if (
      hash.includes("access_token=") ||
      hash.includes("type=recovery") ||
      search.includes("code=")
    ) {
      return true;
    }
    for (const store of [window.localStorage, window.sessionStorage]) {
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (key && key.startsWith("sb-") && key.endsWith("-auth-token")) {
          const val = store.getItem(key);
          if (val && val !== "null") return true;
        }
      }
    }
  } catch {
    return false;
  }
  return false;
}

/** Lazily loads and caches the Supabase client singleton on first demand. */
export function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js")
      .then(({ createClient }) =>
        createClient(supabaseUrl, supabaseAnonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            storage: authStorageController.storage,
          },
        })
      )
      .catch(() => {
        clientPromise = null;
        return null;
      });
  }
  return clientPromise;
}

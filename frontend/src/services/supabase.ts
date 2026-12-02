import { createClient } from "@supabase/supabase-js";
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

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: authStorageController.storage,
      },
    })
  : null;

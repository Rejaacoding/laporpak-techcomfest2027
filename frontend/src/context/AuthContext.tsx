import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  getSupabaseClient,
  hasStoredSupabaseSession,
  isSupabaseConfigured,
  setRememberSession,
} from "../services/supabase.ts";
import { humanizeError } from "../utils/humanize.js";
import {
  clearJurySessionState,
  getAuthMe,
  getJurySessionState,
  hasPendingJuryUrlToken,
  JURY_ROLE_KEY,
  JURY_TOKEN_KEY,
} from "../services/api.js";

export type UserRole = "WARGA" | "ADMIN_DINAS";

export interface AuthUserProfile {
  aliasName: string;
  role: UserRole;
  departmentId: string | null;
  departmentName?: string | null;
  departmentShortName?: string | null;
  trustScore: number;
  frozenUntil: string | null;
  cooldownUntil: string | null;
  activeTicketCount?: number;
  juryMode?: boolean;
}

interface AuthContextValue {
  user: AuthUserProfile | null;
  accountEmail: string | null;
  accessToken: string | null;
  isJuryMode: boolean;
  loading: boolean;
  sessionExpired: boolean;
  passwordRecovery: boolean;
  clearSessionExpired: () => void;
  clearPasswordRecovery: () => void;
  signInWithPassword: (email: string, password: string, rememberMe?: boolean) => Promise<AuthUserProfile>;
  signUpWarga: (email: string, password: string) => Promise<{ needsEmailConfirm: boolean; profile?: AuthUserProfile }>;
  signInWithGoogle: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: (tokenOverride?: string) => Promise<AuthUserProfile | null>;
  switchJuryRole: (roleKey: string, juryTokenOverride?: string) => Promise<AuthUserProfile | null>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  accountEmail: null,
  accessToken: null,
  isJuryMode: false,
  loading: true,
  sessionExpired: false,
  passwordRecovery: false,
  clearSessionExpired: () => {},
  clearPasswordRecovery: () => {},
  signInWithPassword: async () => {
    throw new Error("AuthProvider belum terpasang.");
  },
  signUpWarga: async () => {
    throw new Error("AuthProvider belum terpasang.");
  },
  signInWithGoogle: async () => {
    throw new Error("AuthProvider belum terpasang.");
  },
  requestPasswordReset: async () => {
    throw new Error("AuthProvider belum terpasang.");
  },
  updatePassword: async () => {
    throw new Error("AuthProvider belum terpasang.");
  },
  signOut: async () => {},
  refreshProfile: async () => null,
  switchJuryRole: async () => null,
});

async function fetchMe(
  token: string | null,
  juryOverride?: { juryToken?: string; juryRole?: string }
): Promise<AuthUserProfile> {
  const data = (await getAuthMe(token || undefined, juryOverride)) || {};
  return {
    aliasName: data.aliasName,
    role: data.role,
    departmentId: data.departmentId ?? null,
    departmentName: data.departmentName ?? null,
    departmentShortName: data.departmentShortName ?? null,
    trustScore: Number(data.trustScore ?? 0.5),
    frozenUntil: data.frozenUntil ?? null,
    cooldownUntil: data.cooldownUntil ?? null,
    activeTicketCount: data.activeTicketCount,
    juryMode: Boolean(data.juryMode),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => {
    const { juryToken } = getJurySessionState();
    return Boolean(juryToken) || hasPendingJuryUrlToken() || hasStoredSupabaseSession();
  });
  const authSubscriptionRef = useRef<{ unsubscribe: () => void } | null>(null);
  const mountedRef = useRef(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [passwordRecovery, setPasswordRecovery] = useState(() =>
    typeof window !== "undefined" ? window.location.hash.includes("type=recovery") : false
  );

  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);
  const clearPasswordRecovery = useCallback(() => setPasswordRecovery(false), []);

  const syncWithBackend = useCallback(async (token: string | null) => {
    if (!token) {
      setUser(null);
      setAccessToken(null);
      return null;
    }

    try {
      const profile = await fetchMe(token);
      setAccessToken(token);
      setUser(profile);
      setSessionExpired(false);
      return profile;
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 401) {
        // Token expired/invalid: sign out Supabase without touching local draft storage
        setSessionExpired(true);
        const client = await getSupabaseClient();
        await client?.auth.signOut().catch(() => {});
      }
      setUser(null);
      setAccessToken(null);
      throw err;
    }
  }, []);

  const ensureAuthListener = useCallback(
    async () => {
      const client = await getSupabaseClient();
      if (!client || !mountedRef.current) return client;
      if (!authSubscriptionRef.current) {
        const { data: listener } = client.auth.onAuthStateChange(
          async (event, session) => {
            if (!mountedRef.current) return;
            if (event === "PASSWORD_RECOVERY") {
              setPasswordRecovery(true);
            }
            if (event === "SIGNED_OUT") {
              if (getJurySessionState().juryToken) return;
              setUser(null);
              setAccountEmail(null);
              setAccessToken(null);
              setPasswordRecovery(false);
              return;
            }
            if (getJurySessionState().juryToken || hasPendingJuryUrlToken()) {
              return;
            }
            setAccountEmail(session?.user?.email ?? null);
            const token = session?.access_token ?? null;
            if (token) {
              await syncWithBackend(token).catch(() => {});
            }
          }
        );
        authSubscriptionRef.current = listener.subscription;
      }
      return client;
    },
    [syncWithBackend]
  );

  useEffect(() => {
    mountedRef.current = true;
    const { juryToken, juryRole } = getJurySessionState();
    const pendingJuryUrl = hasPendingJuryUrlToken();
    const shouldCheckSupabase =
      !juryToken && !pendingJuryUrl && isSupabaseConfigured && hasStoredSupabaseSession();

    if (!shouldCheckSupabase) {
      if (juryToken) {
        fetchMe(null, { juryToken, juryRole })
          .then((profile) => {
            if (mountedRef.current) setUser(profile);
          })
          .catch((err) => {
            if ((err as { status?: number })?.status === 401) {
              clearJurySessionState();
              if (mountedRef.current) setUser(null);
            }
          })
          .finally(() => {
            if (mountedRef.current) setLoading(false);
          });
      } else {
        setLoading(false);
      }
      return () => {
        mountedRef.current = false;
        authSubscriptionRef.current?.unsubscribe();
        authSubscriptionRef.current = null;
      };
    }

    ensureAuthListener()
      .then(async (client) => {
        if (!mountedRef.current) return;
        if (getJurySessionState().juryToken || hasPendingJuryUrlToken()) return;
        if (!client) return;
        const { data } = await client.auth.getSession();
        if (!mountedRef.current) return;
        if (getJurySessionState().juryToken || hasPendingJuryUrlToken()) return;
        const token = data.session?.access_token ?? null;
        setAccountEmail(data.session?.user?.email ?? null);
        if (token) {
          await syncWithBackend(token).catch(() => {});
        }
      })
      .finally(() => {
        if (mountedRef.current) setLoading(false);
      });

    return () => {
      mountedRef.current = false;
      authSubscriptionRef.current?.unsubscribe();
      authSubscriptionRef.current = null;
    };
  }, [ensureAuthListener, syncWithBackend]);

  const signInWithPassword = useCallback(
    async (email: string, password: string, rememberMe = true) => {
      clearJurySessionState();
      const client = await ensureAuthListener();
      if (!client) {
        throw new Error("Layanan autentikasi belum dikonfigurasi.");
      }
      setRememberSession(rememberMe);
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        throw new Error(humanizeError(error));
      }
      const token = data.session?.access_token;
      if (!token) {
        throw new Error("Sesi masuk tidak ditemukan. Silakan coba lagi.");
      }
      setAccountEmail(data.user?.email ?? data.session?.user?.email ?? null);
      const profile = await syncWithBackend(token);
      if (!profile) {
        throw new Error("Gagal memuat profil akun. Silakan coba lagi.");
      }
      return profile;
    },
    [ensureAuthListener, syncWithBackend]
  );

  const signUpWarga = useCallback(
    async (email: string, password: string) => {
      clearJurySessionState();
      const client = await ensureAuthListener();
      if (!client) {
        throw new Error("Layanan autentikasi belum dikonfigurasi.");
      }
      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) {
        throw new Error(humanizeError(error));
      }
      const token = data.session?.access_token;
      if (!token) {
        return { needsEmailConfirm: true };
      }
      const profile = await syncWithBackend(token);
      return { needsEmailConfirm: false, profile: profile || undefined };
    },
    [ensureAuthListener, syncWithBackend]
  );

  const signInWithGoogle = useCallback(async () => {
    clearJurySessionState();
    const client = await ensureAuthListener();
    if (!client) {
      throw new Error("Layanan autentikasi belum dikonfigurasi.");
    }
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) {
      throw new Error(humanizeError(error));
    }
  }, [ensureAuthListener]);

  const requestPasswordReset = useCallback(async (email: string) => {
    const client = await ensureAuthListener();
    if (!client) {
      throw new Error("Layanan autentikasi belum dikonfigurasi.");
    }
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/login?mode=recovery`
        : undefined;
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) {
      throw new Error(humanizeError(error));
    }
  }, [ensureAuthListener]);

  const updatePassword = useCallback(async (newPassword: string) => {
    const client = await ensureAuthListener();
    if (!client) {
      throw new Error("Layanan autentikasi belum dikonfigurasi.");
    }
    const { error } = await client.auth.updateUser({
      password: newPassword,
    });
    if (error) {
      throw new Error(humanizeError(error));
    }
    setPasswordRecovery(false);
  }, [ensureAuthListener]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && (accessToken || hasStoredSupabaseSession())) {
      const client = await getSupabaseClient();
      await client?.auth.signOut().catch(() => {});
    }
    clearJurySessionState();
    setUser(null);
    setAccountEmail(null);
    setAccessToken(null);
    setSessionExpired(false);
    setPasswordRecovery(false);
  }, [accessToken]);

  const switchJuryRole = useCallback(
    async (roleKey: string, juryTokenOverride?: string) => {
      const state = getJurySessionState();
      const juryToken = juryTokenOverride || state.juryToken;
      if (!juryToken) return null;
      sessionStorage.setItem(JURY_TOKEN_KEY, juryToken);
      sessionStorage.setItem(JURY_ROLE_KEY, roleKey);
      const profile = await fetchMe(null, { juryToken, juryRole: roleKey });
      setAccessToken(null);
      setUser(profile);
      setSessionExpired(false);
      return profile;
    },
    []
  );

  const refreshProfile = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || accessToken;
      if (token) {
        return syncWithBackend(token);
      }
      const { juryToken, juryRole } = getJurySessionState();
      if (juryToken) {
        return switchJuryRole(juryRole, juryToken);
      }
      return null;
    },
    [accessToken, syncWithBackend, switchJuryRole]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        accountEmail,
        accessToken,
        isJuryMode: Boolean(user?.juryMode || getJurySessionState().juryToken),
        loading,
        sessionExpired,
        passwordRecovery,
        clearSessionExpired,
        clearPasswordRecovery,
        signInWithPassword,
        signUpWarga,
        signInWithGoogle,
        requestPasswordReset,
        updatePassword,
        signOut,
        refreshProfile,
        switchJuryRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

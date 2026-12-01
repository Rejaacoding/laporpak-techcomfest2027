export const REMEMBER_SESSION_KEY = "laporpak_remember_session";

export interface MinimalStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface AuthStorageController {
  getRememberSession: () => boolean;
  setRememberSession: (remember: boolean) => void;
  storage: MinimalStorage;
}

function safeRead(store: MinimalStorage | null, key: string): string | null {
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function safeWrite(store: MinimalStorage | null, key: string, value: string): void {
  if (!store) return;
  try {
    store.setItem(key, value);
  } catch {
    // Abaikan jika browser memblokir storage (mode privat/kuota penuh)
  }
}

function safeRemove(store: MinimalStorage | null, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Abaikan kegagalan hapus storage
  }
}

/**
 * Storage adapter untuk Supabase Auth agar opsi "Ingat saya" benar-benar menentukan
 * penyimpanan sesi antara localStorage (persisten) dan sessionStorage (hilang saat tab/browser ditutup).
 */
export function createAuthStorageController(
  localStore: MinimalStorage | null,
  sessionStore: MinimalStorage | null
): AuthStorageController {
  let rememberMemory = true;

  const getRememberSession = (): boolean => {
    const raw = safeRead(localStore, REMEMBER_SESSION_KEY);
    if (raw === "0") return false;
    if (raw === "1") return true;
    return rememberMemory;
  };

  const setRememberSession = (remember: boolean): void => {
    rememberMemory = Boolean(remember);
    safeWrite(localStore, REMEMBER_SESSION_KEY, rememberMemory ? "1" : "0");
  };

  const storage: MinimalStorage = {
    getItem(key: string): string | null {
      const primary = getRememberSession() ? localStore : sessionStore;
      const fallback = getRememberSession() ? sessionStore : localStore;
      return safeRead(primary, key) ?? safeRead(fallback, key);
    },
    setItem(key: string, value: string): void {
      const active = getRememberSession() ? localStore : sessionStore;
      const inactive = getRememberSession() ? sessionStore : localStore;
      safeWrite(active, key, value);
      safeRemove(inactive, key);
    },
    removeItem(key: string): void {
      safeRemove(localStore, key);
      safeRemove(sessionStore, key);
    },
  };

  return { getRememberSession, setRememberSession, storage };
}

export type MobileNavRole = "WARGA" | "ADMIN_DINAS";

export type BottomNavTabKey =
  | "beranda"
  | "antrean"
  | "peta"
  | "lapor"
  | "rapor"
  | "profil";

export interface NavUserLike {
  role?: MobileNavRole | string | null;
}

/**
 * Single source of truth for mobile navigation mode:
 * - Guest (!user): top navbar + burger menu only (no bottom bar)
 * - Logged-in WARGA / ADMIN_DINAS: bottom bar only (no burger menu)
 */
export function hasMobileBottomNav(user: NavUserLike | null | undefined): boolean {
  return Boolean(user);
}

export function getHomePathForUser(user: NavUserLike | null | undefined): string {
  return user?.role === "ADMIN_DINAS" ? "/dinas" : "/";
}

export function resolveBottomNavTab(
  user: NavUserLike | null | undefined,
  pathname: string,
  explicitTab?: BottomNavTabKey
): BottomNavTabKey | null {
  const isDinas = user?.role === "ADMIN_DINAS";

  if (explicitTab) {
    if (isDinas && (explicitTab === "beranda" || explicitTab === "lapor")) {
      return "antrean";
    }
    return explicitTab;
  }

  if (isDinas) {
    if (pathname.startsWith("/dinas/peta") || pathname.startsWith("/peta")) {
      return "peta";
    }
    if (pathname.startsWith("/dinas/catatan") || pathname.startsWith("/catatan")) {
      return "rapor";
    }
    if (pathname.startsWith("/profil") || pathname.startsWith("/login")) {
      return "profil";
    }
    if (pathname === "/dinas") {
      return "antrean";
    }
    return null;
  }

  if (pathname.startsWith("/lapor")) return "lapor";
  if (pathname.startsWith("/catatan")) return "rapor";
  if (pathname.startsWith("/peta")) return "peta";
  if (pathname.startsWith("/profil") || pathname.startsWith("/login")) return "profil";
  if (pathname === "/") return "beranda";
  return null;
}

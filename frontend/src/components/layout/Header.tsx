import { useCallback, useId, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.tsx";
import { useNavbarScroll } from "../../hooks/useNavbarScroll.ts";
import { getHomePathForUser, hasMobileBottomNav } from "../../utils/mobileNav.ts";
import { NotificationBell } from "./NotificationBell.tsx";
import {
  BurgerToggleButton,
  DEFAULT_NAV_ITEMS,
  MobileMenuDrawer,
  resolveVisibleNavItems,
} from "./MobileMenuDrawer.tsx";

export interface HeaderProps {
  /** Teks wilayah layanan di bawah logo */
  regionLabel?: string;
  /** Override status login (jika tidak diisi, membaca dari AuthContext) */
  aliasName?: string | null;
  /** Handler saat tombol Masuk diklik (default navigasi ke /login) */
  onLoginClick?: () => void;
  /** Handler saat lencana alias warga diklik (misal buka Profile Drawer) */
  onProfileClick?: () => void;
  /** Mengambang transparan saat di puncak halaman lalu memunculkan frosted glass saat di-scroll */
  transparentAtTop?: boolean;
  /** Nonaktifkan auto-hide saat scroll turun (default: aktif) */
  disableAutoHide?: boolean;
  /** Override tampil/sembunyi tombol menu burger (default: sembunyi saat BottomNavbar aktif) */
  showMenuButton?: boolean;
  className?: string;
}

/**
 * Citizen Mobile Header - transparent-at-top hero support, frosted glass on scroll,
 * auto-hide on downward scroll, alias/auth pill, and animated hamburger menu drawer.
 */
export function Header({
  aliasName,
  onLoginClick,
  onProfileClick,
  transparentAtTop = false,
  disableAutoHide = false,
  showMenuButton,
  className = "",
}: HeaderProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const menuId = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);

  const hasBottomNav = hasMobileBottomNav(user);
  const shouldShowMenu = showMenuButton ?? !hasBottomNav;
  const homePath = getHomePathForUser(user);

  const { scrolled, hidden } = useNavbarScroll({
    lockedVisible: (shouldShowMenu && menuOpen) || focusWithin,
    disableAutoHide,
    backdropThreshold: 14,
  });

  const isActiveRoute = useCallback(
    (to: string) => {
      if (to === "/" || to === "/dinas") return pathname === to;
      return pathname === to || pathname.startsWith(`${to}/`);
    },
    [pathname]
  );

  const visibleItems = useMemo(
    () => resolveVisibleNavItems(DEFAULT_NAV_ITEMS, user),
    [user]
  );

  const resolvedAlias =
    aliasName !== undefined
      ? aliasName
      : user?.role === "ADMIN_DINAS"
        ? `Admin · ${user.departmentShortName || "Dinas"}`
        : user?.aliasName ?? null;

  const handleLogin = () => {
    if (onLoginClick) {
      onLoginClick();
    } else {
      navigate("/login");
    }
  };

  const isFloatingTransparent = transparentAtTop && !scrolled;

  return (
    <>
      <header
        onFocusCapture={() => setFocusWithin(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setFocusWithin(false);
          }
        }}
        className={[
          "h-14 w-full px-4 z-40 flex items-center justify-between gap-2",
          "transition-[transform,opacity,background-color,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          transparentAtTop ? "fixed top-0 inset-x-0" : "sticky top-0",
          hidden ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100",
          isFloatingTransparent
            ? "bg-transparent border-b border-transparent shadow-none"
            : scrolled
              ? "bg-surface/80 backdrop-blur-xl backdrop-saturate-150 border-b border-line/80 shadow-card"
              : "bg-surface/95 backdrop-blur-md border-b border-line/70",
          className,
        ].join(" ")}
      >
        {/* Left: Brand Logo */}
        <Link
          to={homePath}
          className="inline-flex items-center gap-2 shrink-0 rounded-lg transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <img
            src="/mascots/logo.webp"
            alt="Logo LaporPAK!"
            width={328}
            height={166}
            className="h-10 w-auto object-contain shrink-0"
          />
        </Link>

        {/* Right: Guest "Masuk" / Notif Bell + Alias Pill + Animated Burger Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {resolvedAlias ? (
            <>
              <NotificationBell compact />
              <button
                type="button"
                onClick={onProfileClick || (() => navigate("/profil"))}
                aria-label={`Buka halaman profil ${resolvedAlias}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface/85 backdrop-blur-md border border-line px-2.5 py-[5px] text-fg shrink-0 transition duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer hover:border-brand/60"
              >
                <span
                  className="size-[7px] rounded-full bg-brand shrink-0"
                  aria-hidden="true"
                />
                <span className="font-mono font-medium text-[10px] leading-[14px] text-fg max-w-[110px] truncate">
                  {resolvedAlias}
                </span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              className="inline-flex items-center justify-center rounded-full bg-brand text-brand-fg px-4 h-9 text-xs font-head font-semibold shadow-card hover:brightness-110 active:scale-[0.97] transition duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer"
            >
              Masuk
            </button>
          )}

          {shouldShowMenu && (
            <BurgerToggleButton
              open={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              controlsId={menuId}
            />
          )}
        </div>
      </header>

      {shouldShowMenu && (
        <MobileMenuDrawer
          id={menuId}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          items={visibleItems}
          isActiveRoute={isActiveRoute}
          onProfileClick={onProfileClick}
        />
      )}
    </>
  );
}

export default Header;

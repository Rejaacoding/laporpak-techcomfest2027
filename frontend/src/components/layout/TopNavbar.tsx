import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { useNavbarScroll } from "../../hooks/useNavbarScroll.ts";
import { getHomePathForUser, hasMobileBottomNav } from "../../utils/mobileNav.ts";
import { CitizenOnly } from "../auth/index.ts";
import { requestLogoutConfirm } from "./LogoutConfirmModal.tsx";
import { NotificationBell } from "./NotificationBell.tsx";
import {
  BurgerToggleButton,
  DEFAULT_NAV_ITEMS,
  MobileMenuDrawer,
  resolveVisibleNavItems,
  type TopNavbarNavItem,
} from "./MobileMenuDrawer.tsx";

export type { TopNavbarNavItem };

export interface TopNavbarProps {
  /** Label pengganti pada tombol profil kanan atas */
  profileLabel?: string;
  /** Aksi opsional saat tombol profil diklik (bawaan: buka laci profil) */
  onProfileClick?: () => void;
  /** Daftar menu kustom bila halaman ingin mengubah menu bawaan */
  navItems?: TopNavbarNavItem[];
  /** Mengambang transparan saat di puncak halaman lalu memunculkan frosted glass saat di-scroll */
  transparentAtTop?: boolean;
  /** Nonaktifkan auto-hide saat scroll turun (default: aktif) */
  disableAutoHide?: boolean;
  /** Override tampil/sembunyi tombol menu burger mobile (default: sembunyi saat BottomNavbar aktif) */
  showMenuButton?: boolean;
  className?: string;
}

/**
 * Unified Top Navigation Bar with centered capsule, sliding sticky-hover pill,
 * frosted glass scroll backdrop, auto-hide on downward scroll, and mobile burger menu.
 */
export function TopNavbar({
  profileLabel,
  onProfileClick,
  navItems = DEFAULT_NAV_ITEMS,
  transparentAtTop = false,
  disableAutoHide = false,
  showMenuButton,
  className = "",
}: TopNavbarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const menuId = useId();

  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [hoveredTo, setHoveredTo] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });
  const [pillTransitionEnabled, setPillTransitionEnabled] = useState(false);

  const shouldShowMenu = showMenuButton ?? !hasMobileBottomNav(user);
  const homePath = getHomePathForUser(user);

  const { scrolled, hidden } = useNavbarScroll({
    lockedVisible: (shouldShowMenu && mobileMenuOpen) || focusWithin,
    disableAutoHide,
  });

  const isActiveRoute = useCallback(
    (to: string) => {
      if (to === "/" || to === "/dinas") return pathname === to;
      return pathname === to || pathname.startsWith(`${to}/`);
    },
    [pathname]
  );

  const visibleItems = useMemo(
    () => resolveVisibleNavItems(navItems, user),
    [navItems, user]
  );

  const activeTo = useMemo(() => {
    const found = visibleItems.find((item) => isActiveRoute(item.targetTo));
    return found ? found.targetTo : null;
  }, [visibleItems, isActiveRoute]);

  const highlightedTo = hoveredTo ?? activeTo;

  const measurePill = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) return;
    const navEl = navRef.current;
    const targetEl = highlightedTo ? linkRefs.current[highlightedTo] : null;
    if (!navEl || !targetEl) {
      setPillStyle((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const left = targetEl.offsetLeft;
    const width = targetEl.offsetWidth;
    setPillStyle((prev) => {
      if (prev.visible && prev.left === left && prev.width === width) return prev;
      return { left, width, visible: width > 0 };
    });
  }, [highlightedTo]);

  useLayoutEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      measurePill();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [measurePill, visibleItems]);

  useEffect(() => {
    if (!pillStyle.visible) {
      setPillTransitionEnabled(false);
      return undefined;
    }
    const rafId = window.requestAnimationFrame(() => {
      setPillTransitionEnabled(true);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [pillStyle.visible]);

  useEffect(() => {
    window.addEventListener("resize", measurePill);
    const navEl = navRef.current;
    const ro = navEl && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measurePill) : null;
    if (navEl && ro) ro.observe(navEl);
    document.fonts?.ready.then(measurePill).catch(() => {});
    return () => {
      window.removeEventListener("resize", measurePill);
      ro?.disconnect();
    };
  }, [measurePill]);

  useEffect(() => {
    setHoveredTo(null);
  }, [pathname]);

  const resolvedProfileLabel =
    profileLabel ??
    (user?.role === "ADMIN_DINAS"
      ? `Admin · ${user.departmentShortName || user.departmentName || user.departmentId || "Dinas"}`
      : user?.aliasName || "Pengunjung Publik");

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
          "h-16 w-full px-4 md:px-6 z-40",
          "transition-[transform,opacity,background-color,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          transparentAtTop ? "fixed top-0 inset-x-0" : "sticky top-0",
          hidden ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100",
          isFloatingTransparent
            ? "bg-transparent border-b border-transparent shadow-none"
            : scrolled
              ? "bg-surface/80 backdrop-blur-xl backdrop-saturate-150 shadow-card border-b border-line/80"
              : "bg-surface/95 backdrop-blur-md border-b border-line/70",
          className,
        ].join(" ")}
      >
        <div className="max-w-[1440px] mx-auto h-full flex items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
          {/* Left: Brand Logo */}
          <Link
            to={homePath}
            className="inline-flex items-center gap-2.5 shrink-0 md:justify-self-start rounded-xl transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <img
              src="/mascots/logo.webp"
              alt="Logo LaporPAK!"
              width={328}
              height={166}
              className="h-9 md:h-11 w-auto object-contain shrink-0"
            />
          </Link>

          {/* Center: Floating Capsule Nav with Sticky Sliding Pill (Desktop) */}
          <nav
            ref={navRef}
            aria-label="Navigasi utama"
            onMouseLeave={() => setHoveredTo(null)}
            className={[
              "hidden md:inline-flex md:justify-self-center relative items-center gap-1 rounded-full border p-1 transition-[background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              isFloatingTransparent
                ? "bg-surface/80 backdrop-blur-xl backdrop-saturate-150 border-line/85 shadow-card"
                : scrolled
                  ? "bg-surface-2/80 backdrop-blur-md border-line/70 shadow-none"
                  : "bg-surface-2/90 border-line shadow-card",
            ].join(" ")}
          >
            <span
              aria-hidden="true"
              className={[
                "pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-brand shadow-sm motion-reduce:transition-none",
                pillTransitionEnabled
                  ? "transition-[transform,width,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  : "transition-none",
              ].join(" ")}
              style={{
                width: `${pillStyle.width}px`,
                transform: `translate3d(${pillStyle.left}px, 0, 0)`,
                opacity: pillStyle.visible ? 1 : 0,
              }}
            />

            {visibleItems.map((item) => {
              const active = isActiveRoute(item.targetTo);
              const isHighlighted = highlightedTo === item.targetTo;
              const linkEl = (
                <Link
                  key={item.to}
                  ref={(el) => {
                    linkRefs.current[item.targetTo] = el;
                  }}
                  to={item.targetTo}
                  onMouseEnter={() => setHoveredTo(item.targetTo)}
                  onFocus={() => setHoveredTo(item.targetTo)}
                  onBlur={() => setHoveredTo(null)}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "relative z-10 inline-flex items-center h-9 px-4 rounded-full",
                    "font-head font-semibold text-sm leading-5 whitespace-nowrap",
                    "transition-colors duration-200 motion-reduce:transition-none",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-2",
                    isHighlighted
                      ? "text-brand-fg"
                      : "text-fg-muted hover:text-fg",
                  ].join(" ")}
                >
                  {item.itemLabel}
                </Link>
              );

              if (item.citizenOnly) {
                return <CitizenOnly key={item.to}>{linkEl}</CitizenOnly>;
              }
              return linkEl;
            })}
          </nav>

          {/* Right: Profile Pill + Auth Pill Button + Mobile Burger */}
          <div className="flex items-center gap-2 shrink-0 md:justify-self-end">
            {user ? (
              <>
                <NotificationBell />

                <button
                  type="button"
                  onClick={onProfileClick || (() => navigate("/profil"))}
                  aria-label={`Buka halaman profil ${resolvedProfileLabel}`}
                  className="inline-flex items-center gap-2 h-10 pl-2 pr-3.5 py-1.5 rounded-full bg-surface/85 backdrop-blur-md border border-line text-fg cursor-pointer hover:bg-surface-2 transition duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  <span
                    className="size-[26px] rounded-full bg-brand text-brand-fg flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <User className="size-3.5" strokeWidth={2} />
                  </span>
                  <span className="font-head font-semibold text-xs leading-4 text-fg whitespace-nowrap max-w-[140px] sm:max-w-[170px] truncate">
                    {resolvedProfileLabel}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={requestLogoutConfirm}
                  aria-label="Keluar dari akun"
                  className="hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-line bg-surface/85 backdrop-blur-md text-fg font-head text-sm font-medium hover:bg-surface-2 transition duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg cursor-pointer"
                >
                  <LogOut className="size-4 shrink-0" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-full bg-brand text-brand-fg px-5 min-h-10 text-sm font-head font-semibold shadow-card hover:brightness-110 active:scale-[0.97] transition duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                Masuk
              </Link>
            )}

            {shouldShowMenu && (
              <BurgerToggleButton
                open={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                controlsId={menuId}
                className="md:hidden"
              />
            )}
          </div>
        </div>
      </header>

      {shouldShowMenu && (
        <MobileMenuDrawer
          id={menuId}
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          items={visibleItems}
          isActiveRoute={isActiveRoute}
          onProfileClick={onProfileClick}
        />
      )}
    </>
  );
}

export default TopNavbar;

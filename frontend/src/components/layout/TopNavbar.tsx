import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogOut, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { CitizenOnly } from "../auth/index.ts";
import { openProfileDrawer } from "./ProfileDrawer.tsx";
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
  /** Mengambang transparan saat di puncak halaman lalu memunculkan backdrop saat di-scroll */
  transparentAtTop?: boolean;
  className?: string;
}

/**
 * Unified Top Navigation Bar with centered capsule, sliding sticky-hover pill,
 * scroll-reactive transparent-to-solid transition, and responsive mobile burger menu.
 */
export function TopNavbar({
  profileLabel,
  onProfileClick,
  navItems = DEFAULT_NAV_ITEMS,
  transparentAtTop = false,
  className = "",
}: TopNavbarProps) {
  const { pathname } = useLocation();
  const { user, signOut } = useAuth();
  const menuId = useId();

  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [hoveredTo, setHoveredTo] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    visible: boolean;
  }>({ left: 0, width: 0, visible: false });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
    measurePill();
  }, [measurePill, visibleItems]);

  useEffect(() => {
    window.addEventListener("resize", measurePill);
    return () => window.removeEventListener("resize", measurePill);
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
        className={[
          "h-16 w-full px-4 md:px-6 z-30 transition-[background-color,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          transparentAtTop ? "fixed top-0 inset-x-0" : "sticky top-0",
          isFloatingTransparent
            ? "bg-transparent border-b border-transparent shadow-none"
            : scrolled
              ? "bg-surface/95 backdrop-blur-md shadow-card border-b border-line/70"
              : "bg-surface border-b border-transparent",
          className,
        ].join(" ")}
      >
        <div className="max-w-[1440px] mx-auto h-full flex items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <img
              src="/mascots/logo.webp"
              alt="Logo LaporPAK!"
              width={328}
              height={166}
              className="h-11 w-auto object-contain shrink-0"
            />
          </Link>

          {/* Center: Floating Capsule Nav with Sticky Sliding Pill (Desktop) */}
          <nav
            ref={navRef}
            aria-label="Navigasi utama"
            onMouseLeave={() => setHoveredTo(null)}
            className={[
              "hidden md:inline-flex relative items-center gap-1 rounded-full border border-line p-1 shadow-card transition-colors duration-300",
              isFloatingTransparent
                ? "bg-surface/90 backdrop-blur-md"
                : "bg-surface-2/85",
            ].join(" ")}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-brand transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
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
                    "font-head text-sm leading-5 whitespace-nowrap",
                    "transition-colors duration-200 motion-reduce:transition-none",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-2",
                    isHighlighted
                      ? "text-brand-fg font-semibold"
                      : "text-fg-muted font-medium hover:text-fg",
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
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={onProfileClick || openProfileDrawer}
                  aria-label={`Profil aktif: ${resolvedProfileLabel}`}
                  className="inline-flex items-center gap-2 h-10 pl-2 pr-3.5 py-1.5 rounded-full bg-surface/95 border border-line text-fg cursor-pointer hover:bg-surface-2 transition duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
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
                  onClick={signOut}
                  aria-label="Keluar dari akun"
                  className="hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-full border border-line bg-surface/95 text-fg font-head text-sm font-medium hover:bg-surface-2 transition duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg cursor-pointer"
                >
                  <LogOut className="size-4 shrink-0" aria-hidden="true" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-full bg-brand text-brand-fg px-5 min-h-10 text-sm font-head font-semibold shadow-card hover:brightness-110 active:brightness-95 transition duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                Masuk
              </Link>
            )}

            <BurgerToggleButton
              open={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              controlsId={menuId}
              className="md:hidden"
            />
          </div>
        </div>
      </header>

      <MobileMenuDrawer
        id={menuId}
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        items={visibleItems}
        isActiveRoute={isActiveRoute}
        onProfileClick={onProfileClick}
      />
    </>
  );
}

export default TopNavbar;

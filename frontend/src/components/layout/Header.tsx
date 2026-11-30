import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.tsx";
import { Button } from "../ui/index.js";
import { openProfileDrawer } from "./ProfileDrawer.tsx";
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
  /** Mengambang transparan saat di puncak halaman lalu memunculkan backdrop saat di-scroll */
  transparentAtTop?: boolean;
  className?: string;
}

/**
 * Citizen Mobile Header - transparent-at-top hero support, scroll backdrop transition,
 * alias/auth pill, and animated hamburger menu drawer.
 */
export function Header({
  aliasName,
  onLoginClick,
  onProfileClick,
  transparentAtTop = false,
  className = "",
}: HeaderProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const menuId = useId();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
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
    () => resolveVisibleNavItems(DEFAULT_NAV_ITEMS, user),
    [user]
  );

  const resolvedAlias =
    aliasName !== undefined ? aliasName : user?.aliasName ?? null;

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
        className={[
          "h-14 w-full px-4 z-30 flex items-center justify-between gap-2 transition-[background-color,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          transparentAtTop ? "fixed top-0 inset-x-0" : "sticky top-0",
          isFloatingTransparent
            ? "bg-transparent border-b border-transparent shadow-none"
            : scrolled
              ? "bg-surface/95 backdrop-blur-md border-b border-line shadow-card"
              : "bg-surface border-b border-line",
          className,
        ].join(" ")}
      >
        {/* Left: Brand Logo */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <img
            src="/mascots/logo.webp"
            alt="Logo LaporPAK!"
            width={328}
            height={166}
            className="h-10 w-auto object-contain shrink-0"
          />
        </Link>

        {/* Right: Guest "Masuk" / Alias Pill + Animated Burger Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {resolvedAlias ? (
            <button
              type="button"
              onClick={onProfileClick || openProfileDrawer}
              aria-label={`Buka profil warga ${resolvedAlias}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface/95 border border-line px-2.5 py-[5px] text-fg shrink-0 transition duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer hover:border-brand/60"
            >
              <span
                className="size-[7px] rounded-full bg-brand shrink-0"
                aria-hidden="true"
              />
              <span className="font-mono font-medium text-[10px] leading-[14px] text-fg max-w-[120px] truncate">
                {resolvedAlias}
              </span>
            </button>
          ) : (
            <Button variant="primary" size="sm" onClick={handleLogin}>
              Masuk
            </Button>
          )}

          <BurgerToggleButton
            open={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            controlsId={menuId}
          />
        </div>
      </header>

      <MobileMenuDrawer
        id={menuId}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={visibleItems}
        isActiveRoute={isActiveRoute}
        onProfileClick={onProfileClick}
      />
    </>
  );
}

export default Header;

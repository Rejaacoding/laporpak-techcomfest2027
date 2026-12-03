import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, LogOut, MapPin, User, UserPlus, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { requestLogoutConfirm } from "./LogoutConfirmModal.tsx";

export interface TopNavbarNavItem {
  to: string;
  label: string;
  /** Jika diisi, menu hanya muncul untuk peran tertentu (WARGA atau ADMIN_DINAS) */
  roles?: Array<"WARGA" | "ADMIN_DINAS">;
  /** Sembunyikan menu ini jika pengguna adalah petugas dinas */
  citizenOnly?: boolean;
  /** Hanya tampil ketika pengunjung belum login */
  guestOnly?: boolean;
}

export interface ResolvedNavItem extends TopNavbarNavItem {
  targetTo: string;
  itemLabel: string;
}

export const DEFAULT_NAV_ITEMS: TopNavbarNavItem[] = [
  { to: "/", label: "Beranda" },
  { to: "/peta", label: "Peta Laporan", citizenOnly: true },
  { to: "/lapor", label: "Buat Laporan", citizenOnly: true },
  { to: "/dinas", label: "Antrean Dinas", roles: ["ADMIN_DINAS"] },
  { to: "/catatan", label: "Kinerja Dinas" },
  { to: "/profil", label: "Profil", guestOnly: true },
];

export function resolveVisibleNavItems(
  navItems: TopNavbarNavItem[],
  user: { role?: "WARGA" | "ADMIN_DINAS" } | null
): ResolvedNavItem[] {
  return navItems
    .filter((item) => {
      if (item.guestOnly && user) return false;
      if (item.citizenOnly && user?.role === "ADMIN_DINAS") return false;
      if (item.roles && (!user || !user.role || !item.roles.includes(user.role))) {
        return false;
      }
      return true;
    })
    .map((item) => {
      const targetTo =
        item.to === "/" && user?.role === "ADMIN_DINAS"
          ? "/dinas/peta"
          : item.to === "/catatan" && user?.role === "ADMIN_DINAS"
            ? "/dinas/catatan"
            : item.to;
      const itemLabel =
        item.to === "/" && user?.role === "ADMIN_DINAS"
          ? "Peta Laporan"
          : item.label;
      return { ...item, targetTo, itemLabel };
    });
}

export interface BurgerToggleButtonProps {
  open: boolean;
  onClick: () => void;
  controlsId: string;
  className?: string;
}

/**
 * Minimalist asymmetric two-bar menu toggle morphing smoothly into a close X icon.
 */
export function BurgerToggleButton({
  open,
  onClick,
  controlsId,
  className = "",
}: BurgerToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls={controlsId}
      aria-label={open ? "Tutup menu navigasi" : "Buka menu navigasi"}
      className={[
        "relative inline-flex size-10 items-center justify-center rounded-xl",
        "text-fg cursor-pointer hover:bg-fg/5 active:scale-[0.94]",
        "transition-[background-color,transform] duration-150 ease-out motion-reduce:transition-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        className,
      ].join(" ")}
    >
      <span className="relative h-4 w-[18px]" aria-hidden="true">
        <span
          className={[
            "absolute left-0 h-[2px] rounded-full bg-current transition-[transform,width,top] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            open ? "top-[7px] w-[18px] rotate-45" : "top-[4px] w-3",
          ].join(" ")}
        />
        <span
          className={[
            "absolute left-0 h-[2px] w-[18px] rounded-full bg-current transition-[transform,top] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            open ? "top-[7px] -rotate-45" : "top-[11px]",
          ].join(" ")}
        />
      </span>
    </button>
  );
}

export interface MobileMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  id: string;
  items: ResolvedNavItem[];
  isActiveRoute: (to: string) => boolean;
  onProfileClick?: () => void;
}

/**
 * Full-width mobile navigation overlay with staggered entrance choreography.
 * Rendered via portal to document.body so fixed positioning never clips inside headers.
 */
export function MobileMenuDrawer({
  open,
  onClose,
  id,
  items,
  isActiveRoute,
  onProfileClick,
}: MobileMenuDrawerProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const prevPathnameRef = useRef(pathname);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Close drawer only when navigating to a different route.
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      onCloseRef.current();
    }
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const profileLabel =
    user?.role === "ADMIN_DINAS"
      ? `Admin · ${user.departmentShortName || user.departmentName || user.departmentId || "Dinas"}`
      : user?.aliasName || "Warga";

  const handleOpenProfile = () => {
    onClose();
    if (onProfileClick) {
      onProfileClick();
    } else {
      navigate("/profil");
    }
  };

  const footerDelayMs = 70 + items.length * 45;

  return createPortal(
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi LaporPAK!"
      className="fixed inset-0 z-[1200] md:hidden flex flex-col justify-start"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm animate-lapor-fade"
      />

      <div className="relative z-10 w-full rounded-b-3xl border-b border-line/80 bg-surface/95 backdrop-blur-xl shadow-modal overflow-hidden animate-lapor-top-sheet">
        <div className="h-14 flex items-center justify-between px-4 border-b border-line/60">
          <div className="flex items-center gap-2.5">
            <img
              src="/mascots/logo.webp"
              alt="Logo LaporPAK!"
              width={328}
              height={166}
              className="h-9 w-auto object-contain shrink-0"
            />
            <span className="inline-flex items-center gap-1 text-[11px] font-sans font-medium text-fg-muted">
              <MapPin className="size-3 text-brand" aria-hidden="true" />
              Surabaya &amp; Sidoarjo
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu navigasi"
            className="inline-flex size-10 items-center justify-center rounded-xl text-fg hover:bg-fg/5 active:scale-[0.94] transition-[background-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Daftar halaman" className="px-4 py-3 flex flex-col gap-1">
          {items.map((item, idx) => {
            const active = isActiveRoute(item.targetTo);
            return (
              <Link
                key={`${item.to}-${item.targetTo}`}
                to={item.targetTo}
                onClick={onClose}
                style={{ animationDelay: `${50 + idx * 45}ms` }}
                aria-current={active ? "page" : undefined}
                className={[
                  "animate-lapor-stagger flex items-center justify-between rounded-2xl px-4 py-3 font-head text-[15px] transition-colors duration-150",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  active
                    ? "bg-brand text-brand-fg font-semibold shadow-card"
                    : "text-fg hover:bg-surface-2/80 font-medium",
                ].join(" ")}
              >
                <span className="inline-flex items-center gap-2.5">
                  {active && (
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-brand-fg"
                    />
                  )}
                  <span>{item.itemLabel}</span>
                </span>
                <ArrowRight
                  className={[
                    "size-4 shrink-0 transition-transform duration-150",
                    active ? "text-brand-fg" : "text-fg-muted",
                  ].join(" ")}
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </nav>

        <div
          style={{ animationDelay: `${footerDelayMs}ms` }}
          className="animate-lapor-stagger border-t border-line/60 bg-surface-2/50 px-4 py-3.5 flex flex-col gap-2.5"
        >
          {user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenProfile}
                className="flex-1 inline-flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-left text-fg hover:border-brand/60 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <span className="size-8 rounded-full bg-brand text-brand-fg flex items-center justify-center shrink-0">
                  <User className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-head font-semibold text-xs text-fg truncate">
                    {profileLabel}
                  </p>
                  <p className="font-sans text-[11px] text-fg-muted">
                    Ketuk untuk lihat profil
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  requestLogoutConfirm();
                }}
                aria-label="Keluar dari akun"
                className="inline-flex size-12 items-center justify-center rounded-2xl border border-line bg-surface text-fg hover:bg-surface-2 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <LogOut className="size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/login?mode=register"
                state={{ initialMode: "register", from: pathname || "/" }}
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-brand text-brand-fg min-h-11 px-3 font-head text-sm font-semibold hover:brightness-110 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <UserPlus className="size-4 shrink-0" aria-hidden="true" />
                <span>Buat Akun</span>
              </Link>
              <Link
                to="/login"
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-2xl border border-line bg-surface text-fg min-h-11 px-3 font-head text-sm font-semibold hover:bg-surface-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                Masuk
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

import { Link, useLocation, useNavigate } from "react-router-dom";
import { BarChart3, Camera, Home, Inbox, Map, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import {
  hasMobileBottomNav,
  resolveBottomNavTab,
  type BottomNavTabKey,
} from "../../utils/mobileNav.ts";

export type { BottomNavTabKey };

export interface BottomNavbarProps {
  /** Menentukan tab mana yang sedang aktif (otomatis mendeteksi dari URL bila tidak diisi) */
  activeTab?: BottomNavTabKey;
  /** Aksi khusus saat tab Profil ditekan (bawaan: ke /profil) */
  onProfileClick?: () => void;
  /** Aksi opsional saat tab Peta ditekan */
  onMapClick?: () => void;
  /** Tampilkan juga di layar desktop jika dipakai untuk pratinjau */
  alwaysShow?: boolean;
  className?: string;
}

/**
 * Navigasi Bawah khusus HP untuk pengguna yang sudah login:
 * - Tamu (!user): tidak tampil (tamu memakai navbar atas + menu burger agar konsisten).
 * - WARGA: 5 menu (Beranda, Peta, FAB Lapor, Kinerja, Profil).
 * - ADMIN_DINAS: 4 menu (Antrean, Peta, Kinerja, Profil).
 */
export function BottomNavbar({
  activeTab,
  onProfileClick,
  onMapClick,
  alwaysShow = false,
  className = "",
}: BottomNavbarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  if (!alwaysShow && !hasMobileBottomNav(user)) {
    return null;
  }

  const isDinas = user?.role === "ADMIN_DINAS";
  const resolvedActive = resolveBottomNavTab(user, pathname, activeTab);

  const tabClass = (isActive: boolean) =>
    [
      "flex flex-col items-center justify-center gap-0.5 min-w-[60px] min-h-12 px-2 py-1 rounded-xl",
      "transition-[transform,background-color,color] duration-150 ease-out active:scale-90 motion-reduce:transition-none",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
      isActive
        ? "bg-brand-soft/75 text-brand font-semibold"
        : "text-fg-muted font-normal hover:text-fg",
    ].join(" ");

  const handleProfile = () => {
    if (onProfileClick) {
      onProfileClick();
    } else {
      navigate("/profil");
    }
  };

  if (isDinas) {
    return (
      <nav
        aria-label="Navigasi bawah dinas"
        className={[
          "fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-line pb-[env(safe-area-inset-bottom)]",
          alwaysShow ? "block" : "md:hidden",
          className,
        ].join(" ")}
      >
        <div className="relative h-16 w-full px-2 grid grid-cols-4 items-center gap-1">
          <Link
            to="/dinas"
            aria-current={resolvedActive === "antrean" ? "page" : undefined}
            className={tabClass(resolvedActive === "antrean")}
          >
            <Inbox className="size-[19px] shrink-0" aria-hidden="true" />
            <span className="font-sans text-[11px] leading-[14px]">Antrean</span>
          </Link>

          <Link
            to="/dinas/peta"
            aria-current={resolvedActive === "peta" ? "page" : undefined}
            className={tabClass(resolvedActive === "peta")}
          >
            <Map className="size-[19px] shrink-0" aria-hidden="true" />
            <span className="font-sans text-[11px] leading-[14px]">Peta</span>
          </Link>

          <Link
            to="/dinas/catatan"
            aria-current={resolvedActive === "rapor" ? "page" : undefined}
            className={tabClass(resolvedActive === "rapor")}
          >
            <BarChart3 className="size-[19px] shrink-0" aria-hidden="true" />
            <span className="font-sans text-[11px] leading-[14px]">Kinerja</span>
          </Link>

          <button
            type="button"
            onClick={handleProfile}
            aria-label={`Profil ${user?.departmentShortName || user?.aliasName || "dinas"}`}
            aria-current={resolvedActive === "profil" ? "page" : undefined}
            className={`${tabClass(resolvedActive === "profil")} cursor-pointer`}
          >
            <User className="size-[19px] shrink-0" aria-hidden="true" />
            <span className="font-sans text-[11px] leading-[14px]">Profil</span>
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Navigasi bawah warga"
      className={[
        "fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-line pb-[env(safe-area-inset-bottom)]",
        alwaysShow ? "block" : "md:hidden",
        className,
      ].join(" ")}
    >
      <div className="relative h-16 w-full px-1.5 flex items-center justify-between">
        {/* 1. Beranda */}
        <Link
          to="/"
          aria-current={resolvedActive === "beranda" ? "page" : undefined}
          className={tabClass(resolvedActive === "beranda")}
        >
          <Home className="size-[19px] shrink-0" aria-hidden="true" />
          <span className="font-sans text-[11px] leading-[14px]">Beranda</span>
        </Link>

        {/* 2. Peta */}
        {onMapClick ? (
          <button
            type="button"
            onClick={onMapClick}
            aria-current={resolvedActive === "peta" ? "page" : undefined}
            className={`${tabClass(resolvedActive === "peta")} cursor-pointer`}
          >
            <Map className="size-[19px] shrink-0" aria-hidden="true" />
            <span className="font-sans text-[11px] leading-[14px]">Peta</span>
          </button>
        ) : (
          <Link
            to="/peta"
            aria-current={resolvedActive === "peta" ? "page" : undefined}
            className={tabClass(resolvedActive === "peta")}
          >
            <Map className="size-[19px] shrink-0" aria-hidden="true" />
            <span className="font-sans text-[11px] leading-[14px]">Peta</span>
          </Link>
        )}

        {/* 3. Center Raised Lapor FAB (size-14 / 56px, -mt-4) */}
        <div className="relative flex flex-col items-center justify-end w-[70px] h-16 pb-1.5 shrink-0">
          <Link
            to="/lapor"
            aria-label="Buat laporan kerusakan"
            aria-current={resolvedActive === "lapor" ? "page" : undefined}
            className={[
              "absolute -top-4 left-1/2 -translate-x-1/2",
              "size-14 rounded-full flex items-center justify-center",
              "border-[3px] shadow-elevated",
              "transition-[transform,filter,background-color] duration-150 ease-out active:scale-90 motion-reduce:transition-none",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
              resolvedActive === "lapor"
                ? "bg-[#0D5E57] border-brand-soft text-brand-fg"
                : "bg-brand border-surface text-brand-fg hover:brightness-110",
            ].join(" ")}
          >
            <Camera className="size-6 shrink-0" aria-hidden="true" />
          </Link>
          <span className="font-head font-semibold text-[11px] leading-[14px] text-brand">
            Lapor
          </span>
        </div>

        {/* 4. Kinerja Dinas */}
        <Link
          to="/catatan"
          aria-current={resolvedActive === "rapor" ? "page" : undefined}
          className={tabClass(resolvedActive === "rapor")}
        >
          <BarChart3 className="size-[19px] shrink-0" aria-hidden="true" />
          <span className="font-sans text-[11px] leading-[14px]">Kinerja</span>
        </Link>

        {/* 5. Profil: arahkan langsung ke halaman /profil lengkap */}
        <button
          type="button"
          onClick={handleProfile}
          aria-label={user ? `Profil ${user.aliasName}` : "Buka halaman profil warga"}
          aria-current={resolvedActive === "profil" ? "page" : undefined}
          className={`${tabClass(resolvedActive === "profil")} cursor-pointer`}
        >
          <User className="size-[19px] shrink-0" aria-hidden="true" />
          <span className="font-sans text-[11px] leading-[14px]">Profil</span>
        </button>
      </div>
    </nav>
  );
}

export default BottomNavbar;

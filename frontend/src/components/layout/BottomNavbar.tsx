import { Link, useLocation, useNavigate } from "react-router-dom";
import { BarChart3, Camera, Home, Map, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";

export type BottomNavTabKey = "beranda" | "peta" | "lapor" | "rapor" | "profil";

export interface BottomNavbarProps {
  /** Menentukan tab mana yang sedang aktif (otomatis mendeteksi dari URL bila tidak diisi) */
  activeTab?: BottomNavTabKey;
  /** Aksi khusus saat tab Profil ditekan (bawaan: ke /profil jika belum login, atau buka laci profil jika sudah login) */
  onProfileClick?: () => void;
  /** Aksi opsional saat tab Peta ditekan */
  onMapClick?: () => void;
  /** Tampilkan juga di layar desktop jika dipakai untuk pratinjau */
  alwaysShow?: boolean;
  className?: string;
}

/**
 * Navigasi Bawah khusus HP untuk Warga.
 * Berisi 5 menu utama: Beranda, Peta, tombol Lapor di tengah, Catatan, dan Profil.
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

  const resolvedActive: BottomNavTabKey =
    activeTab ??
    (pathname.startsWith("/lapor")
      ? "lapor"
      : pathname.startsWith("/catatan")
        ? "rapor"
        : pathname.startsWith("/peta")
          ? "peta"
          : pathname.startsWith("/profil") || pathname.startsWith("/login")
            ? "profil"
            : "beranda");

  const hideLapor = user?.role === "ADMIN_DINAS";

  const tabClass = (isActive: boolean) =>
    [
      "flex flex-col items-center justify-center gap-0.5 min-w-[60px] min-h-12 px-2 py-1 rounded-xl",
      "transition-[transform,background-color,color] duration-150 ease-out active:scale-90 motion-reduce:transition-none",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
      isActive
        ? "bg-brand-soft/75 text-brand font-semibold"
        : "text-fg-muted font-normal hover:text-fg",
    ].join(" ");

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
        {!hideLapor && (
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
        )}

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
          onClick={() => {
            if (onProfileClick) {
              onProfileClick();
            } else {
              navigate("/profil");
            }
          }}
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

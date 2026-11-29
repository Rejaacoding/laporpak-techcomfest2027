import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.tsx";
import { Button } from "../ui/index.js";
import { openProfileDrawer } from "./ProfileDrawer.tsx";

export interface HeaderProps {
  /** Teks wilayah layanan di bawah logo */
  regionLabel?: string;
  /** Override status login (jika tidak diisi, membaca dari AuthContext) */
  aliasName?: string | null;
  /** Handler saat tombol Masuk diklik (default navigasi ke /login) */
  onLoginClick?: () => void;
  /** Handler saat lencana alias warga diklik (misal buka Profile Drawer) */
  onProfileClick?: () => void;
  className?: string;
}

/**
 * Citizen Mobile Header — matched to Figma "MobileTopBar" (State=Guest / State=LoggedIn).
 * Height 56px (h-14), bg-surface (#FFFFFF), border-b border-line (#E7DFD3), px-4.
 */
export function Header({
  aliasName,
  onLoginClick,
  onProfileClick,
  className = "",
}: HeaderProps) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const resolvedAlias =
    aliasName !== undefined ? aliasName : user?.aliasName ?? null;

  const handleLogin = () => {
    if (onLoginClick) {
      onLoginClick();
    } else {
      navigate("/login");
    }
  };

  return (
    <header
      className={[
        "h-14 w-full bg-surface border-b border-line px-4",
        "sticky top-0 z-30 flex items-center justify-between gap-2",
        className,
      ].join(" ")}
    >
      {/* Left: Brand Logo & Region */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        <img
          src="/mascots/logo.webp"
          alt="Logo LaporPAK!"
          width={328}
          height={166}
          className="h-11 w-auto object-contain shrink-0"
        />
      </Link>

      {/* Right: Guest "Masuk" Button OR Logged-in Citizen Alias Pill */}
      {resolvedAlias ? (
        <button
          type="button"
          onClick={onProfileClick || openProfileDrawer}
          aria-label={`Buka profil warga ${resolvedAlias}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 border border-line px-2.5 py-[5px] text-fg shrink-0 transition duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface cursor-pointer hover:border-brand/60"
        >
          <span
            className="size-[7px] rounded-full bg-brand shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono font-medium text-[10px] leading-[14px] text-fg max-w-[140px] truncate">
            {resolvedAlias}
          </span>
        </button>
      ) : (
        <Button variant="primary" size="sm" onClick={handleLogin}>
          Masuk
        </Button>
      )}
    </header>
  );
}

export default Header;

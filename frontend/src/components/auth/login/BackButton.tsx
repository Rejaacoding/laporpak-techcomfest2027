import { Link } from "react-router-dom";

export interface BackButtonProps {
  variant?: "mobile" | "desktop";
}

export function BackButton({ variant = "mobile" }: BackButtonProps) {
  const isDesktop = variant === "desktop";

  return (
    <Link
      to="/"
      aria-label="Kembali ke beranda"
      className={`lp-back-btn${isDesktop ? " lp-back-btn--desktop" : ""}`}
    >
      <svg
        aria-hidden="true"
        width={isDesktop ? 18 : 22}
        height={isDesktop ? 18 : 22}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 12H5M12 5l-7 7 7 7" />
      </svg>
      {isDesktop ? <span>Kembali ke Beranda</span> : null}
    </Link>
  );
}

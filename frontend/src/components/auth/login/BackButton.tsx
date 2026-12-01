import { Link } from "react-router-dom";

export function BackButton() {
  return (
    <Link to="/" aria-label="Kembali ke beranda" className="lp-back-btn">
      <svg
        aria-hidden="true"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 12H5M12 5l-7 7 7 7" />
      </svg>
    </Link>
  );
}

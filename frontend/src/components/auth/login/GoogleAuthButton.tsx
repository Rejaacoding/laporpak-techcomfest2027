export interface GoogleAuthButtonProps {
  label: "Masuk dengan Google" | "Daftar dengan Google";
  isMobile: boolean;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}

export function GoogleAuthButton({
  label,
  isMobile,
  loading,
  disabled,
  onClick,
}: GoogleAuthButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`lp-btn-google${isMobile ? " lp-btn-google--mobile" : ""}`}
    >
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.6a4.8 4.8 0 0 1-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.5z"
        />
        <path
          fill="#34A853"
          d="M12 22.5c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7A10.5 10.5 0 0 0 12 22.5z"
        />
        <path
          fill="#FBBC05"
          d="M6.2 14.1a6.3 6.3 0 0 1 0-4.1V7.3H2.7a10.5 10.5 0 0 0 0 9.5z"
        />
        <path
          fill="#EA4335"
          d="M12 5.9c1.5 0 2.9.5 4 1.6l3-3A10.5 10.5 0 0 0 2.7 7.3L6.2 10C7 7.5 9.3 5.9 12 5.9z"
        />
      </svg>
      <span>{loading ? "Menghubungkan Google..." : label}</span>
    </button>
  );
}

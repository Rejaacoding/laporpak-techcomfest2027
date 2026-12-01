export interface LoginFieldProps {
  id: string;
  label: string;
  type: "email" | "password" | "text";
  value: string;
  placeholder: string;
  autoComplete?: string;
  icon: "mail" | "lock";
  isMobile: boolean;
  disabled?: boolean;
  error?: string;
  showPasswordToggle?: boolean;
  isPasswordVisible?: boolean;
  onTogglePassword?: () => void;
  onChange: (value: string) => void;
}

export function LoginField({
  id,
  label,
  type,
  value,
  placeholder,
  autoComplete,
  icon,
  isMobile,
  disabled,
  error,
  showPasswordToggle,
  isPasswordVisible,
  onTogglePassword,
  onChange,
}: LoginFieldProps) {
  const inputClasses = [
    "lp-input",
    isMobile ? "lp-input--mobile" : "",
    showPasswordToggle ? "lp-input--password" : "",
    error ? "lp-input--invalid" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="lp-field-group">
      <label htmlFor={id} className="lp-sr-only">
        {label}
      </label>
      <div className="lp-field-box">
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="lp-field-icon"
        >
          {icon === "mail" ? (
            <>
              <path d="M3 6h18v12H3z" />
              <path d="m3 7 9 6 9-6" />
            </>
          ) : (
            <>
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </>
          )}
        </svg>
        <input
          id={id}
          aria-label={label}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={inputClasses}
        />
        {showPasswordToggle ? (
          <button
            type="button"
            className="lp-eye-btn"
            onClick={onTogglePassword}
            disabled={disabled}
            aria-label={
              isPasswordVisible
                ? "Sembunyikan kata sandi"
                : "Tampilkan kata sandi"
            }
          >
            {isPasswordVisible ? (
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 5c6 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19" />
                <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                <path d="m3 3 18 18" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="lp-field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

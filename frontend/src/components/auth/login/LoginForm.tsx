import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { GoogleAuthButton } from "./GoogleAuthButton.tsx";
import { LoginField } from "./LoginField.tsx";

export interface LoginFormProps {
  isMobile: boolean;
  email: string;
  password: string;
  showPassword: boolean;
  rememberMe: boolean;
  submitting: boolean;
  googleLoading: boolean;
  showExpiredBanner: boolean;
  infoMsg: string;
  formError: string;
  emailError: string;
  passwordError: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onTogglePassword: () => void;
  onRememberMeChange: (checked: boolean) => void;
  onForgotPassword: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onGoogleLogin: () => void;
  onSwitchToRegister: () => void;
}

export function LoginForm({
  isMobile,
  email,
  password,
  showPassword,
  rememberMe,
  submitting,
  googleLoading,
  showExpiredBanner,
  infoMsg,
  formError,
  emailError,
  passwordError,
  onEmailChange,
  onPasswordChange,
  onTogglePassword,
  onRememberMeChange,
  onForgotPassword,
  onSubmit,
  onGoogleLogin,
  onSwitchToRegister,
}: LoginFormProps) {
  const isBusy = submitting || googleLoading;

  return (
    <>
      {!isMobile ? (
        <Link to="/" aria-label="Kembali ke beranda" className="lp-logo-link">
          <img src="/mascots/logo.webp" alt="LaporPAK!" width={328} height={166} fetchPriority="high" className="lp-form-logo" />
        </Link>
      ) : null}
      <h1 className={`lp-form-title${isMobile ? " lp-form-title--mobile" : ""}`}>Masuk ke LaporPAK!</h1>
      <p className={`lp-form-subtitle${isMobile ? " lp-form-subtitle--mobile" : ""}`}>
        Satu pintu untuk warga dan petugas instansi terdaftar.
      </p>

      {showExpiredBanner ? (
        <div role="status" className="lp-banner lp-banner--status">
          Sesi masukmu sudah berakhir demi keamanan akun. Draf laporan di perangkat ini tetap aman, silakan masuk kembali untuk melanjutkan.
        </div>
      ) : null}
      {infoMsg ? <div role="status" className="lp-banner lp-banner--status">{infoMsg}</div> : null}
      {formError ? <div role="alert" className="lp-banner lp-banner--error">{formError}</div> : null}

      <form onSubmit={onSubmit} className="lp-form" noValidate>
        <LoginField
          id="lp-login-email"
          label="Email"
          type="email"
          value={email}
          placeholder="Email"
          autoComplete="email"
          icon="mail"
          isMobile={isMobile}
          disabled={isBusy}
          error={emailError || undefined}
          onChange={onEmailChange}
        />
        <LoginField
          id="lp-login-password"
          label="Kata sandi"
          type={showPassword ? "text" : "password"}
          value={password}
          placeholder="Kata sandi"
          autoComplete="current-password"
          icon="lock"
          isMobile={isMobile}
          disabled={isBusy}
          error={passwordError || undefined}
          showPasswordToggle
          isPasswordVisible={showPassword}
          onTogglePassword={onTogglePassword}
          onChange={onPasswordChange}
        />
        <div className="lp-row-meta">
          <label className="lp-remember">
            <input
              type="checkbox"
              className="lp-checkbox"
              checked={rememberMe}
              onChange={(e) => onRememberMeChange(e.target.checked)}
              disabled={isBusy}
            />
            Ingat saya
          </label>
          <button type="button" className="lp-forgot-btn" onClick={onForgotPassword} disabled={isBusy}>
            Lupa kata sandi?
          </button>
        </div>
        <button
          type="submit"
          disabled={isBusy}
          aria-busy={submitting || undefined}
          className={`lp-btn-primary${isMobile ? " lp-btn-primary--mobile" : ""}`}
        >
          {submitting ? "Memproses..." : "Masuk"}
        </button>
      </form>

      <div className={`lp-divider${isMobile ? " lp-divider--mobile" : ""}`}>
        <span className="lp-divider-line" aria-hidden="true" />
        <span>atau lanjut dengan</span>
        <span className="lp-divider-line" aria-hidden="true" />
      </div>

      <GoogleAuthButton
        label="Masuk dengan Google"
        isMobile={isMobile}
        loading={googleLoading}
        disabled={submitting}
        onClick={onGoogleLogin}
      />

      {!isMobile ? (
        <p className="lp-footer-note">
          Petugas dinas baru?{" "}
          <Link to="/aktivasi-mitra" className="lp-inline-link">Aktifkan akun dengan kode undangan</Link>
        </p>
      ) : (
        <p className="lp-mobile-switch">
          Belum punya akun?{" "}
          <button type="button" className="lp-switch-btn" onClick={onSwitchToRegister}>Daftar warga</button>
        </p>
      )}
    </>
  );
}

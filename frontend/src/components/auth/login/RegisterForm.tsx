import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { GoogleAuthButton } from "./GoogleAuthButton.tsx";
import { LoginField } from "./LoginField.tsx";

export interface RegisterFormProps {
  isMobile: boolean;
  email: string;
  password: string;
  confirmPassword: string;
  showPassword: boolean;
  submitting: boolean;
  googleLoading: boolean;
  showExpiredBanner: boolean;
  infoMsg: string;
  formError: string;
  emailError: string;
  passwordError: string;
  confirmPasswordError: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onTogglePassword: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onGoogleLogin: () => void;
  onSwitchToLogin: () => void;
}

export function RegisterForm({
  isMobile,
  email,
  password,
  confirmPassword,
  showPassword,
  submitting,
  googleLoading,
  showExpiredBanner,
  infoMsg,
  formError,
  emailError,
  passwordError,
  confirmPasswordError,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  onTogglePassword,
  onSubmit,
  onGoogleLogin,
  onSwitchToLogin,
}: RegisterFormProps) {
  const isBusy = submitting || googleLoading;

  return (
    <>
      {!isMobile ? (
        <Link to="/" aria-label="Kembali ke beranda" className="lp-logo-link">
          <img
            src="/mascots/logo.webp"
            alt="LaporPAK!"
            width={328}
            height={166}
            fetchPriority="high"
            className="lp-form-logo"
          />
        </Link>
      ) : null}
      <h1 className={`lp-form-title${isMobile ? " lp-form-title--mobile" : ""}`}>
        Daftar sebagai warga
      </h1>
      <p
        className={`lp-form-subtitle${isMobile ? " lp-form-subtitle--mobile" : ""}`}
      >
        {isMobile
          ? "Namamu disamarkan jadi alias acak."
          : "Namamu disamarkan jadi alias acak, misalnya Warga-Delta-402."}
      </p>

      {showExpiredBanner ? (
        <div role="status" className="lp-banner lp-banner--status">
          Sesi masukmu sudah berakhir demi keamanan akun. Draf laporan di
          perangkat ini tetap aman, silakan masuk kembali untuk melanjutkan.
        </div>
      ) : null}
      {infoMsg ? (
        <div role="status" className="lp-banner lp-banner--status">
          {infoMsg}
        </div>
      ) : null}
      {formError ? (
        <div role="alert" className="lp-banner lp-banner--error">
          {formError}
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="lp-form" noValidate>
        <LoginField
          id="lp-register-email"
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
          id="lp-register-password"
          label="Kata sandi (minimal 6 karakter)"
          type={showPassword ? "text" : "password"}
          value={password}
          placeholder="Kata sandi (minimal 6 karakter)"
          autoComplete="new-password"
          icon="lock"
          isMobile={isMobile}
          disabled={isBusy}
          error={passwordError || undefined}
          showPasswordToggle
          isPasswordVisible={showPassword}
          onTogglePassword={onTogglePassword}
          onChange={onPasswordChange}
        />
        <LoginField
          id="lp-register-confirm"
          label="Konfirmasi kata sandi"
          type={showPassword ? "text" : "password"}
          value={confirmPassword}
          placeholder="Konfirmasi kata sandi"
          autoComplete="new-password"
          icon="lock"
          isMobile={isMobile}
          disabled={isBusy}
          error={confirmPasswordError || undefined}
          showPasswordToggle
          isPasswordVisible={showPassword}
          onTogglePassword={onTogglePassword}
          onChange={onConfirmPasswordChange}
        />
        <button
          type="submit"
          disabled={isBusy}
          aria-busy={submitting || undefined}
          className={`lp-btn-primary${isMobile ? " lp-btn-primary--mobile" : ""}`}
        >
          {submitting ? "Memproses..." : "Daftar"}
        </button>
      </form>

      <div className={`lp-divider${isMobile ? " lp-divider--mobile" : ""}`}>
        <span className="lp-divider-line" aria-hidden="true" />
        <span>atau lanjut dengan</span>
        <span className="lp-divider-line" aria-hidden="true" />
      </div>

      <GoogleAuthButton
        label="Daftar dengan Google"
        isMobile={isMobile}
        loading={googleLoading}
        disabled={submitting}
        onClick={onGoogleLogin}
      />

      {isMobile ? (
        <p className="lp-mobile-switch">
          Sudah punya akun?{" "}
          <button
            type="button"
            className="lp-switch-btn"
            onClick={onSwitchToLogin}
          >
            Masuk
          </button>
        </p>
      ) : null}
    </>
  );
}

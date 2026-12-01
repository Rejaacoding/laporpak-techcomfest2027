import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { LoginField } from "./LoginField.tsx";

export interface PasswordRecoveryFormProps {
  variant: "forgot" | "update";
  isMobile: boolean;
  email: string;
  newPassword: string;
  confirmPassword: string;
  showPassword: boolean;
  submitting: boolean;
  infoMsg: string;
  formError: string;
  emailError: string;
  passwordError: string;
  confirmError: string;
  onEmailChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onTogglePassword: () => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onBackToLogin: () => void;
}

export function PasswordRecoveryForm({
  variant,
  isMobile,
  email,
  newPassword,
  confirmPassword,
  showPassword,
  submitting,
  infoMsg,
  formError,
  emailError,
  passwordError,
  confirmError,
  onEmailChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onTogglePassword,
  onSubmit,
  onBackToLogin,
}: PasswordRecoveryFormProps) {
  const isUpdate = variant === "update";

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
        {isUpdate ? "Buat kata sandi baru" : "Atur ulang kata sandi"}
      </h1>
      <p className={`lp-form-subtitle${isMobile ? " lp-form-subtitle--mobile" : ""}`}>
        {isUpdate
          ? "Masukkan kata sandi baru minimal 6 karakter untuk melanjutkan."
          : "Masukkan email akunmu untuk menerima tautan atur ulang kata sandi."}
      </p>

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
        {isUpdate ? (
          <>
            <LoginField
              id="lp-recovery-password"
              label="Kata sandi baru, minimal 6 karakter"
              type={showPassword ? "text" : "password"}
              value={newPassword}
              placeholder="Kata sandi baru, minimal 6 karakter"
              autoComplete="new-password"
              icon="lock"
              isMobile={isMobile}
              disabled={submitting}
              error={passwordError || undefined}
              showPasswordToggle
              isPasswordVisible={showPassword}
              onTogglePassword={onTogglePassword}
              onChange={onNewPasswordChange}
            />
            <LoginField
              id="lp-recovery-confirm"
              label="Ulangi kata sandi baru"
              type={showPassword ? "text" : "password"}
              value={confirmPassword}
              placeholder="Ulangi kata sandi baru"
              autoComplete="new-password"
              icon="lock"
              isMobile={isMobile}
              disabled={submitting}
              error={confirmError || undefined}
              onChange={onConfirmPasswordChange}
            />
          </>
        ) : (
          <LoginField
            id="lp-recovery-email"
            label="Email akun terdaftar"
            type="email"
            value={email}
            placeholder="Email akun terdaftar"
            autoComplete="email"
            icon="mail"
            isMobile={isMobile}
            disabled={submitting}
            error={emailError || undefined}
            onChange={onEmailChange}
          />
        )}

        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting || undefined}
          className={`lp-btn-primary${isMobile ? " lp-btn-primary--mobile" : ""}`}
        >
          {submitting
            ? "Memproses..."
            : isUpdate
              ? "Simpan kata sandi baru"
              : "Kirim tautan reset"}
        </button>
      </form>

      <p className="lp-mobile-switch">
        Ingat kata sandimu?{" "}
        <button
          type="button"
          className="lp-switch-btn"
          onClick={onBackToLogin}
          disabled={submitting}
        >
          Kembali ke Masuk
        </button>
      </p>
    </>
  );
}

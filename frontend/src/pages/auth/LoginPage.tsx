import "../../components/auth/login/login.css";
import { type FormEvent, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BackButton } from "../../components/auth/login/BackButton.tsx";
import { LoginForm } from "../../components/auth/login/LoginForm.tsx";
import { MascotBubble } from "../../components/auth/login/MascotBubble.tsx";
import { OverlayPanel, type LoginViewMode } from "../../components/auth/login/OverlayPanel.tsx";
import { RegisterForm } from "../../components/auth/login/RegisterForm.tsx";
import { useAuth } from "../../context/AuthContext.tsx";
import { humanizeError } from "../../utils/humanize.js";

interface LoginNavigationState {
  from?: string;
  sessionExpired?: boolean;
  initialMode?: "login" | "register";
}

const DESKTOP_MEDIA_QUERY = "(min-width: 768px)";

function resolvePostLoginPath(role: "WARGA" | "ADMIN_DINAS", rawFrom?: string) {
  if (role === "ADMIN_DINAS") return "/dinas";
  const isSafePath =
    typeof rawFrom === "string" &&
    rawFrom.startsWith("/") &&
    !rawFrom.startsWith("//") &&
    !rawFrom.includes("\\") &&
    !rawFrom.startsWith("/login") &&
    !rawFrom.startsWith("/dinas");
  return isSafePath ? rawFrom : "/";
}

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(DESKTOP_MEDIA_QUERY).matches
      : true
  );
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
    setIsDesktop(mql.matches);
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user, loading: authLoading, sessionExpired, clearSessionExpired,
    signInWithPassword, signUpWarga, signInWithGoogle,
  } = useAuth();

  const navState = (location.state as LoginNavigationState | null) ?? null;
  const queryMode = new URLSearchParams(location.search).get("mode");
  const defaultMode: LoginViewMode =
    navState?.initialMode === "register" || queryMode === "register" ? "daftar" : "masuk";

  const [mode, setMode] = useState<LoginViewMode>(defaultMode);
  const isDesktop = useIsDesktop();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  useEffect(() => { setMode(defaultMode); }, [defaultMode]);

  const showExpiredBanner = sessionExpired || Boolean(navState?.sessionExpired);
  const rawFrom = navState?.from;

  useEffect(() => {
    if (!authLoading && user) navigate(resolvePostLoginPath(user.role, rawFrom), { replace: true });
  }, [user, authLoading, navigate, rawFrom]);

  const resetMessages = (nextInfo = "") => {
    setEmailError("");
    setPasswordError("");
    setFormError("");
    setInfoMsg(nextInfo);
  };

  const switchMode = (next: LoginViewMode, nextInfoMsg = "") => {
    setMode(next);
    resetMessages(nextInfoMsg);
  };

  const handleForgotPassword = () =>
    resetMessages("Atur ulang kata sandi belum tersedia. Masuk dengan Google atau hubungi admin.");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    resetMessages();
    if (!email.trim() || !password) {
      if (!email.trim()) setEmailError("Email dan kata sandi wajib diisi.");
      else setPasswordError("Email dan kata sandi wajib diisi.");
      return;
    }
    if (mode === "daftar" && password.length < 6) {
      setPasswordError("Kata sandi minimal 6 karakter.");
      return;
    }
    setSubmitting(true);
    try {
      clearSessionExpired();
      if (mode === "masuk") {
        const profile = await signInWithPassword(email, password);
        navigate(resolvePostLoginPath(profile.role, rawFrom), { replace: true });
      } else {
        const result = await signUpWarga(email, password);
        if (result.needsEmailConfirm) {
          switchMode("masuk", "Pendaftaran berhasil! Cek kotak masuk emailmu untuk konfirmasi sebelum masuk.");
        } else if (result.profile) {
          navigate(resolvePostLoginPath(result.profile.role, rawFrom), { replace: true });
        }
      }
    } catch (err) {
      setFormError(humanizeError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    resetMessages();
    setGoogleLoading(true);
    try {
      clearSessionExpired();
      await signInWithGoogle();
    } catch (err) {
      setFormError(humanizeError(err));
      setGoogleLoading(false);
    }
  };

  const sharedProps = {
    email, password, showPassword, submitting, googleLoading,
    showExpiredBanner, infoMsg, formError, emailError, passwordError,
    onEmailChange: (val: string) => { setEmail(val); if (emailError) setEmailError(""); },
    onPasswordChange: (val: string) => { setPassword(val); if (passwordError) setPasswordError(""); },
    onTogglePassword: () => setShowPassword((prev) => !prev),
    onSubmit: handleSubmit,
    onGoogleLogin: handleGoogleLogin,
  };

  const renderActiveForm = (isMobile: boolean) =>
    mode === "masuk" ? (
      <LoginForm {...sharedProps} isMobile={isMobile} rememberMe={rememberMe} onRememberMeChange={setRememberMe} onForgotPassword={handleForgotPassword} onSwitchToRegister={() => switchMode("daftar")} />
    ) : (
      <RegisterForm {...sharedProps} isMobile={isMobile} onSwitchToLogin={() => switchMode("masuk")} />
    );

  return (
    <main className="lp-root">
      {isDesktop ? (
        <div className="lp-desktop-stage">
          <div className="lp-card">
            <div className={`lp-pane ${mode === "masuk" ? "lp-pane--left" : "lp-pane--right"}`}>
              <div className="lp-pane-inner">{renderActiveForm(false)}</div>
            </div>
            <OverlayPanel mode={mode} onToggleMode={switchMode} />
          </div>
        </div>
      ) : (
        <div className="lp-mobile-stage">
          <BackButton />
          <div className="lp-mobile-logo-wrap">
            <img src="/mascots/logo.webp" alt="LaporPAK!" width={328} height={166} fetchPriority="high" className="lp-mobile-logo" />
          </div>
          <MascotBubble variant="mobile" />
          <div className="lp-mobile-sheet">
            <div className="lp-sheet-handle" aria-hidden="true" />
            {renderActiveForm(true)}
          </div>
        </div>
      )}
    </main>
  );
}

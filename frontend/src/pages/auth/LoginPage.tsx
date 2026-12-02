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
          <div className="lp-sky-clouds" aria-hidden="true">
            <svg
              className="lp-cloud lp-cloud--left"
              viewBox="0 0 220 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M24 64H196C209.255 64 220 53.2548 220 40C220 27.6489 210.669 17.4778 198.668 16.1434C193.268 6.5172 182.976 0 171.15 0C162.826 0 155.265 3.2292 149.644 8.5046C141.737 3.1337 132.192 0 121.92 0C98.9835 0 79.9693 16.7163 76.2865 38.6542C71.9764 36.322 67.0434 35 61.8 35C52.104 35 43.4744 39.532 37.9045 46.597C33.7606 44.922 29.2355 44 24.496 44C10.9672 44 0 52.9543 0 64H24Z"
                fill="currentColor"
              />
            </svg>
            <svg
              className="lp-cloud lp-cloud--right-main"
              viewBox="0 0 250 72"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M26 72H224C238.359 72 250 60.3594 250 46C250 32.3578 239.493 21.1705 226.122 20.0884C219.99 8.1586 207.568 0 193.25 0C179.486 0 167.484 7.5396 161.164 18.7116C155.43 15.702 148.904 14 141.98 14C121.637 14 104.763 28.6869 101.366 48.0468C96.7134 45.4682 91.3563 44 85.66 44C74.0883 44 63.9371 50.0706 58.1873 59.222C53.686 57.152 48.6754 56 43.392 56C25.5651 56 10.6788 62.662 0 72H26Z"
                fill="currentColor"
              />
            </svg>
            <svg
              className="lp-cloud lp-cloud--right-sub"
              viewBox="0 0 136 42"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M16 42H120C128.837 42 136 34.8366 136 26C136 17.562 129.468 10.6512 121.19 10.0445C116.84 3.967 109.726 0 101.68 0C91.5034 0 82.8112 6.3324 79.3175 15.2698C75.9554 13.81 72.2446 13 68.34 13C56.7871 13 47.0715 20.9225 44.349 31.622C41.0074 30.569 37.4502 30 33.76 30C20.6926 30 9.2994 34.773 0 42H16Z"
                fill="currentColor"
              />
            </svg>
          </div>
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

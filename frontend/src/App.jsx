import { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  ThemeProvider,
  getThemeForPath,
  useTheme,
} from "./context/ThemeContext.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.tsx";
import { hasPendingJuryUrlToken } from "./services/api.js";
import { CitizenOnly, RequireAuth } from "./components/auth/index.ts";
import { LogoutConfirmModal } from "./components/layout/LogoutConfirmModal.tsx";
import { ProfileDrawer } from "./components/layout/ProfileDrawer.tsx";
import {
  HomeShellSkeleton,
  MapSkeleton,
  PageShellSkeleton,
  ProfilSkeleton,
  ToastProvider,
} from "./components/ui/index.js";
import WargaBerandaPage from "./pages/warga/BerandaPage.tsx";

const LoginPage = lazy(() => import("./pages/auth/LoginPage.tsx"));
const AktivasiMitraPage = lazy(() => import("./pages/auth/AktivasiMitraPage.tsx"));
const DinasDashboardPage = lazy(() => import("./pages/dinas/DashboardPage.tsx"));
const DinasPetaPage = lazy(() => import("./pages/dinas/PetaPage.tsx"));
const DinasCatatanPage = lazy(() => import("./pages/dinas/CatatanPage.tsx"));
const WargaPetaPage = lazy(() => import("./pages/warga/PetaPage.tsx"));
const WargaLaporPage = lazy(() => import("./pages/warga/LaporPage.tsx"));
const LaporPerluMasuk = lazy(() => import("./pages/warga/LaporPerluMasuk.tsx"));
const WargaCatatanPage = lazy(() => import("./pages/warga/CatatanPage.tsx"));
const WargaTiketPage = lazy(() => import("./pages/warga/TiketDetailPage.tsx"));
const WargaProfilPage = lazy(() => import("./pages/warga/ProfilPage.tsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.tsx"));
const JuryPanel = lazy(() => import("./components/jury/JuryPanel.jsx"));

function RouteFallback() {
  const { pathname } = useLocation();

  if (pathname === "/") {
    return (
      <div className="min-h-dvh bg-bg text-fg">
        <HomeShellSkeleton />
      </div>
    );
  }

  if (pathname === "/profil") {
    return (
      <div className="min-h-dvh bg-bg text-fg pt-14 md:pt-16">
        <ProfilSkeleton />
      </div>
    );
  }

  if (pathname === "/peta" || pathname === "/dinas/peta") {
    return (
      <div className="min-h-dvh bg-bg text-fg p-4 md:p-6 pt-16">
        <MapSkeleton className="h-[calc(100dvh-7rem)]" />
      </div>
    );
  }

  return <PageShellSkeleton />;
}

function RouteThemeSync() {
  const { pathname, hash } = useLocation();
  const { setTheme } = useTheme();
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    setTheme(getThemeForPath(pathname));
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      if (!hash) {
        window.scrollTo(0, 0);
      }
    }
  }, [pathname, hash, setTheme]);

  return null;
}

function LaporRouteEntry() {
  const { user, loading, isJuryMode } = useAuth();
  if (loading) return <PageShellSkeleton />;
  if (!user && !isJuryMode) return <LaporPerluMasuk />;
  return (
    <CitizenOnly fallback={<Navigate to="/dinas" replace />}>
      <WargaLaporPage />
    </CitizenOnly>
  );
}

function RouteTransitionShell({ children }) {
  const { pathname } = useLocation();
  const prevPathRef = useRef(pathname);
  const hasNavigatedRef = useRef(false);

  if (prevPathRef.current !== pathname) {
    prevPathRef.current = pathname;
    hasNavigatedRef.current = true;
  }

  return (
    <div
      key={hasNavigatedRef.current ? pathname : "initial"}
      className={hasNavigatedRef.current ? "animate-lapor-page" : undefined}
    >
      {children}
    </div>
  );
}

function JuryPanelBridge() {
  const { switchJuryRole, isJuryMode } = useAuth();
  const { search } = useLocation();
  const wantsPanel = isJuryMode || hasPendingJuryUrlToken() || search.includes("jury_token=");
  const [mounted, setMounted] = useState(wantsPanel);

  useEffect(() => {
    if (wantsPanel && !mounted) {
      setMounted(true);
    }
  }, [wantsPanel, mounted]);

  if (!mounted) return null;
  return (
    <Suspense fallback={null}>
      <JuryPanel onRoleChange={switchJuryRole} urlSearch={search} />
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider initialTheme="warm">
        <ToastProvider>
          <AuthProvider>
            <RouteThemeSync />
            <Suspense fallback={<RouteFallback />}>
              <RouteTransitionShell>
                <Routes>
                <Route path="/" element={<WargaBerandaPage />} />
                <Route path="/peta" element={<WargaPetaPage />} />
                <Route path="/profil" element={<WargaProfilPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/aktivasi-mitra" element={<AktivasiMitraPage />} />
                <Route path="/tiket/:id" element={<WargaTiketPage />} />
                <Route path="/catatan" element={<WargaCatatanPage />} />
                <Route path="/rapor" element={<Navigate to="/catatan" replace />} />
                <Route path="/lapor" element={<LaporRouteEntry />} />
                <Route
                  path="/dinas"
                  element={
                    <RequireAuth allowedRoles={["ADMIN_DINAS"]}>
                      <DinasDashboardPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/dinas/peta"
                  element={
                    <RequireAuth allowedRoles={["ADMIN_DINAS"]}>
                      <DinasPetaPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/dinas/catatan"
                  element={
                    <RequireAuth allowedRoles={["ADMIN_DINAS"]}>
                      <DinasCatatanPage showSidebar />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/dinas/rapor"
                  element={<Navigate to="/dinas/catatan" replace />}
                />
                <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </RouteTransitionShell>
            </Suspense>
            <ProfileDrawer />
            <LogoutConfirmModal />
            <JuryPanelBridge />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

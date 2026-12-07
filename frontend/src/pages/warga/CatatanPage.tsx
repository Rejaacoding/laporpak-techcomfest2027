import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  ChevronRight,
  Info,
  MapPin,
  ShieldCheck,
  Siren,
  Star,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import {
  BottomNavbar,
  Header,
  TopNavbar,
} from "../../components/layout/index.ts";
import {
  Badge,
  Button,
  Card,
  MapSkeleton,
  Modal,
  Skeleton,
  useToast,
} from "../../components/ui/index.js";
const CivicLeafletMap = lazy(() =>
  import("../../components/map/CivicLeafletMap.tsx").then((m) => ({
    default: m.CivicLeafletMap,
  }))
);
import { useLiveSync } from "../../hooks/useLiveSync.ts";
import { getRapor, onJuryEvent } from "../../services/api.js";
import {
  mapRaporResponse,
  type ApiRaporResponse,
  type RaporDinasCardView,
} from "../../utils/ticketMappers.ts";

type RegionFilter = "ALL" | "SURABAYA" | "SIDOARJO";

const KPI_TONE_CLASSES: Record<string, string> = {
  default: "text-fg",
  brand: "text-brand",
  error: "text-semantic-error",
  purple: "text-purple-800",
};

const FORMULA_POINTS = [
  "Setiap instansi mulai dari nilai dasar 80 (skala 0 sampai 100).",
  "Titik GPS laporan otomatis memisahkan tujuan: wilayah Kota Surabaya masuk dinas Surabaya, wilayah Kab. Sidoarjo masuk dinas Sidoarjo.",
  "Perbaikan selesai tepat waktu dan dikonfirmasi warga mendapat +2 poin. Jika tidak ada bantahan selama 72 jam, tiket ditutup otomatis (0 poin).",
  "Terlambat melewati tenggat memotong -3 poin (atau -6 poin jika didukung >= 10 warga), dan kasus yang dieskalasi memotong -5 poin.",
];

function getPerformanceStanding(score: number): {
  label: string;
  variant: "success" | "warning" | "error";
  scorePillClass: string;
  barClass: string;
} {
  if (score >= 80) {
    return {
      label: "Standar Baik",
      variant: "success",
      scorePillClass: "bg-green-50 text-green-700",
      barClass: "bg-green-600",
    };
  }
  if (score >= 60) {
    return {
      label: "Perlu Perhatian",
      variant: "warning",
      scorePillClass: "bg-amber-50 text-amber-700",
      barClass: "bg-amber-600",
    };
  }
  return {
    label: "Perlu Evaluasi",
    variant: "error",
    scorePillClass: "bg-red-50 text-red-700",
    barClass: "bg-red-600",
  };
}

function renderDinasBadges(dinas: RaporDinasCardView) {
  const warnings: Array<{
    key: string;
    variant: "warning" | "error";
    icon: "warn" | "siren";
    label: string;
  }> = [];

  if (dinas.rejectedSpamPct > 20) {
    warnings.push({
      key: "spam",
      variant: "warning",
      icon: "warn",
      label: `Sering Tolak Laporan > 20% (${dinas.rejectedSpamPct.toFixed(1)}%)`,
    });
  }
  if (dinas.outOfScopePct > 25) {
    warnings.push({
      key: "scope",
      variant: "warning",
      icon: "warn",
      label: `Sering Dialihkan > 25% (${dinas.outOfScopePct.toFixed(1)}%)`,
    });
  }
  if (dinas.isChronicOverdue) {
    warnings.push({
      key: "chronic",
      variant: "error",
      icon: "siren",
      label: "Terlambat Parah Aktif",
    });
  }

  if (warnings.length === 0) {
    return (
      <Badge
        variant="brand"
        size="sm"
        icon={<ShieldCheck className="size-3" aria-hidden="true" />}
      >
        Penanganan &amp; Rujukan Wajar
      </Badge>
    );
  }

  return warnings.map((warning) => (
    <Badge
      key={warning.key}
      variant={warning.variant}
      size="sm"
      icon={
        warning.icon === "siren" ? (
          <Siren className="size-3" aria-hidden="true" />
        ) : (
          <AlertTriangle className="size-3" aria-hidden="true" />
        )
      }
    >
      {warning.label}
    </Badge>
  ));
}

/**
 * Catatan (/catatan) — Papan Kinerja Instansi Surabaya & Sidoarjo + Modal Detail Kinerja.
 */
export function WargaCatatanPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [apiRapor, setApiRapor] = useState<ApiRaporResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("ALL");
  const [selectedDinas, setSelectedDinas] = useState<RaporDinasCardView | null>(null);
  const [showFormula, setShowFormula] = useState(false);
  const [activeClusterId, setActiveClusterId] = useState<string>("");
  const [shouldMountMap, setShouldMountMap] = useState(
    () => typeof IntersectionObserver === "undefined"
  );
  const mapHostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (shouldMountMap) return undefined;
    const node = mapHostRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMountMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldMountMap, loading]);

  const loadRapor = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const payload = await getRapor();
        setApiRapor(payload);
      } catch (err) {
        if (!silent) setError(err);
        showToast({ type: "error", error: err });
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  const { markSynced } = useLiveSync({
    onRefresh: () => loadRapor({ silent: true }),
    intervalMs: 30_000,
    realtimeTable: "DepartmentRating",
  });

  useEffect(() => {
    loadRapor().then(markSynced).catch(() => {});
  }, [loadRapor, markSynced]);

  useEffect(
    () => onJuryEvent("reset", () => loadRapor({ silent: true }).then(markSynced)),
    [loadRapor, markSynced]
  );

  const mapRegionOption =
    regionFilter === "SURABAYA"
      ? "Surabaya"
      : regionFilter === "SIDOARJO"
        ? "Sidoarjo"
        : "ALL";

  const data = useMemo(
    () => (apiRapor ? mapRaporResponse(apiRapor, { region: mapRegionOption }) : null),
    [apiRapor, mapRegionOption]
  );

  const allDepartments = data?.departments ?? [];
  const filteredDepartments = useMemo(() => {
    const list =
      regionFilter === "ALL"
        ? allDepartments
        : allDepartments.filter((d) => d.region === regionFilter);
    return [...list].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.totalResolved - a.totalResolved;
    });
  }, [allDepartments, regionFilter]);

  const surabayaCount = useMemo(
    () => allDepartments.filter((d) => d.region === "SURABAYA").length,
    [allDepartments]
  );
  const sidoarjoCount = useMemo(
    () => allDepartments.filter((d) => d.region === "SIDOARJO").length,
    [allDepartments]
  );

  const profileLabel =
    user?.role === "ADMIN_DINAS"
      ? `Admin · ${user.departmentShortName || "Dinas"}`
      : user?.aliasName;

  const stats = data?.wargaKpiStats ?? [];
  const clusters = data?.clusters ?? [];
  const mapClusters = useMemo(
    () =>
      clusters.map((c) => ({
        id: c.id,
        label: c.label,
        count: c.count,
        lat: c.lat,
        lng: c.lng,
      })),
    [clusters]
  );
  const activeCluster =
    clusters.find((cluster) => cluster.id === activeClusterId) || clusters[0] || null;

  const regionTabs: Array<{ key: RegionFilter; label: string; count: number }> = [
    { key: "ALL", label: "Semua Wilayah", count: allDepartments.length },
    { key: "SURABAYA", label: "Kota Surabaya", count: surabayaCount },
    { key: "SIDOARJO", label: "Kab. Sidoarjo", count: sidoarjoCount },
  ];

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <div className="hidden md:contents">
        <TopNavbar profileLabel={profileLabel} />
      </div>
      <div className="contents md:hidden">
        <Header
          regionLabel="Sidoarjo • Surabaya"
          onLoginClick={() => navigate("/login")}
        />
      </div>

      <main className={`max-w-[1440px] w-full mx-auto flex-1 px-4 sm:px-6 lg:px-9 pt-[18px] ${user ? "pb-24" : "pb-8"} md:py-7 flex flex-col gap-5 md:gap-6`}>
        <header className="flex flex-col gap-1">
          <h1 className="font-head font-bold text-[22px] leading-7 md:text-[30px] md:leading-9 text-fg">
            Papan Kinerja Instansi
          </h1>
          <p className="font-sans text-[13px] leading-[18px] md:text-sm md:leading-5 text-fg-muted max-w-2xl">
            Laporan warga diarahkan otomatis lewat GPS ke dinas Kota Surabaya atau Kab. Sidoarjo.
            Setiap instansi diukur terhadap standar layanan 80/100 secara terbuka.
          </p>
        </header>

        {loading && !data ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-24 w-full" />
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-36 w-full" />
              ))}
            </div>
          </>
        ) : error && !data ? (
          <Card className="text-center py-10 flex flex-col items-center gap-3">
            <h2 className="font-head font-semibold text-base text-fg">
              Catatan belum bisa dimuat
            </h2>
            <p className="font-sans text-sm text-fg-muted max-w-md">
              Periksa koneksi internet lalu muat ulang data kinerja publik.
            </p>
            <Button variant="secondary" size="sm" onClick={() => void loadRapor()}>
              Coba Lagi
            </Button>
          </Card>
        ) : (
          <>
            <section
              aria-label="Ringkasan statistik rapor"
              className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4"
            >
              {stats.map((stat) => (
                <Card
                  key={stat.id}
                  density="none"
                  className="px-3.5 py-3 md:px-5 md:py-4 flex flex-col gap-0.5 md:gap-1"
                >
                  <span className="font-sans font-semibold text-xs leading-4 text-fg-muted">
                    {stat.label}
                  </span>
                  <span
                    className={[
                      "font-mono font-bold text-[22px] leading-7 md:text-[28px] md:leading-[34px] tabular-nums",
                      KPI_TONE_CLASSES[stat.valueTone] || "text-fg",
                    ].join(" ")}
                  >
                    {stat.value}
                  </span>
                  <span className="font-sans text-[11px] leading-[14px] md:text-xs md:leading-4 text-fg-muted">
                    {stat.meta}
                  </span>
                </Card>
              ))}
            </section>

            <section
              aria-label="Papan kinerja instansi Surabaya dan Sidoarjo"
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <Award className="size-5 text-brand shrink-0" aria-hidden="true" />
                  <h2 className="font-head font-semibold text-base leading-[22px] md:text-xl md:leading-7 text-fg">
                    Daftar Instansi Mitra (Standar 80)
                  </h2>
                </div>

                <div
                  role="tablist"
                  aria-label="Filter wilayah instansi"
                  className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
                >
                  {regionTabs.map((tab) => {
                    const active = regionFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setRegionFilter(tab.key)}
                        className={[
                          "inline-flex items-center gap-1.5 rounded-full px-3.5 min-h-9 text-xs font-head font-semibold whitespace-nowrap shrink-0 transition cursor-pointer",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                          active
                            ? "bg-brand text-brand-fg shadow-card"
                            : "border border-line bg-surface text-fg-muted hover:text-fg",
                        ].join(" ")}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={[
                            "font-mono text-[11px] px-1.5 py-0.5 rounded-full tabular-nums",
                            active ? "bg-white/20 text-brand-fg" : "bg-surface-2 text-fg",
                          ].join(" ")}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                key={regionFilter}
                className="grid grid-cols-1 md:grid-cols-2 gap-3"
              >
                {filteredDepartments.map((dinas, index) => {
                  const standing = getPerformanceStanding(dinas.score);
                  return (
                    <Card
                      key={dinas.id}
                      density="none"
                      style={{ animationDelay: `${Math.min(index, 7) * 45}ms` }}
                      className={[
                        "animate-lapor-stagger p-4 flex flex-col gap-3 transition hover:border-brand/40",
                        dinas.isChronicOverdue ? "border-amber-300" : "",
                      ].join(" ")}
                    >
                      <div className="flex items-start gap-3">
                        <span className="size-8 rounded-xl bg-surface-2 border border-line flex items-center justify-center font-mono font-bold text-xs text-fg shrink-0">
                          #{index + 1}
                        </span>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 font-sans text-[10px] font-semibold text-fg-muted">
                              <MapPin className="size-2.5 text-brand" aria-hidden="true" />
                              {dinas.regionLabel}
                            </span>
                            <Badge variant={standing.variant} size="sm" icon={null}>
                              {standing.label}
                            </Badge>
                          </div>
                          <h3 className="font-head font-bold text-sm md:text-[15px] leading-snug text-fg truncate">
                            {dinas.fullName}
                          </h3>
                          <p className="font-sans text-[11px] leading-4 text-fg-muted truncate">
                            {dinas.scope}
                          </p>
                        </div>

                        <div className="flex flex-col items-end shrink-0">
                          <span
                            className={[
                              "rounded-xl px-2.5 py-1 font-mono font-bold text-lg leading-none tabular-nums",
                              standing.scorePillClass,
                            ].join(" ")}
                          >
                            {dinas.score}
                          </span>
                          <span className="font-sans text-[10px] text-fg-muted mt-0.5">
                            dari 100
                          </span>
                        </div>
                      </div>

                      <div
                        className="w-full h-2 rounded-full bg-surface-2 overflow-hidden"
                        role="progressbar"
                        aria-valuenow={dinas.score}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Nilai kerja ${dinas.fullName}`}
                      >
                        <div
                          className={`h-full rounded-full transition-all ${standing.barClass}`}
                          style={{ width: `${dinas.score}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 border-t border-line/80">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-sans text-fg-muted">
                          <span>
                            <strong className="font-mono text-fg tabular-nums">
                              {dinas.totalTickets}
                            </strong>{" "}
                            laporan
                          </span>
                          <span>
                            Tepat waktu:{" "}
                            <strong className="font-mono text-fg tabular-nums">
                              {dinas.totalResolved > 0 ? dinas.slaCompliance : "—"}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Star
                              className="size-3.5 text-amber-500 fill-amber-500"
                              aria-hidden="true"
                            />
                            <strong className="font-mono text-fg tabular-nums">
                              {dinas.ratingAverage != null
                                ? dinas.ratingAverage.toFixed(1)
                                : "—"}
                            </strong>
                          </span>
                        </div>

                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedDinas(dinas)}
                          rightIcon={<ChevronRight className="size-3.5" aria-hidden="true" />}
                          className="min-h-9 px-3 text-xs"
                        >
                          Lihat Detail
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <div className="flex flex-col items-start gap-2 pt-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  density="warga"
                  onClick={() => setShowFormula((value) => !value)}
                  aria-expanded={showFormula}
                  leftIcon={<Info className="size-4" aria-hidden="true" />}
                  className="!min-h-0 !h-auto !px-0 !py-0.5 text-semantic-info hover:text-semantic-info hover:bg-transparent font-semibold text-xs"
                >
                  Cara Hitung Nilai Kerja &amp; Pembagian GPS
                </Button>

                {showFormula && (
                  <div
                    role="note"
                    className="w-full rounded-xl bg-semantic-info-soft border border-sky-200 px-4 py-3 font-sans text-xs leading-[18px] text-semantic-info flex flex-col gap-1.5"
                  >
                    <p className="font-head font-semibold">
                      Penilaian berbasis standar layanan publik &amp; verifikasi lapangan warga
                    </p>
                    <ul className="list-disc pl-4 flex flex-col gap-1 font-medium">
                      {FORMULA_POINTS.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>

            <section
              aria-label="Peta klaster rawan Sidoarjo Surabaya"
              className="flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-head font-semibold text-base leading-[22px] md:text-lg text-fg">
                  Peta Klaster Rawan{" "}
                  {regionFilter === "SURABAYA"
                    ? "Kota Surabaya"
                    : regionFilter === "SIDOARJO"
                      ? "Kab. Sidoarjo"
                      : "Surabaya & Sidoarjo"}
                </h2>
                <span className="font-sans text-xs font-semibold text-brand">
                  {activeCluster
                    ? `${activeCluster.label}`
                    : "Belum ada titik pada filter ini"}
                </span>
              </div>

              <div
                ref={mapHostRef}
                className="relative isolate z-0 h-[250px] md:h-[300px] rounded-2xl border border-line overflow-hidden shadow-card"
              >
                {shouldMountMap ? (
                  <Suspense fallback={<MapSkeleton className="h-full" />}>
                    <CivicLeafletMap
                      clusters={mapClusters}
                      selectedClusterId={activeCluster?.id ?? null}
                      onSelectCluster={setActiveClusterId}
                      ariaLabel="Peta klaster titik rawan Surabaya dan Sidoarjo"
                    />
                  </Suspense>
                ) : (
                  <MapSkeleton className="h-full" />
                )}

                {clusters.length === 0 && (
                  <div className="absolute inset-0 z-[400] flex items-center justify-center p-4 pointer-events-none">
                    <p className="rounded-xl bg-surface/95 border border-line px-3 py-2 text-xs font-medium text-fg-muted text-center shadow-card">
                      Belum ada titik kerusakan pada filter ini.
                    </p>
                  </div>
                )}

                <div className="absolute left-2.5 bottom-2.5 z-[400] rounded-[10px] bg-surface/95 border border-line px-2.5 py-1.5 flex items-center gap-1.5 shadow-card">
                  <span className="font-sans font-medium text-[9px] leading-3 text-fg-muted">
                    Rendah
                  </span>
                  <span
                    className="w-[72px] h-2 rounded-full"
                    style={{
                      background:
                        "linear-gradient(90deg, #14B8A6 0%, #FACC15 55%, #DC2626 100%)",
                    }}
                    aria-hidden="true"
                  />
                  <span className="font-sans font-bold text-[9px] leading-3 text-semantic-error">
                    Rawan Tinggi
                  </span>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Modal Detail Nilai Kerja Instansi */}
      <Modal
        open={Boolean(selectedDinas)}
        onClose={() => setSelectedDinas(null)}
        title={selectedDinas?.fullName || "Detail Nilai Kerja"}
        description={
          selectedDinas
            ? `${selectedDinas.regionLabel} · ${selectedDinas.scope}`
            : undefined
        }
      >
        {selectedDinas &&
          (() => {
            const standing = getPerformanceStanding(selectedDinas.score);
            return (
              <div className="flex flex-col gap-4">
                <div className="rounded-2xl border border-line bg-surface-2/60 p-4 flex items-center gap-3.5">
                  <img
                    src={
                      selectedDinas.score >= 80
                        ? "/mascots/bero-pose1.webp"
                        : "/mascots/bero-pose3.webp"
                    }
                    alt="Bero, maskot dinas"
                    width={56}
                    height={56}
                    className="size-14 rounded-full border border-line bg-surface object-contain p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={standing.variant} size="sm" icon={null}>
                        {standing.label}
                      </Badge>
                      <span className="font-mono font-bold text-xl text-fg tabular-nums">
                        {selectedDinas.score}
                        <span className="text-xs font-sans font-normal text-fg-muted">
                          {" "}
                          / 100
                        </span>
                      </span>
                    </div>
                    <div
                      className="w-full h-2.5 rounded-full bg-surface overflow-hidden"
                      role="progressbar"
                      aria-valuenow={selectedDinas.score}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className={`h-full rounded-full ${standing.barClass}`}
                        style={{ width: `${selectedDinas.score}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { label: "Total Laporan", val: String(selectedDinas.totalTickets) },
                    { label: "Tuntas Warga", val: String(selectedDinas.totalResolved) },
                    {
                      label: "Tepat Waktu",
                      val:
                        selectedDinas.totalResolved > 0
                          ? selectedDinas.slaCompliance
                          : "—",
                    },
                    {
                      label: "Terlambat",
                      val: selectedDinas.chronicCount
                        ? `${selectedDinas.overdueCount} (${selectedDinas.chronicCount} kronis)`
                        : String(selectedDinas.overdueCount),
                    },
                    { label: "Dibantah Warga", val: String(selectedDinas.disputedCount) },
                    { label: "Eskalasi", val: String(selectedDinas.escalatedCount) },
                    {
                      label: "Rasio Dialihkan",
                      val: `${selectedDinas.outOfScopePct.toFixed(1)}%`,
                    },
                    {
                      label: "Rasio Ditolak",
                      val: `${selectedDinas.rejectedSpamPct.toFixed(1)}%`,
                    },
                    {
                      label: "Rating Warga",
                      val:
                        selectedDinas.ratingAverage != null
                          ? `★ ${selectedDinas.ratingAverage.toFixed(1)} (${selectedDinas.ratingCount})`
                          : "Belum ada",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-line bg-surface p-2.5 flex flex-col gap-0.5"
                    >
                      <span className="font-sans text-[11px] text-fg-muted">
                        {item.label}
                      </span>
                      <span className="font-mono font-bold text-sm text-fg tabular-nums">
                        {item.val}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {renderDinasBadges(selectedDinas)}
                </div>

                <div className="rounded-xl border border-line bg-surface-2/40 p-3.5 flex flex-col gap-2">
                  <p className="font-head font-semibold text-xs text-fg">
                    Ulasan Warga Terbaru
                  </p>
                  {selectedDinas.recentRatings.length === 0 ? (
                    <p className="font-sans text-xs text-fg-muted">
                      Belum ada ulasan warga untuk instansi ini. Ulasan muncul setelah laporan tuntas dinilai pelapor.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {selectedDinas.recentRatings.map((rating) => (
                        <li
                          key={rating.id}
                          className="rounded-lg bg-surface border border-line/70 px-3 py-2 text-xs flex flex-col gap-0.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-amber-600">
                              {"★".repeat(Math.max(1, Math.min(5, rating.stars)))}
                            </span>
                            <span className="font-mono text-[10px] text-fg-muted">
                              {rating.citizenAlias} · {rating.ticketCode}
                            </span>
                          </div>
                          <p className="font-sans text-fg leading-snug">
                            “{rating.comment}”
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => setSelectedDinas(null)}
                    className="flex-1 min-h-11"
                  >
                    Tutup
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setSelectedDinas(null);
                      navigate("/peta");
                    }}
                    className="flex-1 min-h-11"
                  >
                    Pantau di Peta
                  </Button>
                </div>
              </div>
            );
          })()}
      </Modal>

      <BottomNavbar activeTab="rapor" />
    </div>
  );
}

export default WargaCatatanPage;

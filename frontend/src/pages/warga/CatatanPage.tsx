import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  MapPin,
  RotateCcw,
  Siren,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import {
  BottomNavbar,
  Header,
  TopNavbar,
} from "../../components/layout/index.ts";
import { Badge, Button, Card, Skeleton, useToast } from "../../components/ui/index.js";
import { CivicLeafletMap } from "../../components/map/CivicLeafletMap.tsx";
import { useLiveSync } from "../../hooks/useLiveSync.ts";
import { getRapor, onJuryEvent } from "../../services/api.js";
import {
  buildRaporLedgerSummary,
  computeSimulatedScore,
  formatDepartmentOnTimeRate,
  formatScoreDeltaFromInitial,
  RAPOR_INITIAL_SCORE,
  RAPOR_SCORE_SCENARIOS,
  type ScoreScenario,
} from "../../utils/raporAudit.ts";
import {
  inferRegionFromCoords,
  mapRaporResponse,
  type RaporDinasCardView,
  type RaporViewModel,
} from "../../utils/ticketMappers.ts";

type InspectorTab = "audit" | "simulasi";
type RegionFilter = "ALL" | "Surabaya" | "Sidoarjo";

function getScoreBarTone(score: number): string {
  if (score < 70) return "bg-semantic-error";
  if (score < RAPOR_INITIAL_SCORE) return "bg-amber-600";
  return "bg-brand";
}

function getScoreTextTone(score: number): string {
  if (score < 70) return "text-semantic-error";
  if (score < RAPOR_INITIAL_SCORE) return "text-amber-700";
  return "text-brand";
}

function getWarningBadges(dinas: RaporDinasCardView) {
  const warnings: Array<{
    key: string;
    variant: "warning" | "error";
    icon: "warn" | "siren";
    label: string;
  }> = [];

  if (dinas.isChronicOverdue) {
    warnings.push({
      key: "chronic",
      variant: "error",
      icon: "siren",
      label: `Terlambat kronis (${dinas.chronicCount})`,
    });
  } else if (dinas.overdueCount > 0) {
    warnings.push({
      key: "overdue",
      variant: "error",
      icon: "warn",
      label: `${dinas.overdueCount} melewati tenggat`,
    });
  }

  if (dinas.disputedCount > 0) {
    warnings.push({
      key: "disputed",
      variant: "warning",
      icon: "warn",
      label: `${dinas.disputedCount} dibantah warga`,
    });
  }

  if (dinas.rejectedSpamPct > 20) {
    warnings.push({
      key: "spam",
      variant: "warning",
      icon: "warn",
      label: `Penolakan tinggi ${dinas.rejectedSpamPct.toFixed(1)}%`,
    });
  }

  if (dinas.outOfScopePct > 25) {
    warnings.push({
      key: "scope",
      variant: "warning",
      icon: "warn",
      label: `Pengalihan tinggi ${dinas.outOfScopePct.toFixed(1)}%`,
    });
  }

  return warnings;
}

/**
 * Catatan Kerja Dinas (/catatan): public civic audit ledger with per-department
 * score breakdown, two-way scoring simulator, and regional hotspot clusters.
 */
export function WargaCatatanPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<RaporViewModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedDeptId, setSelectedDeptId] = useState<string>("");
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("audit");
  const [simulatedEvents, setSimulatedEvents] = useState<Array<ScoreScenario["id"]>>([]);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("ALL");
  const [activeClusterId, setActiveClusterId] = useState<string>("");

  const loadRapor = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const payload = await getRapor();
        setData(mapRaporResponse(payload));
      } catch (err) {
        if (!silent) setError(err);
        showToast({ type: "error", error: err });
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  const { syncLabel, markSynced } = useLiveSync({
    onRefresh: () => loadRapor({ silent: true }),
    intervalMs: 30_000,
    realtimeTable: "DepartmentRating",
  });

  useEffect(() => {
    loadRapor().then(markSynced).catch(() => {});
  }, [loadRapor]);

  useEffect(
    () => onJuryEvent("reset", () => loadRapor({ silent: true }).then(markSynced)),
    [loadRapor]
  );

  const profileLabel =
    user?.role === "ADMIN_DINAS"
      ? `Admin · ${user.departmentShortName || "Dinas"}`
      : user?.aliasName;

  const departments = data?.departments ?? [];
  const allClusters = data?.clusters ?? [];
  const pendingValidationCount = data?.pendingValidationCount ?? 0;

  const activeCount = useMemo(() => {
    const totalMeta = data?.wargaKpiStats.find((s) => s.id === "total")?.meta || "";
    const match = totalMeta.match(/(\d+)\s+aktif/);
    return match ? Number(match[1]) : 0;
  }, [data]);

  const summary = useMemo(
    () => buildRaporLedgerSummary(departments, activeCount, pendingValidationCount),
    [departments, activeCount, pendingValidationCount]
  );

  const selectedDept = useMemo(() => {
    if (departments.length === 0) return null;
    return departments.find((d) => d.id === selectedDeptId) || departments[0];
  }, [departments, selectedDeptId]);

  const filteredClusters = useMemo(() => {
    if (regionFilter === "ALL") return allClusters;
    return allClusters.filter(
      (cluster) => inferRegionFromCoords(cluster.lat, cluster.lng) === regionFilter
    );
  }, [allClusters, regionFilter]);

  const mapClusters = useMemo(
    () =>
      filteredClusters.map((c) => ({
        id: c.id,
        label: c.label,
        count: c.count,
        lat: c.lat,
        lng: c.lng,
      })),
    [filteredClusters]
  );

  const activeCluster =
    filteredClusters.find((cluster) => cluster.id === activeClusterId) ||
    filteredClusters[0] ||
    null;

  const simulatedScore = useMemo(
    () => computeSimulatedScore(simulatedEvents),
    [simulatedEvents]
  );
  const simulatedDelta = formatScoreDeltaFromInitial(simulatedScore);

  const handleSelectDept = (deptId: string) => {
    setSelectedDeptId(deptId);
    setInspectorTab("audit");
  };

  const handleAddScenario = (scenarioId: ScoreScenario["id"]) => {
    setSimulatedEvents((prev) => [...prev.slice(-9), scenarioId]);
  };

  const selectedAuditBreakdown = useMemo(() => {
    if (!selectedDept) return null;
    const onTimePoints = selectedDept.onTimeResolved * 2;
    const escalatedPoints = selectedDept.escalatedCount * -5;
    const inferredOverduePoints =
      selectedDept.score - (RAPOR_INITIAL_SCORE + onTimePoints + escalatedPoints);
    const autoOrLateResolved = Math.max(
      0,
      selectedDept.totalResolved - selectedDept.onTimeResolved
    );
    return {
      onTimePoints,
      escalatedPoints,
      inferredOverduePoints,
      autoOrLateResolved,
      deltaInfo: formatScoreDeltaFromInitial(selectedDept.score),
    };
  }, [selectedDept]);

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <div className="hidden md:contents">
        <TopNavbar profileLabel={profileLabel} />
      </div>
      <div className="contents md:hidden">
        <Header
          regionLabel="Sidoarjo · Surabaya"
          aliasName={user?.aliasName}
          onLoginClick={() => navigate("/login")}
        />
      </div>

      <main className="max-w-[1360px] w-full mx-auto flex-1 px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:py-8 flex flex-col gap-6 md:gap-8">
        {/* Title Row + The One Finding + Primary Citizen Action */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-head font-bold text-2xl leading-tight md:text-[32px] text-fg tracking-tight">
                Catatan Kerja Dinas
              </h1>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-fg-muted">
                <span className="size-1.5 rounded-full bg-green-600" aria-hidden="true" />
                Sinkron {syncLabel}
              </span>
            </div>
            <p className="font-sans text-sm md:text-[15px] leading-relaxed text-fg-muted">
              {loading && !data
                ? "Memuat ringkasan laporan warga Surabaya dan Sidoarjo..."
                : summary.findingHeadline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/peta"
              className="inline-flex items-center gap-2 rounded-full bg-brand text-brand-fg px-4 h-10 text-xs sm:text-sm font-head font-semibold hover:brightness-110 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              <span>
                {pendingValidationCount > 0
                  ? `Cek ${pendingValidationCount} hasil perbaikan`
                  : "Pantau laporan di peta"}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setInspectorTab("simulasi")}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 h-10 text-xs sm:text-sm font-head font-medium text-fg hover:bg-surface-2 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <SlidersHorizontal className="size-3.5 text-brand" aria-hidden="true" />
              <span>Simulasi hitung nilai</span>
            </button>
          </div>
        </header>

        {loading && !data ? (
          <div className="flex flex-col gap-5">
            <Skeleton className="h-20 w-full" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Skeleton className="lg:col-span-7 h-96 w-full" />
              <Skeleton className="lg:col-span-5 h-96 w-full" />
            </div>
          </div>
        ) : error && !data ? (
          <Card className="text-center py-10 flex flex-col items-center gap-3">
            <h2 className="font-head font-semibold text-base text-fg">
              Catatan belum bisa dimuat
            </h2>
            <p className="font-sans text-sm text-fg-muted max-w-md">
              Periksa koneksi internet lalu muat ulang data catatan kerja dinas.
            </p>
            <Button variant="secondary" size="sm" onClick={() => void loadRapor()}>
              Coba Lagi
            </Button>
          </Card>
        ) : (
          <>
            {/* Flat Typographic Summary Strip (reconciled directly with department rows) */}
            <section
              aria-label="Ringkasan catatan kerja"
              className="border-y border-line bg-line grid grid-cols-2 lg:grid-cols-4 gap-px"
            >
              <div className="bg-bg px-4 py-3.5 md:px-5 md:py-4 flex flex-col gap-0.5">
                <span className="font-sans text-xs text-fg-muted">Laporan Masuk</span>
                <span className="font-mono font-bold text-2xl md:text-[28px] leading-8 text-fg tabular-nums">
                  {summary.totalTickets}
                </span>
                <span className="font-sans text-xs text-fg-muted">
                  {summary.totalResolved} tuntas · {activeCount} aktif
                </span>
              </div>

              <div className="bg-bg px-4 py-3.5 md:px-5 md:py-4 flex flex-col gap-0.5">
                <span className="font-sans text-xs text-fg-muted">Selesai Tepat Waktu</span>
                <span
                  className={[
                    "font-mono font-bold text-2xl md:text-[28px] leading-8 tabular-nums",
                    summary.totalResolved > 0 ? "text-brand" : "text-fg-muted",
                  ].join(" ")}
                >
                  {summary.onTimeRateLabel}
                </span>
                <span className="font-sans text-xs text-fg-muted">
                  {summary.totalResolved > 0
                    ? `${summary.onTimeResolved} dari ${summary.totalResolved} laporan tuntas`
                    : "Belum ada laporan tuntas"}
                </span>
              </div>

              <div className="bg-bg px-4 py-3.5 md:px-5 md:py-4 flex flex-col gap-0.5">
                <span className="font-sans text-xs text-fg-muted">Melewati Tenggat</span>
                <span
                  className={[
                    "font-mono font-bold text-2xl md:text-[28px] leading-8 tabular-nums",
                    summary.overdueCount > 0 ? "text-semantic-error" : "text-fg",
                  ].join(" ")}
                >
                  {summary.overdueCount}
                </span>
                <span className="font-sans text-xs text-fg-muted">
                  {summary.overdueCount > 0
                    ? "Potong nilai 3 sampai 6 poin"
                    : "Semua masih sesuai tenggat"}
                </span>
              </div>

              <div className="bg-bg px-4 py-3.5 md:px-5 md:py-4 flex flex-col gap-0.5">
                <span className="font-sans text-xs text-fg-muted">Naik ke Pengawasan</span>
                <span
                  className={[
                    "font-mono font-bold text-2xl md:text-[28px] leading-8 tabular-nums",
                    summary.escalatedCount > 0 ? "text-semantic-error" : "text-fg",
                  ].join(" ")}
                >
                  {summary.escalatedCount}
                </span>
                <span className="font-sans text-xs text-fg-muted">
                  {summary.escalatedCount > 0
                    ? "Potong 5 poin per laporan"
                    : "Tidak ada eskalasi aktif"}
                </span>
              </div>
            </section>

            {/* Asymmetric Civic Audit Split: Left Ledger (7 cols) + Right Audit/Simulator (5 cols) */}
            <section
              aria-label="Rapor instansi dan bedah penilaian"
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start"
            >
              {/* Left: Department Audit Ledger */}
              <div className="lg:col-span-7 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-head font-semibold text-base md:text-lg text-fg">
                    Rapor {departments.length} Instansi Mitra
                  </h2>
                  <span className="font-sans text-xs text-fg-muted">
                    Pilih dinas untuk melihat rincian poin dan ulasan warga
                  </span>
                </div>

                <div className="rounded-2xl border border-line bg-surface overflow-hidden divide-y divide-line">
                  {departments.map((dinas, index) => {
                    const isSelected = selectedDept?.id === dinas.id;
                    const deltaInfo = formatScoreDeltaFromInitial(dinas.score);
                    const onTimeLabel = formatDepartmentOnTimeRate(dinas);
                    const warnings = getWarningBadges(dinas);

                    return (
                      <button
                        key={dinas.id}
                        type="button"
                        onClick={() => handleSelectDept(dinas.id)}
                        aria-pressed={isSelected}
                        className={[
                          "w-full text-left p-4 md:px-5 md:py-4 flex flex-col gap-3 transition-colors duration-150 cursor-pointer",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand",
                          isSelected
                            ? "bg-surface-2/65 border-l-[3px] border-l-brand"
                            : "hover:bg-surface-2/35 border-l-[3px] border-l-transparent",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="font-mono text-xs font-semibold text-fg-muted pt-0.5 tabular-nums shrink-0">
                              #{index + 1}
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-head font-semibold text-[15px] leading-5 text-fg truncate">
                                {dinas.mobileName || dinas.name}
                              </h3>
                              <p className="font-sans text-xs text-fg-muted truncate">
                                {dinas.scope}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end shrink-0">
                            <div className="flex items-baseline gap-1">
                              <span
                                className={[
                                  "font-mono font-bold text-2xl leading-none tabular-nums",
                                  getScoreTextTone(dinas.score),
                                ].join(" ")}
                              >
                                {dinas.score}
                              </span>
                              <span className="font-mono text-[11px] text-fg-muted">/100</span>
                            </div>
                            <span
                              className={[
                                "font-mono text-[11px] mt-0.5 tabular-nums",
                                deltaInfo.tone === "negative"
                                  ? "text-semantic-error"
                                  : deltaInfo.tone === "positive"
                                    ? "text-brand"
                                    : "text-fg-muted",
                              ].join(" ")}
                            >
                              {deltaInfo.label}
                            </span>
                          </div>
                        </div>

                        {/* Progress bar with baseline 80 marker */}
                        <div className="relative w-full h-1.5 rounded-full bg-surface-2">
                          <div
                            className={[
                              "h-full rounded-full transition-all duration-300",
                              getScoreBarTone(dinas.score),
                            ].join(" ")}
                            style={{ width: `${dinas.score}%` }}
                          />
                          <span
                            aria-hidden="true"
                            title={`Modal awal ${RAPOR_INITIAL_SCORE}`}
                            className="absolute top-[-3px] bottom-[-3px] w-[1.5px] bg-fg/40"
                            style={{ left: `${RAPOR_INITIAL_SCORE}%` }}
                          />
                        </div>

                        {/* Reconciled metrics row (no fake 100%, actual overdueCount) */}
                        <div className="grid grid-cols-5 gap-2 pt-0.5">
                          <div className="flex flex-col">
                            <span className="font-sans text-[11px] text-fg-muted">Masuk</span>
                            <span className="font-mono text-xs font-semibold text-fg tabular-nums">
                              {dinas.totalTickets}
                            </span>
                          </div>
                          <div className="flex flex-col">
                            <span className="font-sans text-[11px] text-fg-muted">Tepat Waktu</span>
                            <span
                              className={[
                                "font-mono text-xs font-semibold tabular-nums",
                                dinas.totalResolved > 0 ? "text-fg" : "text-fg-muted",
                              ].join(" ")}
                            >
                              {onTimeLabel}
                            </span>
                          </div>
                          <div className="flex flex-col">
                            <span className="font-sans text-[11px] text-fg-muted">Terlambat</span>
                            <span
                              className={[
                                "font-mono text-xs font-semibold tabular-nums",
                                dinas.overdueCount > 0 ? "text-semantic-error" : "text-fg",
                              ].join(" ")}
                            >
                              {dinas.overdueCount}
                            </span>
                          </div>
                          <div className="flex flex-col">
                            <span className="font-sans text-[11px] text-fg-muted">Dialihkan</span>
                            <span className="font-mono text-xs font-semibold text-fg tabular-nums">
                              {dinas.outOfScopePct.toFixed(1)}%
                            </span>
                          </div>
                          <div className="flex flex-col items-end">
                            <span className="font-sans text-[11px] text-fg-muted">Ulasan</span>
                            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-fg tabular-nums">
                              {dinas.ratingAverage != null ? (
                                <>
                                  <Star
                                    className="size-3 text-amber-500 fill-amber-500"
                                    aria-hidden="true"
                                  />
                                  <span>{dinas.ratingAverage.toFixed(1)}</span>
                                  <span className="text-fg-muted font-normal">
                                    ({dinas.ratingCount})
                                  </span>
                                </>
                              ) : (
                                <span className="text-fg-muted">-</span>
                              )}
                            </span>
                          </div>
                        </div>

                        {warnings.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {warnings.map((warning) => (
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
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Sticky Inspector (Department Audit Slip & Two-Way Scoring Simulator) */}
              <aside
                aria-label="Bedah nilai dan simulasi hitung"
                className="lg:col-span-5 lg:sticky lg:top-20 rounded-2xl border border-line bg-surface overflow-hidden flex flex-col"
              >
                {/* Segmented Tab Switch */}
                <div
                  role="tablist"
                  aria-label="Mode rincian nilai kerja"
                  className="grid grid-cols-2 border-b border-line bg-surface-2/40 p-1 gap-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={inspectorTab === "audit"}
                    onClick={() => setInspectorTab("audit")}
                    className={[
                      "rounded-xl py-2 px-3 font-head text-xs font-semibold transition cursor-pointer",
                      inspectorTab === "audit"
                        ? "bg-surface text-fg border border-line"
                        : "text-fg-muted hover:text-fg",
                    ].join(" ")}
                  >
                    Rincian {selectedDept?.mobileName || "Dinas"}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={inspectorTab === "simulasi"}
                    onClick={() => setInspectorTab("simulasi")}
                    className={[
                      "rounded-xl py-2 px-3 font-head text-xs font-semibold transition cursor-pointer",
                      inspectorTab === "simulasi"
                        ? "bg-surface text-fg border border-line"
                        : "text-fg-muted hover:text-fg",
                    ].join(" ")}
                  >
                    Simulasi 2 Arah
                  </button>
                </div>

                {inspectorTab === "audit" && selectedDept && selectedAuditBreakdown ? (
                  <div className="p-4 md:p-5 flex flex-col gap-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-sans text-xs text-fg-muted">Slip audit nilai kerja</p>
                        <h3 className="font-head font-bold text-lg text-fg">
                          {selectedDept.fullName}
                        </h3>
                        <p className="font-sans text-xs text-fg-muted mt-0.5">
                          {selectedDept.scope}
                        </p>
                      </div>
                      <span
                        className={[
                          "font-mono font-bold text-3xl leading-none tabular-nums shrink-0",
                          getScoreTextTone(selectedDept.score),
                        ].join(" ")}
                      >
                        {selectedDept.score}
                      </span>
                    </div>

                    {/* Score Audit Ledger */}
                    <div className="flex flex-col gap-1">
                      <h4 className="font-head text-xs font-semibold text-fg">
                        Asal angka nilai ({selectedAuditBreakdown.deltaInfo.label})
                      </h4>
                      <dl className="divide-y divide-line border-y border-line text-xs">
                        <div className="py-2 flex items-center justify-between gap-3">
                          <dt className="text-fg-muted">Modal awal setiap instansi mitra</dt>
                          <dd className="font-mono font-semibold text-fg tabular-nums">
                            {RAPOR_INITIAL_SCORE}
                          </dd>
                        </div>

                        <div className="py-2 flex items-center justify-between gap-3">
                          <dt className="text-fg-muted">
                            Tepat waktu dikonfirmasi warga ({selectedDept.onTimeResolved} laporan)
                          </dt>
                          <dd
                            className={[
                              "font-mono font-semibold tabular-nums",
                              selectedAuditBreakdown.onTimePoints > 0
                                ? "text-brand"
                                : "text-fg-muted",
                            ].join(" ")}
                          >
                            {selectedAuditBreakdown.onTimePoints > 0
                              ? `+${selectedAuditBreakdown.onTimePoints}`
                              : "0"}
                          </dd>
                        </div>

                        <div className="py-2 flex items-center justify-between gap-3">
                          <dt className="text-fg-muted">
                            Melewati tenggat ({selectedDept.overdueCount} laporan · -3 atau -6)
                          </dt>
                          <dd
                            className={[
                              "font-mono font-semibold tabular-nums",
                              selectedAuditBreakdown.inferredOverduePoints < 0
                                ? "text-semantic-error"
                                : "text-fg-muted",
                            ].join(" ")}
                          >
                            {selectedAuditBreakdown.inferredOverduePoints < 0
                              ? String(selectedAuditBreakdown.inferredOverduePoints)
                              : "0"}
                          </dd>
                        </div>

                        <div className="py-2 flex items-center justify-between gap-3">
                          <dt className="text-fg-muted">
                            Naik ke pengawasan ({selectedDept.escalatedCount} laporan · -5)
                          </dt>
                          <dd
                            className={[
                              "font-mono font-semibold tabular-nums",
                              selectedAuditBreakdown.escalatedPoints < 0
                                ? "text-semantic-error"
                                : "text-fg-muted",
                            ].join(" ")}
                          >
                            {selectedAuditBreakdown.escalatedPoints < 0
                              ? String(selectedAuditBreakdown.escalatedPoints)
                              : "0"}
                          </dd>
                        </div>

                        <div className="py-2 flex items-center justify-between gap-3">
                          <dt className="text-fg-muted">
                            Tutup otomatis / selesai terlambat ({selectedAuditBreakdown.autoOrLateResolved} laporan)
                          </dt>
                          <dd className="font-mono font-semibold text-fg-muted tabular-nums">
                            0
                          </dd>
                        </div>

                        <div className="py-2.5 flex items-center justify-between gap-3 bg-surface-2/45 px-2 -mx-2">
                          <dt className="font-head font-semibold text-fg">Nilai kerja saat ini</dt>
                          <dd className="font-mono font-bold text-sm text-fg tabular-nums">
                            {selectedDept.score} / 100
                          </dd>
                        </div>
                      </dl>
                      <p className="font-sans text-[11px] leading-relaxed text-fg-muted pt-1">
                        Dinas tidak bisa menaikkan skornya sendiri. Tambahan +2 hanya tercatat saat
                        warga sekitar ikut mengonfirmasi perbaikan di halaman laporan.
                      </p>
                    </div>

                    {/* Citizen Voices (Two-way Rating separated from system SLA score) */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-head text-xs font-semibold text-fg">
                          Penilaian Warga di Lapangan
                        </h4>
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-fg tabular-nums">
                          {selectedDept.ratingAverage != null ? (
                            <>
                              <Star
                                className="size-3.5 text-amber-500 fill-amber-500"
                                aria-hidden="true"
                              />
                              <span>{selectedDept.ratingAverage.toFixed(1)}/5</span>
                              <span className="font-sans font-normal text-fg-muted">
                                ({selectedDept.ratingCount} ulasan)
                              </span>
                            </>
                          ) : (
                            <span className="font-sans font-normal text-fg-muted">
                              Belum ada ulasan
                            </span>
                          )}
                        </span>
                      </div>

                      {selectedDept.recentRatings.length > 0 ? (
                        <ul className="divide-y divide-line border-t border-line">
                          {selectedDept.recentRatings.map((rating) => (
                            <li key={rating.id} className="py-2.5 flex flex-col gap-1">
                              <p className="font-sans text-xs leading-relaxed text-fg">
                                "{rating.comment}"
                              </p>
                              <div className="flex items-center justify-between gap-2 text-[11px] text-fg-muted">
                                <span className="font-medium">{rating.citizenAlias}</span>
                                <span className="font-mono tabular-nums">
                                  {rating.stars.toFixed(1)}/5
                                  {rating.ticketCode ? ` · ${rating.ticketCode}` : ""}
                                </span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="rounded-xl border border-line bg-bg px-3.5 py-3 text-xs text-fg-muted">
                          Belum ada ulasan warga untuk {selectedDept.mobileName}. Ulasan terbuka
                          setelah laporan selesai diverifikasi bersama.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Tab 2: Interactive Two-Way Scoring Simulator */
                  <div className="p-4 md:p-5 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-head font-bold text-base text-fg">
                          Coba Simulasi Nilai 2 Arah
                        </h3>
                        <p className="font-sans text-xs leading-relaxed text-fg-muted mt-0.5">
                          Tekan kejadian di bawah untuk melihat bagaimana kerja petugas dan peran
                          warga mengubah skor dari modal awal {RAPOR_INITIAL_SCORE}.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSimulatedEvents([])}
                        disabled={simulatedEvents.length === 0}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-[11px] font-head font-medium text-fg hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                      >
                        <RotateCcw className="size-3" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    </div>

                    {/* Live simulated score meter */}
                    <div className="rounded-xl border border-line bg-bg p-3.5 flex flex-col gap-2">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-sans text-xs text-fg-muted">Skor simulasi</span>
                        <div className="flex items-baseline gap-2">
                          <span
                            className={[
                              "font-mono font-bold text-2xl leading-none tabular-nums",
                              getScoreTextTone(simulatedScore),
                            ].join(" ")}
                          >
                            {simulatedScore}
                          </span>
                          <span className="font-mono text-[11px] text-fg-muted">
                            ({simulatedDelta.label})
                          </span>
                        </div>
                      </div>
                      <div className="relative w-full h-2 rounded-full bg-surface-2">
                        <div
                          className={[
                            "h-full rounded-full transition-all duration-200",
                            getScoreBarTone(simulatedScore),
                          ].join(" ")}
                          style={{ width: `${simulatedScore}%` }}
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-[-3px] bottom-[-3px] w-[1.5px] bg-fg/45"
                          style={{ left: `${RAPOR_INITIAL_SCORE}%` }}
                        />
                      </div>
                      <span className="font-sans text-[11px] text-fg-muted">
                        {simulatedEvents.length === 0
                          ? "Belum ada kejadian dipilih. Garis tipis menandai modal awal 80."
                          : `${simulatedEvents.length} kejadian diterapkan pada simulasi (batas 0 sampai 100).`}
                      </span>
                    </div>

                    {/* Scenario buttons */}
                    <div className="flex flex-col divide-y divide-line border-y border-line">
                      {RAPOR_SCORE_SCENARIOS.map((scenario) => {
                        const sign = scenario.delta > 0 ? `+${scenario.delta}` : String(scenario.delta);
                        const deltaTone =
                          scenario.delta > 0
                            ? "text-brand"
                            : scenario.delta < 0
                              ? "text-semantic-error"
                              : "text-fg-muted";

                        return (
                          <button
                            key={scenario.id}
                            type="button"
                            onClick={() => handleAddScenario(scenario.id)}
                            className="py-2.5 text-left flex items-start justify-between gap-3 hover:bg-surface-2/40 px-2 -mx-2 rounded-lg transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          >
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <span className="font-head text-xs font-semibold text-fg">
                                {scenario.label}
                              </span>
                              <span className="font-sans text-[11px] leading-snug text-fg-muted">
                                {scenario.explanation}
                              </span>
                            </div>
                            <span
                              className={[
                                "font-mono text-xs font-bold tabular-nums shrink-0 pt-0.5",
                                deltaTone,
                              ].join(" ")}
                            >
                              {sign}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </aside>
            </section>

            {/* Hotspot Map + Regional Directory */}
            <section
              aria-label="Peta klaster rawan Sidoarjo Surabaya"
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-head font-semibold text-base md:text-lg text-fg">
                    Titik Rawan Surabaya dan Sidoarjo
                  </h2>
                  <p className="font-sans text-xs text-fg-muted">
                    Pilih wilayah atau ketuk titik di daftar untuk menyorot lokasi pada peta.
                  </p>
                </div>

                <div className="inline-flex items-center rounded-full border border-line bg-surface p-0.5 self-start sm:self-auto">
                  {(["ALL", "Surabaya", "Sidoarjo"] as const).map((region) => {
                    const active = regionFilter === region;
                    return (
                      <button
                        key={region}
                        type="button"
                        onClick={() => {
                          setRegionFilter(region);
                          setActiveClusterId("");
                        }}
                        className={[
                          "rounded-full px-3 py-1 font-head text-xs font-medium transition cursor-pointer",
                          active
                            ? "bg-brand text-brand-fg font-semibold"
                            : "text-fg-muted hover:text-fg",
                        ].join(" ")}
                      >
                        {region === "ALL" ? "Semua" : region}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-8 relative h-[280px] md:h-[340px] rounded-2xl border border-line overflow-hidden">
                  <CivicLeafletMap
                    clusters={mapClusters}
                    selectedClusterId={activeCluster?.id ?? null}
                    onSelectCluster={setActiveClusterId}
                    ariaLabel="Peta klaster titik rawan Surabaya dan Sidoarjo"
                  />

                  {filteredClusters.length === 0 && (
                    <div className="absolute inset-0 z-[400] flex items-center justify-center p-4 pointer-events-none">
                      <p className="rounded-xl bg-surface/95 border border-line px-3 py-2 text-xs font-medium text-fg-muted text-center">
                        Belum ada titik kerusakan pada wilayah ini.
                      </p>
                    </div>
                  )}

                  <div className="absolute left-2.5 bottom-2.5 z-[400] rounded-lg bg-surface/95 border border-line px-2.5 py-1.5 flex items-center gap-1.5">
                    <span className="font-sans font-medium text-[10px] leading-3 text-fg-muted">
                      Rendah
                    </span>
                    <span
                      className="w-16 h-1.5 rounded-full"
                      style={{
                        background:
                          "linear-gradient(90deg, #14B8A6 0%, #FACC15 55%, #DC2626 100%)",
                      }}
                      aria-hidden="true"
                    />
                    <span className="font-sans font-semibold text-[10px] leading-3 text-semantic-error">
                      Rawan Tinggi
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-4 rounded-2xl border border-line bg-surface flex flex-col justify-between overflow-hidden">
                  <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                    <span className="font-head text-xs font-semibold text-fg">
                      Klaster Terpadat ({filteredClusters.length})
                    </span>
                    <Link
                      to="/peta"
                      className="font-head text-xs font-semibold text-brand hover:underline"
                    >
                      Buka Peta Penuh
                    </Link>
                  </div>

                  {filteredClusters.length > 0 ? (
                    <ul className="divide-y divide-line overflow-y-auto max-h-[280px]">
                      {filteredClusters.slice(0, 6).map((cluster) => {
                        const isSelected = activeCluster?.id === cluster.id;
                        return (
                          <li key={cluster.id}>
                            <button
                              type="button"
                              onClick={() => setActiveClusterId(cluster.id)}
                              className={[
                                "w-full px-4 py-3 text-left flex items-center justify-between gap-2 transition cursor-pointer",
                                isSelected ? "bg-surface-2/65" : "hover:bg-surface-2/35",
                              ].join(" ")}
                            >
                              <span className="inline-flex items-center gap-2 min-w-0">
                                <MapPin
                                  className={[
                                    "size-3.5 shrink-0",
                                    isSelected ? "text-brand" : "text-fg-muted",
                                  ].join(" ")}
                                  aria-hidden="true"
                                />
                                <span className="font-sans text-xs font-medium text-fg truncate">
                                  {cluster.label}
                                </span>
                              </span>
                              <span className="font-mono text-xs font-semibold text-fg tabular-nums shrink-0">
                                {cluster.count} titik
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="p-4 text-xs text-fg-muted">
                      Belum ada klaster tercatat untuk pilihan wilayah ini.
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <BottomNavbar activeTab="rapor" />
    </div>
  );
}

export default WargaCatatanPage;

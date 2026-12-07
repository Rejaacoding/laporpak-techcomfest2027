import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  LocateFixed,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  ThumbsUp,
  User,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { BottomNavbar, Header, TopNavbar } from "../../components/layout/index.ts";
import {
  Badge,
  Button,
  Card,
  Modal,
  Skeleton,
  Textarea,
  useToast,
} from "../../components/ui/index.js";
import {
  fetchSampleAsBase64,
  getTicketDetail,
  getTicketMediaSignedUrl,
  issueCaptureNonce,
  onJuryEvent,
  rateTicket,
  supportTicket,
  validateTicket,
  verifyTicketAudit,
} from "../../services/api.js";
import { humanizeError } from "../../utils/humanize.js";
import { inferRegionFromCoords } from "../../utils/ticketMappers.ts";
import { downloadAuditProofPng } from "../../utils/auditProofCard.ts";
import { useLiveSync } from "../../hooks/useLiveSync.ts";
import LiveCameraCapture from "../../components/camera/LiveCameraCapture.jsx";

interface TicketDetailView {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  categoryLabel: string;
  tier: string;
  status: string;
  statusLabel: string;
  publicLat: number;
  publicLng: number;
  reporterAlias: string;
  department?: { name?: string; shortName?: string } | null;
  beforePhotoUrl?: string | null;
  afterPhotoUrl?: string | null;
  repairCapturedAt?: string | null;
  repairDistanceMeters?: number | null;
  isFastResolveAnomaly?: boolean;
  beritaAcaraUrl?: string | null;
  isNsfwPendingReview?: boolean;
  isLowQualityOverride?: boolean;
  syncedAt?: string | null;
  slaDeadline?: string | null;
  validationStartedAt?: string | null;
  coolingEndsAt?: string | null;
  disputedAt?: string | null;
  disputeCount?: number;
  isAppealRound?: boolean;
  supportCount?: number;
  outOfScopeAgency?: string | null;
  outOfScopeReason?: string | null;
  rejectedSpamReason?: string | null;
  closedResolutionNote?: string | null;
  quorum: {
    currentWeight: number;
    targetWeight: number;
    uniqueValidators: number;
    minValidators: number;
    hasEarlySupporter?: boolean;
    isCoolingHold?: boolean;
    coolingEndsAt?: string | null;
    phase?: string | null;
  };
  ratings?: {
    average?: number | null;
    count?: number;
    hasRated?: boolean;
    canRate?: boolean;
    items: Array<{
      id: string;
      stars: number;
      comment: string;
      citizenAlias: string;
      createdAt: string;
    }>;
  };
  timeline?: Array<{
    id: string;
    actorDisplayLabel?: string;
    action: string;
    note?: string;
    toStatusLabel?: string;
    createdAt: string;
    currentHash?: string;
  }>;
  uiFlags: {
    canSupport: boolean;
    canVoteConfirm: boolean;
    canDispute: boolean;
    canConfirmAsReporter48_72: boolean;
    disabledReasons: Record<string, string>;
  };
}

interface Coordinates {
  lat: number;
  lng: number;
  accuracy: number;
}

function formatWib(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  })} WIB`;
}

function starRow(stars: number): string {
  const filled = Math.max(0, Math.min(5, stars));
  return "★".repeat(filled) + "☆".repeat(5 - filled);
}

function gpsLabel(coords: Coordinates | null): string {
  if (!coords) return "Lokasi belum dikunci";
  return `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)} · akurasi ${Math.round(coords.accuracy)} m`;
}

/**
 * Detail Laporan & Uji Publik (/tiket/:id) — foto before/after, kuorum,
 * validasi warga, segel audit, dan rating Catatan.
 */
export function WargaTiketPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { user, accessToken } = useAuth();
  const { showToast } = useToast();

  const [detail, setDetail] = useState<TicketDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsDenied, setGpsDenied] = useState(false);
  const [beforePhotoUrl, setBeforePhotoUrl] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [slider, setSlider] = useState(50);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [evidencePhoto, setEvidencePhoto] = useState<string | null>(null);
  const [clientNsfwScore, setClientNsfwScore] = useState(0);
  const [note, setNote] = useState("");
  const [actionLoading, setActionLoading] = useState<
    "support" | "confirm" | "dispute" | "rating" | null
  >(null);
  const [actionError, setActionError] = useState("");
  const [supportPop, setSupportPop] = useState(false);
  const [audit, setAudit] = useState<{
    verifiedChain: boolean;
    totalEntries: number;
    tamperedAtIndex?: number | null;
  } | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [downloadingProof, setDownloadingProof] = useState(false);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState("");
  const [celebration, setCelebration] = useState<{
    mascot: "pipit-pose1" | "bero-pose1";
    badge: string;
    title: string;
    message: string;
  } | null>(null);
  const requestIdRef = useRef(0);
  const cameraOpenRef = useRef(false);
  cameraOpenRef.current = cameraOpen;

  useEffect(() => {
    requestIdRef.current += 1;
    setDetail(null);
    setBeforePhotoUrl(null);
    setEvidencePhoto(null);
    setNote("");
    setAudit(null);
    setActionError("");
    setSlider(50);
    setRatingStars(5);
    setRatingComment("");
  }, [id]);

  const loadDetail = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!id) return;
      const requestId = ++requestIdRef.current;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const query = coords
          ? { lat: coords.lat, lng: coords.lng, accuracy: coords.accuracy }
          : {};
        const payload = await getTicketDetail(id, query, accessToken);
        if (requestId === requestIdRef.current) setDetail(payload);
      } catch (err) {
        if (!silent && requestId === requestIdRef.current) setError(err);
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    },
    [id, accessToken, user?.aliasName, coords]
  );

  const { nowMs, markSynced } = useLiveSync({
    onRefresh: () => loadDetail({ silent: true }),
    intervalMs: 25_000,
    enabled: Boolean(id),
    realtimeTable: "Ticket",
  });

  useEffect(() => {
    loadDetail().then(markSynced).catch(() => {});
  }, [loadDetail]);

  useEffect(
    () => onJuryEvent("reset", () => loadDetail({ silent: true }).then(markSynced)),
    [loadDetail]
  );

  useEffect(
    () =>
      onJuryEvent("gps", (simulated: { lat?: number; lng?: number; accuracyMeters?: number }) => {
        const lat = Number(simulated?.lat);
        const lng = Number(simulated?.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        setGpsDenied(false);
        setCoords({ lat, lng, accuracy: Number(simulated?.accuracyMeters ?? 10) });
        showToast({ type: "info", message: "GPS simulasi juri diterapkan." });
      }),
    [showToast]
  );

  useEffect(
    () =>
      onJuryEvent("capture", async (simulated: { samplePath?: string }) => {
        if (cameraOpenRef.current || !simulated?.samplePath) return;
        try {
          const photo = await fetchSampleAsBase64(simulated.samplePath);
          setEvidencePhoto(photo);
          setClientNsfwScore(0);
          setCameraOpen(false);
          showToast({ type: "success", message: "Foto bukti simulasi juri siap dikirim." });
        } catch (err) {
          showToast({ type: "error", error: err });
        }
      }),
    [showToast]
  );

  const requestGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsDenied(true);
      return;
    }
    setGpsLoading(true);
    setGpsDenied(false);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
          accuracy: Math.round(position.coords.accuracy),
        });
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) setGpsDenied(true);
        else {
          showToast({
            type: "warning",
            message: "Posisi GPS belum terkunci. Coba lagi di area terbuka.",
          });
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [showToast]);

  if (!id) {
    return (
      <div className="min-h-screen bg-bg text-fg flex flex-col">
        <TopNavbar />
        <main className="max-w-lg mx-auto p-6">
          <Card className="text-center py-10">
            <p className="font-head font-semibold">Laporan tidak ditemukan.</p>
          </Card>
        </main>
      </div>
    );
  }

  const status = detail?.status || "";
  const isPending = status === "PENDING_VALIDATION";
  const isDisputed = status === "DISPUTED";
  const isEscalated = status === "ESCALATED";
  const isClosed = status === "CLOSED" || status === "AUTO_CLOSED";
  const isTerminal = ["CLOSED", "AUTO_CLOSED", "OUT_OF_SCOPE", "REJECTED_SPAM"].includes(status);
  const gpsReady =
    coords !== null && Number.isFinite(coords.accuracy) && coords.accuracy <= 50;
  const reporterFreeConfirm = Boolean(detail?.uiFlags.canConfirmAsReporter48_72);
  const canConfirm = Boolean(
    detail?.uiFlags.canVoteConfirm && (reporterFreeConfirm || gpsReady)
  );
  const canDispute = Boolean(detail?.uiFlags.canDispute && gpsReady);
  const disabledReasons = detail?.uiFlags.disabledReasons || {};
  const beforeSrc = beforePhotoUrl || detail?.beforePhotoUrl || null;
  const afterSrc = detail?.afterPhotoUrl || null;
  const showBeforeBlur = Boolean(detail?.isNsfwPendingReview && !beforeSrc);
  const quorum = detail?.quorum;
  const ratings = detail?.ratings;
  const coolingHold =
    Boolean(quorum?.isCoolingHold) &&
    Boolean(quorum?.coolingEndsAt) &&
    new Date(quorum.coolingEndsAt).getTime() > nowMs;

  const requireLogin = () => {
    if (user) return true;
    showToast({
      type: "info",
      title: "Masuk dulu untuk ikut menilai",
      message: "Akun warga diperlukan agar setiap suara tercatat adil.",
    });
    navigate("/login", { state: { from: `/tiket/${id}` } });
    return false;
  };

  const handleSupport = async () => {
    if (!detail || !requireLogin()) return;
    setActionError("");
    setActionLoading("support");
    try {
      await supportTicket(detail.id, accessToken);
      setSupportPop(true);
      window.setTimeout(() => setSupportPop(false), 380);
      showToast({
        type: "success",
        mascot: "pipit-pose1",
        title: "Dukungan tercatat!",
        message: "Pipit mencatat suaramu — dukungan warga ikut mendorong dinas lebih sigap.",
      });
      await loadDetail();
    } catch (err) {
      const message = humanizeError(err);
      setActionError(message);
      showToast({ type: "error", error: err });
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirm = async () => {
    if (!detail || !requireLogin()) return;
    if (!canConfirm) {
      showToast({
        type: "warning",
        title: "Belum bisa menekan Sudah Beres",
        message: reporterFreeConfirm
          ? "Suaramu sudah tercatat pada putaran ini."
          : disabledReasons.confirm || "Kunci GPS dalam radius 100 m terlebih dahulu.",
      });
      return;
    }
    setActionError("");
    setActionLoading("confirm");
    try {
      const body: Record<string, unknown> = { type: "CONFIRM_RESOLVED" };
      if (!reporterFreeConfirm && coords) {
        body.lat = coords.lat;
        body.lng = coords.lng;
        body.gpsAccuracyMeters = coords.accuracy;
      }
      const result = await validateTicket(detail.id, body, accessToken);
      const confirmTitle = result?.closed
        ? "Laporan tuntas terverifikasi!"
        : result?.coolingHold
          ? "Kuorum tercapai!"
          : "Suara 'Sudah Beres' tercatat!";
      const confirmMessage = result?.closed
        ? "Kuorum warga terpenuhi. Terima kasih sudah menjaga fasilitas publik bareng Pipit."
        : result?.coolingHold
          ? "Suara warga sudah cukup — laporan menunggu masa tayang publik 6 jam sebelum dikunci agar transparan."
          : `Kuorum sementara ${result?.quorumWeight ?? 0} / ${result?.targetWeight ?? quorum?.targetWeight ?? 2} poin.`;
      showToast({
        type: "success",
        mascot: result?.closed ? "bero-pose1" : "pipit-pose1",
        title: confirmTitle,
        message: confirmMessage,
      });
      setCelebration({
        mascot: result?.closed ? "bero-pose1" : "pipit-pose1",
        badge: result?.closed ? "Laporan Tuntas" : "Uji Publik Tercatat",
        title: confirmTitle,
        message: confirmMessage,
      });
      await loadDetail();
    } catch (err) {
      const message = humanizeError(err);
      setActionError(message);
      showToast({ type: "error", error: err });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDispute = async () => {
    if (!detail || !requireLogin()) return;
    if (!canDispute) {
      showToast({
        type: "warning",
        title: "Klaim Palsu belum bisa dikirim",
        message: disabledReasons.dispute || "Kunci GPS dalam radius 100 m terlebih dahulu.",
      });
      return;
    }
    if (!evidencePhoto) {
      setCameraOpen(true);
      showToast({
        type: "info",
        title: "Ambil foto bukti",
        message: "Klaim Palsu wajib disertai foto langsung dari lokasi.",
      });
      return;
    }
    setActionError("");
    setActionLoading("dispute");
    try {
      const nonce = await issueCaptureNonce(
        { actionType: "DISPUTE_TICKET", ticketId: detail.id },
        accessToken
      );
      const captureNonce = nonce?.captureNonce || nonce?.nonce;
      if (!captureNonce) throw new Error("Kupon foto tidak diterima. Silakan ambil ulang.");
      await validateTicket(
        detail.id,
        {
          type: "DISPUTE_FALSE",
          lat: coords?.lat,
          lng: coords?.lng,
          gpsAccuracyMeters: coords?.accuracy,
          captureNonce,
          photoBase64: evidencePhoto,
          clientNsfwScore,
          ...(note.trim() ? { note: note.trim() } : {}),
        },
        accessToken
      );
      setEvidencePhoto(null);
      setNote("");
      showToast({
        type: "success",
        mascot: "pipit-pose1",
        title: "Bantahan terkirim!",
        message: "Dinas wajib menanggapi bukti lapanganmu maksimal 24 jam.",
      });
      setCelebration({
        mascot: "pipit-pose1",
        badge: "Bantahan Warga Aktif",
        title: "Terima kasih sudah mengawal jujur!",
        message: "Foto bukti lapanganmu sudah tercatat di log publik. Dinas wajib merespons maksimal 24 jam.",
      });
      await loadDetail();
    } catch (err) {
      const message = humanizeError(err);
      setActionError(message);
      showToast({ type: "error", error: err });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRate = async () => {
    if (!detail || !ratings?.canRate) return;
    if (ratingComment.trim().length < 5) {
      setActionError("Alasan singkat minimal 5 karakter.");
      return;
    }
    setActionError("");
    setActionLoading("rating");
    try {
      await rateTicket(
        detail.id,
        { stars: ratingStars, comment: ratingComment.trim() },
        accessToken
      );
      setRatingComment("");
      showToast({
        type: "success",
        mascot: "pipit-pose1",
        title: "Ulasan tersimpan!",
        message: "Terima kasih, penilaianmu membantu warga lain memantau kinerja dinas.",
      });
      setCelebration({
        mascot: "pipit-pose1",
        badge: `Penilaian ${ratingStars} Bintang`,
        title: "Terima kasih atas ulasanmu!",
        message: "Penilaianmu masuk ke catatan publik instansi supaya layanan kota makin transparan.",
      });
      await loadDetail();
    } catch (err) {
      const message = humanizeError(err);
      setActionError(message);
      showToast({ type: "error", error: err });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRevealBefore = async () => {
    if (!detail) return;
    setRevealing(true);
    try {
      const media = await getTicketMediaSignedUrl(detail.id, "before", accessToken);
      setBeforePhotoUrl(media?.signedUrl || media?.url || null);
    } catch (err) {
      showToast({ type: "error", error: err });
    } finally {
      setRevealing(false);
    }
  };

  const handleVerifyAudit = async () => {
    if (!detail) return;
    setAuditLoading(true);
    try {
      const payload = await verifyTicketAudit(detail.id);
      setAudit(payload);
      showToast({
        type: payload?.verifiedChain ? "success" : "error",
        mascot: payload?.verifiedChain ? "pipit-pose1" : undefined,
        title: payload?.verifiedChain
          ? "Rantai Segel 100% Utuh!"
          : "Terdeteksi perubahan log audit",
        message: payload?.verifiedChain
          ? `Seluruh ${payload.totalEntries} catatan riwayat asli tanpa manipulasi.`
          : `Perubahan terdeteksi pada catatan ke-${(payload?.tamperedAtIndex ?? 0) + 1}.`,
      });
    } catch (err) {
      showToast({ type: "error", error: err });
    } finally {
      setAuditLoading(false);
    }
  };

  const handleDownloadProof = async () => {
    if (!detail || downloadingProof) return;
    setDownloadingProof(true);
    try {
      let currentAudit = audit;
      if (!currentAudit) {
        currentAudit = await verifyTicketAudit(detail.id).catch(() => null);
        if (currentAudit) setAudit(currentAudit);
      }
      const timeline = detail.timeline || [];
      const latestHash = timeline[timeline.length - 1]?.currentHash || "";
      const regionName =
        inferRegionFromCoords(detail.publicLat, detail.publicLng) === "Sidoarjo"
          ? "Kab. Sidoarjo"
          : "Kota Surabaya";
      await downloadAuditProofPng({
        code: detail.code,
        title: detail.title,
        categoryLabel: detail.categoryLabel,
        statusLabel: detail.statusLabel || detail.status,
        tier: detail.tier,
        departmentLabel:
          detail.department?.name || detail.department?.shortName || "Dinas Terkait",
        regionLabel: regionName,
        reporterAlias: detail.reporterAlias,
        supportCount: detail.supportCount ?? 0,
        photoUrl: afterSrc || (!showBeforeBlur ? beforeSrc : null),
        verifiedChain: currentAudit ? currentAudit.verifiedChain : true,
        totalEntries: currentAudit?.totalEntries ?? timeline.length,
        latestHash,
        generatedAtLabel: formatWib(new Date().toISOString()),
      });
      showToast({
        type: "success",
        mascot: "pipit-pose1",
        title: "Kartu Bukti Audit PNG tersimpan!",
        message: "Siap dibagikan ke grup RT/RW atau media sosial dengan cap segel SHA-256.",
      });
    } catch (err) {
      showToast({ type: "error", error: err });
    } finally {
      setDownloadingProof(false);
    }
  };

  if (loading && !detail) {
    return (
      <div className={`min-h-dvh bg-bg text-fg flex flex-col ${user ? "pb-24" : "pb-8"} md:pb-12`}>
        <div className="hidden md:contents">
          <TopNavbar />
        </div>
        <div className="contents md:hidden">
          <Header />
        </div>
        <main className="max-w-6xl w-full mx-auto px-4 md:px-6 py-5 md:py-7 flex flex-col gap-4">
          <Skeleton className="h-8 w-44" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
              <Skeleton className="h-56 w-full rounded-2xl" />
            </div>
            <div className="lg:col-span-5 flex flex-col gap-4">
              <Skeleton className="h-72 w-full rounded-2xl" />
              <Skeleton className="h-36 w-full rounded-2xl" />
            </div>
          </div>
        </main>
        <BottomNavbar />
      </div>
    );
  }

  if (error && !detail) {
    const backMapPath = user?.role === "ADMIN_DINAS" ? "/dinas/peta" : "/peta";
    return (
      <div className={`min-h-dvh bg-bg text-fg flex flex-col ${user ? "pb-24" : "pb-8"} md:pb-12`}>
        <div className="hidden md:contents">
          <TopNavbar />
        </div>
        <div className="contents md:hidden">
          <Header />
        </div>
        <main className="max-w-lg w-full mx-auto px-4 py-16">
          <Card className="text-center flex flex-col items-center gap-3 py-10">
            <AlertTriangle className="size-10 text-semantic-error" aria-hidden="true" />
            <h1 className="font-head font-bold text-xl text-fg">
              Laporan belum bisa dimuat
            </h1>
            <p className="font-sans text-sm text-fg-muted">
              {humanizeError(error)}
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => loadDetail()}>
                Coba Lagi
              </Button>
              <Link
                to={backMapPath}
                className="inline-flex items-center justify-center rounded-xl border border-line bg-surface px-3.5 min-h-9 text-[13px] font-semibold text-fg"
              >
                Kembali ke Peta
              </Link>
            </div>
          </Card>
        </main>
        <BottomNavbar />
      </div>
    );
  }

  if (!detail || !quorum) return null;

  const backMapPath = user?.role === "ADMIN_DINAS" ? "/dinas/peta" : "/peta";
  const regionLabel =
    inferRegionFromCoords(detail.publicLat, detail.publicLng) === "Sidoarjo"
      ? "Kab. Sidoarjo"
      : "Kota Surabaya";
  const departmentDisplay =
    detail.department?.shortName || detail.department?.name || "Dinas terkait";
  const timelineEntries = detail.timeline || [];

  return (
    <div className={`min-h-dvh bg-bg text-fg flex flex-col ${user ? "pb-24" : "pb-8"} md:pb-12`}>
      <div className="hidden md:contents">
        <TopNavbar />
      </div>
      <div className="contents md:hidden">
        <Header
          onLoginClick={() => navigate("/login", { state: { from: `/tiket/${id}` } })}
        />
      </div>

      <main className="max-w-6xl w-full mx-auto px-4 md:px-6 py-4 md:py-7 flex flex-col gap-4 md:gap-5">
        {/* Top breadcrumb bar — ringkas tanpa jargon teknis */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={backMapPath}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-head font-semibold text-brand hover:bg-brand-soft transition"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Kembali ke Peta</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1 font-sans text-[11px] font-semibold text-fg">
              <MapPin className="size-3 text-brand" aria-hidden="true" />
              {regionLabel}
            </span>
            <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 font-mono text-[11px] font-semibold text-fg-muted">
              {detail.code}
            </span>
          </div>
        </div>

        {/* Baris Utama: Foto (kiri) + Ringkasan & Aksi (kanan) sejajar statis tanpa sticky */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 items-stretch">
          {/* 1. Foto Bukti */}
          <div className="lg:col-span-7 min-w-0">
            <Card density="none" className="h-full p-3.5 md:p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-head font-semibold text-sm md:text-base text-fg">
                  {afterSrc ? "Perbandingan Foto Sebelum & Sesudah" : "Foto Bukti Lapangan"}
                </h2>
                {detail.repairCapturedAt && (
                  <span className="font-mono text-[11px] text-fg-muted">
                    {detail.repairDistanceMeters ?? "?"} m dari titik · {formatWib(detail.repairCapturedAt)}
                  </span>
                )}
              </div>

              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-line bg-surface-2">
                {showBeforeBlur ? (
                  <div className="flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-600 to-slate-800 p-4 text-center">
                    <span className="font-sans text-xs font-semibold text-slate-200">
                      Foto sebelum disamarkan (sedang ditinjau)
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={revealing}
                      onClick={handleRevealBefore}
                    >
                      Tampilkan Gambar
                    </Button>
                  </div>
                ) : beforeSrc ? (
                  <img
                    src={beforeSrc}
                    alt="Foto kondisi sebelum perbaikan"
                    className="absolute inset-0 size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center p-4">
                    <span className="font-sans text-xs text-fg-muted">
                      Foto sebelum belum tersedia.
                    </span>
                  </div>
                )}

                {!showBeforeBlur && afterSrc && beforeSrc && (
                  <img
                    src={afterSrc}
                    alt="Foto kondisi sesudah perbaikan"
                    className="absolute inset-0 size-full object-cover"
                    style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}
                  />
                )}

                {!showBeforeBlur && beforeSrc && (
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-900/80 px-2.5 py-1 font-mono text-[10px] font-bold text-white">
                    SEBELUM
                  </span>
                )}
                {!showBeforeBlur && afterSrc && beforeSrc && (
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-brand/95 px-2.5 py-1 font-mono text-[10px] font-bold text-brand-fg">
                    SESUDAH
                  </span>
                )}
              </div>

              {!showBeforeBlur && afterSrc && beforeSrc && (
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[10px] font-semibold text-fg-muted shrink-0">
                    SEBELUM
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={slider}
                    onChange={(event) => setSlider(Number(event.target.value))}
                    aria-label="Geser perbandingan foto sebelum dan sesudah"
                    className="w-full accent-brand"
                  />
                  <span className="font-mono text-[10px] font-semibold text-brand shrink-0">
                    SESUDAH
                  </span>
                </div>
              )}

              {showBeforeBlur && afterSrc && (
                <div className="flex flex-col gap-1.5">
                  <span className="font-mono text-[11px] font-semibold text-brand">
                    Foto Sesudah Perbaikan (Tetap Dapat Diperiksa)
                  </span>
                  <img
                    src={afterSrc}
                    alt="Foto kondisi sesudah perbaikan"
                    className="aspect-video w-full rounded-xl object-cover border border-line"
                  />
                </div>
              )}

              {!afterSrc && (
                <p className="rounded-xl border border-line bg-surface-2/70 px-3 py-2 font-sans text-xs text-fg-muted">
                  {isPending
                    ? "Foto sesudah sudah diunggah dinas dan sedang menunggu cek warga."
                    : isDisputed
                      ? "Dinas sedang memperbaiki ulang. Foto sesudah akan tampil setelah perbaikan baru."
                      : isEscalated
                        ? "Menunggu Berita Acara dan foto live petugas."
                        : "Foto sesudah akan tampil di sini begitu petugas menyelesaikan perbaikan di lapangan."}
                </p>
              )}

              {detail.beritaAcaraUrl && (
                <a
                  href={detail.beritaAcaraUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="self-start text-xs font-semibold text-brand underline-offset-2 hover:underline"
                >
                  Lihat Berita Acara Eskalasi
                </a>
              )}
            </Card>
          </div>

          {/* 2. Ringkasan & Tombol Aksi (statis, sejajar foto di desktop, tepat di bawah foto di HP) */}
          <div className="lg:col-span-5 min-w-0">
            <Card density="none" className="h-full p-3.5 md:p-5 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge status={detail.status} />
                <Badge status={detail.tier} size="sm" />
                {detail.isLowQualityOverride && (
                  <Badge variant="warning" size="sm" icon={<AlertTriangle className="size-3" />}>
                    Kualitas Gambar Rendah
                  </Badge>
                )}
                {detail.isFastResolveAnomaly && (
                  <Badge variant="warning" size="sm" icon={<AlertTriangle className="size-3" />}>
                    Selesai &lt;10 Menit — Cek Teliti
                  </Badge>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <h1 className="font-head font-bold text-xl md:text-2xl leading-snug text-fg">
                  {detail.title}
                </h1>
                <p className="font-sans text-xs sm:text-sm leading-relaxed text-fg-muted">
                  {detail.description}
                </p>
              </div>

              {/* Info terstruktur 3 baris (rapi di HP & desktop) */}
              <div className="rounded-xl border border-line bg-surface-2/60 p-3 flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-fg-muted">
                    <Building2 className="size-3.5 text-brand shrink-0" aria-hidden="true" />
                    Instansi
                  </span>
                  <span className="font-head font-semibold text-fg text-right truncate">
                    {departmentDisplay}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-fg-muted">
                    <User className="size-3.5 text-brand shrink-0" aria-hidden="true" />
                    Pelapor
                  </span>
                  <span className="font-mono font-semibold text-fg truncate">
                    {detail.reporterAlias}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-fg-muted">
                    <ThumbsUp className="size-3.5 text-brand shrink-0" aria-hidden="true" />
                    Dukungan Warga
                  </span>
                  <span className="font-mono font-bold text-brand tabular-nums">
                    {detail.supportCount ?? 0} warga mengawal
                  </span>
                </div>
              </div>

              </div>

              {/* Aksi rapi & sejajar 2 kolom di HP maupun desktop */}
              {user ? (
                <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="primary"
                      size="md"
                      leftIcon={
                        <ThumbsUp
                          className={["size-4", supportPop ? "animate-lapor-pop" : ""].join(" ")}
                        />
                      }
                      loading={actionLoading === "support"}
                      disabled={!detail.uiFlags.canSupport}
                      onClick={handleSupport}
                      className="w-full min-h-11 text-xs sm:text-sm"
                    >
                      Dukung · {detail.supportCount ?? 0}
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      loading={downloadingProof}
                      leftIcon={<Download className="size-4" />}
                      onClick={handleDownloadProof}
                      className="w-full min-h-11 text-xs sm:text-sm"
                    >
                      Kartu PNG
                    </Button>
                  </div>
                  {!detail.uiFlags.canSupport && disabledReasons.support ? (
                    <p className="font-sans text-[11px] text-fg-muted">
                      {disabledReasons.support}
                    </p>
                  ) : (
                    <p className="font-sans text-[11px] text-fg-muted leading-snug">
                      Dukung untuk dorong prioritas: jika &gt;= 10 warga mendukung, denda keterlambatan dinas menjadi 2x lipat.
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to="/login"
                      state={{ from: `/tiket/${id}` }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand text-brand-fg min-h-11 px-3 text-xs sm:text-sm font-head font-semibold shadow-card hover:brightness-110 transition whitespace-nowrap"
                    >
                      <ThumbsUp className="size-3.5 sm:size-4 shrink-0" aria-hidden="true" />
                      <span>Masuk &amp; Dukung</span>
                    </Link>
                    <Button
                      variant="secondary"
                      size="md"
                      loading={downloadingProof}
                      leftIcon={<Download className="size-3.5 sm:size-4" />}
                      onClick={handleDownloadProof}
                      className="w-full min-h-11 text-xs sm:text-sm whitespace-nowrap"
                    >
                      Kartu PNG
                    </Button>
                  </div>
                  <p className="font-sans text-[11px] text-fg-muted text-center leading-snug">
                    Masuk sebagai warga untuk ikut mendorong prioritas (&gt;= 10 dukungan gandakan penalti dinas jika terlambat) atau menilai hasil perbaikan.
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* Bagian bawah penuh (Uji Publik, Status, Rating & Rantai Segel SHA-256) */}
        <div className="flex flex-col gap-4 md:gap-5">
            {isPending && (
              <Card density="none" className="p-4 md:p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-head font-semibold text-base text-fg">
                    Cek Hasil Perbaikan Warga (Uji Publik)
                  </h2>
                  <span className="font-mono text-xs font-bold text-brand tabular-nums">
                    {quorum.uniqueValidators}/{quorum.minValidators} warga cek · Bobot {quorum.currentWeight}/{quorum.targetWeight}
                  </span>
                </div>

                <div
                  className="h-2.5 w-full overflow-hidden rounded-full bg-surface-2"
                  role="progressbar"
                  aria-valuenow={quorum.currentWeight}
                  aria-valuemin={0}
                  aria-valuemax={quorum.targetWeight}
                >
                  <div
                    className="h-full rounded-full bg-brand transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        (quorum.currentWeight / Math.max(0.1, quorum.targetWeight)) * 100
                      )}%`,
                    }}
                  />
                </div>

                <p className="font-sans text-xs text-fg-muted leading-relaxed">
                  {quorum.targetWeight >= 3
                    ? "Butuh minimal 3 warga sekitar (jarak <= 100 m dari lokasi) untuk memastikan perbaikan benar beres sebelum tiket ditutup tuntas."
                    : "Butuh minimal 2 warga sekitar (jarak <= 100 m dari lokasi) untuk memastikan perbaikan benar beres sebelum tiket ditutup tuntas."}
                </p>

                {coolingHold && (
                  <div className="rounded-xl border border-sky-200 bg-semantic-info-soft p-3 text-xs text-semantic-info">
                    Konfirmasi warga sudah cukup — hasil perbaikan tetap tayang terbuka hingga{" "}
                    {formatWib(quorum.coolingEndsAt)} sebelum resmi ditutup tuntas.
                  </div>
                )}

                {gpsDenied && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                    Izin GPS mati. Ketuk ikon gembok di bilah alamat → Izinkan Lokasi → coba lagi.
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-fg-muted">
                    <MapPin className="mr-1 inline size-3" aria-hidden="true" />
                    {gpsLabel(coords)}
                  </span>
                  <Button
                    variant="secondary"
                    density="dinas"
                    loading={gpsLoading}
                    leftIcon={<LocateFixed className="size-4" />}
                    onClick={requestGps}
                  >
                    {coords ? "Perbarui GPS" : "Kunci Lokasi Saya"}
                  </Button>
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    variant="primary"
                    size="md"
                    loading={actionLoading === "confirm"}
                    disabled={!canConfirm}
                    disabledReason={
                      !canConfirm
                        ? reporterFreeConfirm
                          ? "Suaramu sudah tercatat pada putaran ini."
                          : disabledReasons.confirm ||
                            "Kunci GPS dalam radius 100 m dengan akurasi <= 50 m."
                        : undefined
                    }
                    leftIcon={<CheckCircle2 className="size-4" />}
                    onClick={handleConfirm}
                    className="w-full min-h-11"
                  >
                    {reporterFreeConfirm ? "Konfirmasi Tuntas (Pelapor)" : "Sudah Beres"}
                  </Button>
                  <Button
                    variant="danger-outline"
                    size="md"
                    loading={actionLoading === "dispute"}
                    disabled={!canDispute}
                    disabledReason={
                      !canDispute
                        ? disabledReasons.dispute ||
                          "Kunci GPS dalam radius 100 m dengan akurasi <= 50 m."
                        : undefined
                    }
                    leftIcon={<ShieldAlert className="size-4" />}
                    onClick={handleDispute}
                    className="w-full min-h-11"
                  >
                    {evidencePhoto ? "Kirim Klaim Palsu" : "Klaim Palsu (Ambil Foto)"}
                  </Button>
                </div>

                {evidencePhoto && (
                  <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface-2 p-2.5">
                    <img
                      src={evidencePhoto}
                      alt="Foto bukti klaim palsu"
                      className="aspect-video w-full rounded-lg object-cover"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="success" size="sm">
                        Foto bukti siap
                      </Badge>
                      <Button variant="secondary" size="sm" onClick={() => setCameraOpen(true)}>
                        Ganti Foto
                      </Button>
                    </div>
                    <Textarea
                      label="Catatan Klaim Palsu (Opsional)"
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      rows={2}
                      maxLength={500}
                    />
                  </div>
                )}
              </Card>
            )}

            {isDisputed && (
              <Card density="none" className="p-4 border-purple-200 !bg-purple-50">
                <p className="font-sans text-xs sm:text-sm text-purple-900 leading-relaxed">
                  Laporan sedang dibantah warga. Dinas wajib merespons dalam 24 jam
                  sejak {formatWib(detail.disputedAt)}.
                </p>
              </Card>
            )}

            {isEscalated && (
              <Card density="none" className="p-4 border-red-200 !bg-red-50">
                <p className="font-sans text-xs sm:text-sm text-red-900 leading-relaxed">
                  Eskalasi Pengawasan: tombol selesai dinas terkunci sampai Berita
                  Acara dan foto live petugas diunggah.
                </p>
              </Card>
            )}

            {isTerminal && (
              <Card
                density="none"
                className={[
                  "p-4",
                  status === "REJECTED_SPAM"
                    ? "border-red-200 !bg-red-50 text-red-900"
                    : status === "OUT_OF_SCOPE"
                      ? "border-amber-200 !bg-amber-50 text-amber-900"
                      : "border-green-200 !bg-green-50 text-green-900",
                ].join(" ")}
              >
                <p className="font-sans text-xs sm:text-sm leading-relaxed">
                  {detail.closedResolutionNote ||
                    (status === "AUTO_CLOSED"
                      ? "Ditutup otomatis setelah 72 jam tanpa bantahan warga."
                      : status === "OUT_OF_SCOPE"
                        ? `Dirujuk ke ${detail.outOfScopeAgency || "instansi lain"}: ${detail.outOfScopeReason || ""}`
                        : status === "REJECTED_SPAM"
                          ? `Ditolak sebagai spam: ${detail.rejectedSpamReason || ""}`
                          : "Laporan sudah selesai dan terverifikasi warga.")}
                </p>
              </Card>
            )}

            {(isClosed || (ratings?.count ?? 0) > 0) && (
              <Card density="none" className="p-4 md:p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-head font-semibold text-base text-fg">
                    Rating Kinerja Dinas
                  </h2>
                  <span className="font-mono text-xs text-fg-muted">
                    {ratings?.average ? `${ratings.average.toFixed(1)} / 5` : "Belum ada rating"} (
                    {ratings?.count || 0} ulasan)
                  </span>
                </div>

                {ratings?.items?.length ? (
                  <div className="flex flex-col gap-2">
                    {ratings.items.slice(0, 3).map((item) => (
                      <div key={item.id} className="rounded-xl bg-surface-2 px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-amber-600">
                            {starRow(item.stars)}
                          </span>
                          <span className="font-mono text-[10px] text-fg-muted">
                            {item.citizenAlias}
                          </span>
                        </div>
                        <p className="font-sans text-xs text-fg mt-0.5">{item.comment}</p>
                      </div>
                    ))}
                  </div>
                ) : null}

                {ratings?.canRate && (
                  <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface p-3">
                    <p className="font-sans text-sm font-semibold text-fg">
                      Beri Rating Kinerja Dinas (1–5 Bintang)
                    </p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`${star} bintang`}
                          aria-pressed={ratingStars === star}
                          onClick={() => setRatingStars(star)}
                          className="rounded p-1 text-2xl leading-none text-amber-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand cursor-pointer"
                        >
                          {star <= ratingStars ? "★" : "☆"}
                        </button>
                      ))}
                    </div>
                    <Textarea
                      label="Alasan Singkat"
                      value={ratingComment}
                      onChange={(event) => setRatingComment(event.target.value)}
                      minChars={5}
                      rows={2}
                      maxLength={200}
                      placeholder="Contoh: Perbaikan rapi dan selesai lebih cepat dari tenggat."
                    />
                    <Button
                      variant="primary"
                      size="md"
                      loading={actionLoading === "rating"}
                      onClick={handleRate}
                      className="w-full min-h-11"
                    >
                      Kirim Rating
                    </Button>
                  </div>
                )}
                {!ratings?.canRate && isClosed && !user && (
                  <p className="font-sans text-xs text-fg-muted">
                    Masuk sebagai warga untuk memberi rating pada laporan yang sudah tuntas.
                  </p>
                )}
              </Card>
            )}

            {actionError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
              >
                {actionError}
              </div>
            )}

            {!gpsReady && isPending && (
              <Card density="none" className="p-3 border-amber-200 !bg-amber-50">
                <p className="font-sans text-xs text-amber-900 leading-relaxed">
                  <Clock className="mr-1 inline size-3.5" aria-hidden="true" />
                  Tekan <strong>Kunci Lokasi Saya</strong> di dekat lokasi (maks. 100 m) agar tombol <strong>Sudah Beres</strong> atau <strong>Klaim Palsu</strong> aktif. Khusus pelapor, konfirmasi dibuka tanpa GPS setelah 48 jam.
                </p>
              </Card>
            )}

            {/* 3. Visual Rantai Segel Audit Publik SHA-256 (lebar penuh di bawah, rapi tanpa ruang kosong) */}
            <Card density="none" className="p-3.5 md:p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="size-9 rounded-xl bg-brand-soft text-brand flex items-center justify-center shrink-0">
                    <ShieldCheck className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-head font-bold text-sm sm:text-base text-fg leading-snug">
                      Riwayat Tersegel Anti-Rekayasa
                    </h2>
                    <p className="font-sans text-xs text-fg-muted leading-relaxed">
                      Setiap langkah dikunci berurutan dengan segel digital (SHA-256) agar jam laporan dan status tidak bisa diubah diam-diam.
                    </p>
                  </div>
                </div>
                <Badge
                  variant={
                    audit
                      ? audit.verifiedChain
                        ? "success"
                        : "error"
                      : "brand"
                  }
                  size="sm"
                >
                  {audit
                    ? audit.verifiedChain
                      ? `100% Asli · ${audit.totalEntries} Tahap`
                      : `Anomali #${(audit.tamperedAtIndex ?? 0) + 1}`
                    : `${timelineEntries.length} Tahap Tersegel`}
                </Badge>
              </div>

              {audit && (
                <div
                  className={[
                    "rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-center gap-2",
                    audit.verifiedChain
                      ? "border-green-200 bg-green-50 text-green-900"
                      : "border-red-200 bg-red-50 text-red-900",
                  ].join(" ")}
                >
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {audit.verifiedChain
                      ? `Pengecekan selesai — seluruh ${audit.totalEntries} catatan riwayat dari awal hingga status terakhir cocok 100% tanpa perubahan diam-diam.`
                      : `Peringatan — terdeteksi perubahan tidak sah pada catatan ke-${(audit.tamperedAtIndex ?? 0) + 1}.`}
                  </span>
                </div>
              )}

              <ol className="relative pl-6 flex flex-col gap-2.5 before:content-[''] before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-0.5 before:bg-brand/25">
                <li className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-6 top-1 size-6 rounded-full bg-surface-2 border-2 border-brand/50 flex items-center justify-center text-brand"
                  >
                    <Lock className="size-3" />
                  </span>
                  <div className="rounded-xl border border-dashed border-line bg-surface-2/50 px-3 py-2 flex items-center justify-between gap-2">
                    <span className="font-head text-xs font-semibold text-fg">
                      Titik Awal Segel Laporan
                    </span>
                    <span className="font-mono text-[10px] text-fg-muted">
                      Segel SHA-256
                    </span>
                  </div>
                </li>

                {timelineEntries.map((entry, idx) => {
                  const isLast = idx === timelineEntries.length - 1;
                  const isVerifiedGreen = Boolean(audit?.verifiedChain);
                  return (
                    <li
                      key={entry.id}
                      style={{ animationDelay: `${Math.min(idx, 7) * 55}ms` }}
                      className="animate-lapor-stagger relative"
                    >
                      <span
                        aria-hidden="true"
                        className={[
                          "absolute -left-6 top-2 size-6 rounded-full border-2 flex items-center justify-center",
                          isVerifiedGreen
                            ? "bg-green-600 border-green-100 text-white"
                            : isLast
                              ? "bg-brand border-brand-soft text-brand-fg"
                              : "bg-surface border-brand text-brand",
                        ].join(" ")}
                      >
                        <CheckCircle2 className="size-3.5" />
                      </span>
                      <div className="rounded-xl border border-line bg-surface px-3 py-2.5 flex flex-col gap-1">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-head font-semibold text-xs sm:text-[13px] text-fg">
                            {idx + 1}. {entry.toStatusLabel || entry.action}
                          </span>
                          <span className="font-mono text-[10px] text-fg-muted">
                            {formatWib(entry.createdAt)}
                          </span>
                        </div>
                        {entry.note && (
                          <p className="font-sans text-xs text-fg-muted leading-snug">
                            {entry.note}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] font-mono text-fg-muted">
                          <span>{entry.actorDisplayLabel || "Sistem LaporPAK!"}</span>
                          <span className="rounded bg-surface-2 px-1.5 py-0.5 text-fg">
                            Segel #{(entry.currentHash || "").slice(0, 10)}…
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-line/80">
                <Button
                  variant="secondary"
                  size="md"
                  loading={auditLoading}
                  leftIcon={<ShieldCheck className="size-4" />}
                  onClick={handleVerifyAudit}
                  className="w-full min-h-11"
                >
                  Cek Keaslian Riwayat
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  loading={downloadingProof}
                  leftIcon={<Download className="size-4" />}
                  onClick={handleDownloadProof}
                  className="w-full min-h-11"
                >
                  Simpan Kartu Bukti (PNG)
                </Button>
              </div>
            </Card>
        </div>
      </main>

      <BottomNavbar />

      <LiveCameraCapture
        open={cameraOpen}
        publicLat={coords?.lat ?? detail.publicLat}
        publicLng={coords?.lng ?? detail.publicLng}
        categoryCode={detail.category}
        actionType="DISPUTE_TICKET"
        ticketId={detail.id}
        gpsAccuracy={coords?.accuracy ?? null}
        onClose={() => setCameraOpen(false)}
        onCapture={({ photoBase64, clientNsfwScore: nsfwScore, isSimulated }) => {
          setEvidencePhoto(photoBase64);
          setClientNsfwScore(Number(nsfwScore ?? 0));
          setCameraOpen(false);
          if (isSimulated) {
            showToast({ type: "success", message: "Foto bukti simulasi juri siap dikirim." });
          }
        }}
      />
      <Modal
        open={Boolean(celebration)}
        onClose={() => setCelebration(null)}
        title={celebration?.title || "Terima kasih!"}
        description={undefined}
      >
        {celebration && (
          <div className="flex flex-col items-center text-center gap-3.5 pt-1">
            <img
              src={`/mascots/${celebration.mascot}.webp`}
              alt={celebration.mascot.startsWith("bero") ? "Bero" : "Pipit"}
              width={92}
              height={92}
              className="size-[92px] rounded-full border border-line bg-brand-soft/40 object-contain p-1.5 shadow-card"
            />
            <Badge variant="success" size="sm">
              {celebration.badge}
            </Badge>
            <p className="font-sans text-sm text-fg-muted leading-relaxed">
              {celebration.message}
            </p>
            <div className="w-full flex flex-col sm:flex-row gap-2 pt-1">
              <Button
                variant="primary"
                size="md"
                onClick={() => setCelebration(null)}
                className="flex-1 min-h-11"
              >
                Mantap, Lanjut!
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => {
                  setCelebration(null);
                  navigate("/profil");
                }}
                className="flex-1 min-h-11"
              >
                Lihat Riwayatku
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default WargaTiketPage;

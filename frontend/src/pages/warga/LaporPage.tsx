import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Construction,
  Lightbulb,
  LocateFixed,
  MapPin,
  Megaphone,
  RefreshCw,
  Send,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Trees,
  Waves,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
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
  Input,
  Textarea,
  useToast,
} from "../../components/ui/index.js";
import {
  checkTicketRadius,
  createTicket,
  fetchSampleAsBase64,
  issueCaptureNonce,
  onJuryEvent,
  supportTicket,
} from "../../services/api.js";
import { humanizeError } from "../../utils/humanize.js";
import {
  clearLaporDraft,
  createIdempotencyKey,
  loadLaporDraft,
  saveLaporDraft,
  validateLaporDraftForSubmit,
} from "../../utils/laporDraft.ts";
import { enqueueOfflineReport } from "../../utils/offlineQueue.ts";
import {
  inferRegionFromCoords,
  previewRoutingForReport,
} from "../../utils/ticketMappers.ts";
import { CATEGORIES, SLA_TIERS } from "../../constants/designTokens.js";
import { CivicLeafletMap } from "../../components/map/CivicLeafletMap.tsx";
import LiveCameraCapture from "../../components/camera/LiveCameraCapture.jsx";
import { LaporPerluMasuk } from "./LaporPerluMasuk.tsx";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  JALAN_AMBLES: AlertTriangle,
  KABEL_MENJUNTAI: Zap,
  POHON_TUMBANG: Trees,
  PJU_MATI: Lightbulb,
  SAMPAH_LIAR: Trash2,
  SALURAN_TERSUMBAT: Waves,
  REKLAME_LIAR: Megaphone,
  JALAN_BERLUBANG: Construction,
};

const STEPS = [
  "1. Kunci Lokasi & Kategori",
  "2. Foto Langsung",
  "3. Kirim Laporan",
] as const;

/** Data ringkas untuk laporan tetangga yang berada di sekitar titik GPS. */
interface RadiusNearbyTicket {
  id: string;
  code?: string;
  title: string;
  status: string;
  distanceMeters: number;
  supportCount: number;
}

/** Hasil pengecekan batas wilayah dan kuota laporan di sekitar lokasi. */
interface RadiusCheckResult {
  insideServiceArea: boolean;
  sameCategoryCount50m: number;
  sameCategoryLimit: number;
  globalCount30m: number;
  globalLimit: number;
  isQuotaFull: boolean;
  canOpenCamera: boolean;
  guidanceText: string;
  nearbyTickets: RadiusNearbyTicket[];
}

/**
 * Halaman Buat Laporan (/lapor).
 *
 * Menampilkan 2 tampilan sesuai status login:
 * 1. Belum login -> LaporPerluMasuk (perintah agar user login terlebih dahulu).
 * 2. Sudah login -> FormLaporWarga (form pelaporan GPS, kamera langsung, dan kirim).
 */
export function WargaLaporPage() {
  const { user, loading: sedangCekLogin, isJuryMode } = useAuth();

  if (sedangCekLogin) {
    return (
      <div className="min-h-screen bg-bg text-fg flex flex-col pb-24 md:pb-10">
        <div className="hidden md:contents">
          <TopNavbar />
        </div>
        <div className="contents md:hidden">
          <Header />
        </div>
        <main className="max-w-3xl w-full mx-auto px-4 py-16 flex items-center justify-center">
          <div className="h-8 w-8 rounded-full border-2 border-line border-t-brand animate-spin" />
        </main>
        <BottomNavbar activeTab="lapor" />
      </div>
    );
  }

  // Kondisi 1: Pengunjung belum login -> minta login dulu sebelum melapor
  if (!user && !isJuryMode) {
    return <LaporPerluMasuk />;
  }

  // Kondisi 2: Pengguna sudah login -> tampilkan form pelaporan lengkap
  return <FormLaporWarga />;
}

/**
 * Form pelaporan kerusakan untuk warga yang sudah masuk.
 */
function FormLaporWarga() {
  const navigate = useNavigate();
  const { user, accessToken, isJuryMode } = useAuth();
  const { showToast } = useToast();

  const [draft, setDraft] = useState(loadLaporDraft);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsDenied, setGpsDenied] = useState(false);
  const [radiusLoading, setRadiusLoading] = useState(false);
  const [radiusResult, setRadiusResult] = useState<RadiusCheckResult | null>(null);
  const [supportingId, setSupportingId] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);
  const prewarmedCreateNonceRef = useRef<{
    nonce: string;
    expiresAt: number;
  } | null>(null);
  const cameraOpenRef = useRef(false);
  cameraOpenRef.current = cameraOpen;

  const prewarmCreateNonce = useCallback(() => {
    if (!user && !isJuryMode) return;
    if (
      prewarmedCreateNonceRef.current &&
      Date.now() < prewarmedCreateNonceRef.current.expiresAt
    ) {
      return;
    }
    issueCaptureNonce({ actionType: "CREATE_TICKET" }, accessToken)
      .then((res) => {
        const nonce = res?.captureNonce || res?.nonce;
        if (nonce) {
          prewarmedCreateNonceRef.current = {
            nonce,
            expiresAt: Date.now() + 240_000,
          };
        }
      })
      .catch(() => {});
  }, [user, isJuryMode, accessToken]);

  useEffect(() => {
    saveLaporDraft(draft);
  }, [draft]);

  const checkRadius = useCallback(async () => {
    setRadiusLoading(true);
    try {
      const result = await checkTicketRadius({
        lat: draft.lat,
        lng: draft.lng,
        category: draft.category,
      });
      setRadiusResult(result);
    } catch (err) {
      setRadiusResult(null);
      showToast({ type: "error", error: err });
    } finally {
      setRadiusLoading(false);
    }
  }, [draft.lat, draft.lng, draft.category, showToast]);

  useEffect(() => {
    checkRadius();
  }, [checkRadius]);

  useEffect(() => {
    const offGps = onJuryEvent(
      "gps",
      (coords: { lat?: number; lng?: number; accuracyMeters?: number }) => {
        const lat = Number(coords?.lat);
        const lng = Number(coords?.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        setGpsDenied(false);
        setDraft((prev) => ({
          ...prev,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          gpsAccuracyMeters: Number(coords?.accuracyMeters ?? 10),
        }));
        showToast({ type: "info", message: "Koordinat GPS simulasi juri diterapkan." });
      }
    );

    const offCapture = onJuryEvent(
      "capture",
      async (detail: { samplePath?: string; lat?: number; lng?: number }) => {
        if (cameraOpenRef.current || !detail?.samplePath) return;
        try {
          const photoBase64 = await fetchSampleAsBase64(detail.samplePath);
          setDraft((prev) => ({
            ...prev,
            photoBase64,
            isLowQualityOverride: false,
            clientNsfwScore: 0,
            ...(Number.isFinite(Number(detail.lat)) && Number.isFinite(Number(detail.lng))
              ? {
                  lat: Number(Number(detail.lat).toFixed(6)),
                  lng: Number(Number(detail.lng).toFixed(6)),
                  gpsAccuracyMeters: 10,
                }
              : {}),
          }));
          prewarmCreateNonce();
          setCameraOpen(false);
          showToast({ type: "success", message: "Foto sampel simulasi juri siap dikirim." });
        } catch (err) {
          showToast({ type: "error", error: err });
        }
      }
    );

    return () => {
      offGps();
      offCapture();
    };
  }, [showToast]);

  const requestGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsDenied(true);
      showToast({
        type: "warning",
        title: "GPS tidak tersedia",
        message: "Perangkat ini belum mendukung pembacaan lokasi.",
      });
      return;
    }
    setGpsLoading(true);
    setGpsDenied(false);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDraft((prev) => ({
          ...prev,
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
          gpsAccuracyMeters: Math.round(position.coords.accuracy),
        }));
        setGpsLoading(false);
        showToast({
          type: "success",
          title: "Lokasi terkunci",
          message: `Akurasi ${Math.round(position.coords.accuracy)} m. Pin peta mengikuti posisimu.`,
        });
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsDenied(true);
        } else {
          showToast({
            type: "warning",
            message:
              "Posisi GPS belum terkunci. Menepi ke area terbuka lalu tekan Perbarui Lokasi.",
          });
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [showToast]);

  const gpsInaccurate =
    draft.gpsAccuracyMeters !== null && draft.gpsAccuracyMeters > 50;
  const selectedCategory = CATEGORIES.find(
    (category: { code: string }) => category.code === draft.category
  );
  const selectedTier = selectedCategory
    ? SLA_TIERS[selectedCategory.tier as keyof typeof SLA_TIERS]
    : null;
  const activeStep = draft.photoBase64
    ? 2
    : draft.gpsAccuracyMeters !== null
      ? 1
      : 0;
  const region = inferRegionFromCoords(draft.lat, draft.lng);
  const routingPreview = previewRoutingForReport(draft.category, draft.lat, draft.lng);
  const canAttemptCamera = Boolean(user) || isJuryMode;

  let cameraBlockedReason = "";
  if (draft.gpsAccuracyMeters === null) {
    cameraBlockedReason = "Kunci lokasi GPS terlebih dahulu sebelum membuka kamera.";
  } else if (gpsInaccurate) {
    cameraBlockedReason = "Akurasi GPS harus 50 meter atau lebih baik.";
  } else if (radiusLoading) {
    cameraBlockedReason = "Sedang memeriksa kuota laporan di sekitar titik ini.";
  } else if (!radiusResult) {
    cameraBlockedReason = "Pemeriksaan radius belum selesai. Coba muat ulang.";
  } else if (!radiusResult.insideServiceArea) {
    cameraBlockedReason =
      "Lokasi berada di luar wilayah layanan Surabaya & Sidoarjo.";
  } else if (radiusResult.isQuotaFull) {
    cameraBlockedReason =
      "Kuota laporan aktif di titik ini penuh. Dukung Prioritas laporan sekitar.";
  } else if (!radiusResult.canOpenCamera) {
    cameraBlockedReason = "Kamera belum dapat dibuka pada titik ini.";
  }

  const handleOpenCamera = () => {
    if (!user && !isJuryMode) {
      showToast({
        type: "info",
        title: "Masuk dulu, draf tetap aman",
        message: "Kami simpan isianmu di perangkat dan lanjutkan setelah masuk.",
      });
      navigate("/login", { state: { from: "/lapor" } });
      return;
    }
    if (cameraBlockedReason) {
      showToast({
        type: "warning",
        title: "Kamera belum bisa dibuka",
        message: cameraBlockedReason,
      });
      return;
    }
    setCameraOpen(true);
  };

  const handleSupport = async (nearby: RadiusNearbyTicket) => {
    if (!user && !isJuryMode) {
      showToast({
        type: "info",
        title: "Masuk dulu untuk mendukung",
        message: "Draf laporanmu tetap tersimpan di perangkat.",
      });
      navigate("/login", { state: { from: "/lapor" } });
      return;
    }
    setSupportingId(nearby.id);
    try {
      await supportTicket(nearby.id, accessToken);
      showToast({
        type: "success",
        title: "Dukungan tercatat",
        message: "Dukungan membantu mempercepat batas SLA dinas.",
      });
      await checkRadius();
    } catch (err) {
      showToast({ type: "error", error: err });
    } finally {
      setSupportingId(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError("");

    const validationError = validateLaporDraftForSubmit(draft);
    if (validationError) {
      setSubmitError(validationError);
      return;
    }
    if (!user && !isJuryMode) {
      showToast({
        type: "info",
        title: "Masuk dulu untuk mengirim",
        message: "Seluruh isian dan foto tetap tersimpan di perangkatmu.",
      });
      navigate("/login", { state: { from: "/lapor" } });
      return;
    }

    setSubmitting(true);
    try {
      let captureNonce: string | undefined;
      if (
        prewarmedCreateNonceRef.current &&
        Date.now() < prewarmedCreateNonceRef.current.expiresAt
      ) {
        captureNonce = prewarmedCreateNonceRef.current.nonce;
        prewarmedCreateNonceRef.current = null;
      } else {
        const nonce = await issueCaptureNonce(
          { actionType: "CREATE_TICKET" },
          accessToken
        );
        captureNonce = nonce?.captureNonce || nonce?.nonce;
      }
      if (!captureNonce) {
        throw new Error("Kupon foto tidak diterima. Silakan ambil foto ulang.");
      }

      const created = await createTicket(
        {
          title: draft.title.trim(),
          description: draft.description.trim(),
          category: draft.category,
          lat: draft.lat,
          lng: draft.lng,
          gpsAccuracyMeters: draft.gpsAccuracyMeters,
          captureNonce,
          photoBase64: draft.photoBase64,
          isLowQualityOverride: draft.isLowQualityOverride,
          clientNsfwScore: draft.clientNsfwScore ?? 0,
        },
        {
          token: accessToken,
          idempotencyKey: draft.idempotencyKey,
        }
      );

      clearLaporDraft();
      setCreatedTicketId(created?.id || "tercatat");
      setDraft({
        ...loadLaporDraft(),
        idempotencyKey: createIdempotencyKey(),
      });
      showToast({
        type: "success",
        title: "Laporan terkirim",
        message: "Timer penanganan dinas mulai berjalan.",
      });
    } catch (err) {
      const errObj = err as { status?: number; retryable?: boolean };
      const isOfflineOrNetwork =
        (typeof navigator !== "undefined" && !navigator.onLine) ||
        errObj?.status === 0 ||
        Boolean(errObj?.retryable);
      if (isOfflineOrNetwork && draft.photoBase64) {
        try {
          await enqueueOfflineReport({
            idempotencyKey: draft.idempotencyKey,
            createdAt: new Date().toISOString(),
            payload: {
              title: draft.title.trim(),
              description: draft.description.trim(),
              category: draft.category,
              lat: draft.lat,
              lng: draft.lng,
              gpsAccuracyMeters: draft.gpsAccuracyMeters,
              photoBase64: draft.photoBase64,
              isLowQualityOverride: draft.isLowQualityOverride,
              clientNsfwScore: draft.clientNsfwScore ?? 0,
            },
          });
          showToast({
            type: "warning",
            title: "Disimpan di Antrean Offline",
            message:
              "Koneksi terputus. Foto dan laporanmu aman — sinkronkan lewat laci Profil saat sinyal kembali.",
          });
        } catch {
          // Fallback to localStorage draft already saved
        }
      }
      const message = humanizeError(err);
      setSubmitError(message);
      showToast({ type: "error", error: err });
    } finally {
      setSubmitting(false);
    }
  };

  if (createdTicketId) {
    return (
      <div className="min-h-screen bg-bg text-fg flex flex-col pb-24 md:pb-10">
        <div className="hidden md:contents">
          <TopNavbar />
        </div>
        <div className="contents md:hidden">
          <Header />
        </div>
        <main className="max-w-lg w-full mx-auto px-4 py-10">
          <Card density="none" className="p-6 text-center flex flex-col items-center gap-4">
            <CheckCircle2 className="size-12 text-brand" aria-hidden="true" />
            <h1 className="font-head font-bold text-2xl text-fg">
              Laporan Berhasil Terkirim
            </h1>
            <p className="font-sans text-sm text-fg-muted">
              Identitasmu tetap disamarkan. Dinas terkait sudah menerima
              penugasan dan timer SLA mulai berjalan.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 w-full pt-2">
              {createdTicketId !== "tercatat" && (
                <Link
                  to={`/tiket/${createdTicketId}`}
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-brand text-brand-fg min-h-12 px-5 font-head font-semibold hover:brightness-110"
                >
                  Lihat Status Tiket
                </Link>
              )}
              <Button
                variant="secondary"
                size="lg"
                className="flex-1"
                onClick={() => setCreatedTicketId(null)}
              >
                Buat Laporan Lain
              </Button>
            </div>
          </Card>
        </main>
        <BottomNavbar activeTab="lapor" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col pb-24 md:pb-10">
      <div className="hidden md:contents">
        <TopNavbar />
      </div>
      <div className="contents md:hidden">
        <Header />
      </div>

      <div className="bg-surface-2 border-b border-line px-4 py-2.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-1.5 overflow-x-auto">
          {STEPS.map((step, index) => {
            const active = activeStep === index;
            return (
              <span
                key={step}
                className={[
                  "rounded-full px-2.5 py-1 font-head text-[11px] whitespace-nowrap",
                  active
                    ? "bg-brand text-brand-fg font-semibold"
                    : "bg-surface/75 text-fg-muted font-medium",
                ].join(" ")}
              >
                {step}
              </span>
            );
          })}
        </div>
      </div>

      <main className="max-w-3xl w-full mx-auto px-4 md:px-6 py-5 md:py-7">
        <h1 className="sr-only">Buat Laporan Kerusakan</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
          <Card density="none" className="p-3.5 md:p-4 flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-head font-semibold text-[15px] leading-5 text-fg">
                1. Kunci Lokasi Kejadian (Wajib)
              </h2>
              <p className="font-sans text-xs text-fg-muted">
                {draft.gpsAccuracyMeters === null
                  ? "Tekan tombol Kunci Lokasi GPS di bawah terlebih dahulu agar tombol kamera aktif."
                  : "Lokasi sudah terkunci. Pin otomatis menentukan dinas Surabaya atau Sidoarjo."}
              </p>
            </div>

            <div className="relative isolate z-0 h-[200px] md:h-[250px] w-full rounded-xl border border-line overflow-hidden">
              <CivicLeafletMap
                defaultCenter={[draft.lat, draft.lng]}
                defaultZoom={16}
                userCoords={{ lat: draft.lat, lng: draft.lng }}
                userRadiusMeters={50}
                focusTarget={{
                  lat: draft.lat,
                  lng: draft.lng,
                  zoom: 16,
                  seq: Math.round((draft.lat + draft.lng) * 100000),
                }}
                ariaLabel="Peta titik lokasi laporan dengan radius 50 meter"
              />

              <div className="absolute top-2.5 left-2.5 z-[400]">
                <Badge
                  variant={gpsInaccurate ? "error" : draft.gpsAccuracyMeters === null ? "warning" : "success"}
                  size="sm"
                  icon={null}
                >
                  <span className="font-mono font-bold text-[10px]">
                    {draft.gpsAccuracyMeters === null
                      ? "GPS belum dikunci"
                      : `Akurasi ${draft.gpsAccuracyMeters} m (${gpsInaccurate ? "Perbaiki" : "Aman"})`}
                  </span>
                </Badge>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 text-fg min-w-0">
                <MapPin className="size-4 text-brand shrink-0" aria-hidden="true" />
                <span className="font-sans font-semibold text-[13px] leading-[18px] truncate">
                  {region} · {draft.lat.toFixed(5)}, {draft.lng.toFixed(5)}
                </span>
              </div>
              <Button
                variant={draft.gpsAccuracyMeters === null ? "primary" : "secondary"}
                density="dinas"
                loading={gpsLoading}
                leftIcon={<LocateFixed className="size-4" />}
                onClick={requestGps}
                className={draft.gpsAccuracyMeters === null ? "w-full sm:w-auto min-h-11" : ""}
              >
                {draft.gpsAccuracyMeters === null
                  ? "Kunci Lokasi GPS Sekarang"
                  : "Perbarui Lokasi GPS"}
              </Button>
            </div>

            {gpsDenied && (
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 space-y-2"
              >
                <p className="font-semibold">Izin lokasi (GPS) mati di browsermu</p>
                <p className="text-xs leading-relaxed">
                  Ketuk ikon gembok di bilah alamat → pilih{" "}
                  <strong>Izinkan Lokasi</strong> → lalu tekan tombol Coba Lagi.
                </p>
                <Button variant="secondary" density="dinas" onClick={requestGps}>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Coba Lagi
                </Button>
              </div>
            )}

            {gpsInaccurate && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2"
              >
                <AlertTriangle className="size-5 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Akurasi GPS masih {draft.gpsAccuracyMeters} m (wajib &lt;= 50
                  m). Menepi ke area terbuka lalu tekan Perbarui Lokasi.
                </p>
              </div>
            )}

            <div className="rounded-xl bg-surface-2 border border-line p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans font-semibold text-xs text-fg">
                  Laporan serupa di sekitar lokasi ini
                </span>
                <span className="rounded-full bg-surface px-2 py-0.5 font-mono font-bold text-[10px] text-brand">
                  {radiusLoading
                    ? "Memeriksa..."
                    : radiusResult
                      ? radiusResult.isQuotaFull
                        ? "Kuota titik penuh"
                        : `${radiusResult.nearbyTickets?.length || 0} laporan dekat`
                      : "Belum tersedia"}
                </span>
              </div>

              {radiusResult?.isQuotaFull && (
                <p className="font-sans text-[11px] leading-4 text-amber-800">
                  Sudah ada beberapa laporan aktif di titik ini. Dukung laporan di bawah agar prioritasnya naik.
                </p>
              )}

              {radiusResult?.nearbyTickets?.length ? (
                <div className="flex flex-col gap-1.5">
                  {radiusResult.nearbyTickets.slice(0, 3).map((nearby) => (
                    <div
                      key={nearby.id}
                      className="rounded-[10px] bg-surface border border-line p-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-head font-semibold text-xs text-fg truncate">
                          {nearby.title}
                        </span>
                        <span className="font-sans text-[11px] text-fg-muted">
                          {Math.round(nearby.distanceMeters)} m ·{" "}
                          {nearby.supportCount} dukungan
                        </span>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={supportingId === nearby.id}
                        onClick={() => handleSupport(nearby)}
                      >
                        <ThumbsUp className="size-3.5" aria-hidden="true" />
                        Dukung
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-sans text-[11px] text-fg-muted">
                  Belum ada laporan aktif dalam radius titik ini.
                </p>
              )}
            </div>
          </Card>

          <section aria-label="Pilih kategori masalah" className="flex flex-col gap-2.5">
            <h2 className="font-head font-semibold text-[15px] leading-5 text-fg">
              Pilih Jenis Kerusakan (Wajib)
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {CATEGORIES.map((category: { code: string; label: string; tier?: string }) => {
                const active = draft.category === category.code;
                const Icon = CATEGORY_ICONS[category.code] || AlertTriangle;
                return (
                  <button
                    key={category.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, category: category.code }))
                    }
                    className={[
                      "min-h-12 px-2.5 py-2 rounded-xl text-left flex flex-col justify-center gap-1 cursor-pointer",
                      "transition duration-150 ease-out motion-reduce:transition-none",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
                      active
                        ? "bg-brand-soft border-2 border-brand text-brand"
                        : "bg-surface border border-line text-fg hover:bg-surface-2",
                    ].join(" ")}
                  >
                    <span className="flex items-center gap-1.5">
                      <Icon
                        className={[
                          "size-4 shrink-0",
                          active ? "text-brand" : "text-fg-muted",
                        ].join(" ")}
                        aria-hidden="true"
                      />
                      <span className="font-sans font-semibold text-[13px] leading-[17px]">
                        {category.label}
                      </span>
                    </span>
                    {category.tier && (
                      <span className="self-start">
                        <Badge status={category.tier} size="sm" icon={null} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <Card density="none" className="p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-head font-semibold text-[15px] leading-5 text-fg">
                2. Foto Langsung di Lokasi (Wajib)
              </h2>
              {selectedTier && (
                <Badge variant="neutral" size="sm" icon={null}>
                  {selectedTier.label}
                </Badge>
              )}
            </div>

            <div className="rounded-xl bg-surface-2 px-3 py-2.5 flex items-start gap-2">
              <ShieldCheck className="size-4 text-brand mt-0.5 shrink-0" aria-hidden="true" />
              <p className="font-sans text-xs leading-[17px] text-fg">
                Wajib foto langsung di lokasi agar terbukti kejadian nyata hari
                ini (bukan foto lama/internet). Menepi dulu di tempat aman.
              </p>
            </div>

            {draft.photoBase64 ? (
              <div className="flex flex-col gap-2.5">
                <img
                  src={draft.photoBase64}
                  alt="Foto kerusakan yang diambil"
                  className="aspect-video w-full rounded-xl object-cover border border-line"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="success" size="sm" icon={<CheckCircle2 className="size-3" />}>
                    Foto live siap dikirim
                  </Badge>
                  {draft.isLowQualityOverride && (
                    <Badge variant="warning" size="sm">
                      Kualitas foto rendah — tetap dikirim
                    </Badge>
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  leftIcon={<Camera className="size-4" />}
                  onClick={handleOpenCamera}
                  className="self-start"
                >
                  Jepret Ulang Foto
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {draft.gpsAccuracyMeters === null && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="font-sans text-xs text-amber-900 leading-snug">
                      Lokasi GPS belum dikunci. Kunci lokasi dulu supaya tombol kamera bisa dipakai.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={gpsLoading}
                      leftIcon={<LocateFixed className="size-3.5" />}
                      onClick={requestGps}
                      className="shrink-0"
                    >
                      Kunci Lokasi Sekarang
                    </Button>
                  </div>
                )}
                <Button
                  variant="primary"
                  size="lg"
                  leftIcon={<Camera className="size-5" />}
                  onClick={handleOpenCamera}
                  disabled={Boolean(cameraBlockedReason) && canAttemptCamera}
                  disabledReason={
                    canAttemptCamera ? cameraBlockedReason || undefined : undefined
                  }
                  className="w-full"
                >
                  Buka Kamera Langsung
                </Button>
              </div>
            )}

            <Input
              label="Judul Singkat Kerusakan"
              value={draft.title}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, title: event.target.value }))
              }
              maxLength={120}
              placeholder="Contoh: Jalan berlubang dalam di depan pasar"
              helperText="Minimal 5 karakter agar petugas mudah menemukan laporan."
            />

            <Textarea
              label="Catatan Kerusakan"
              value={draft.description}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, description: event.target.value }))
              }
              minChars={10}
              rows={3}
              maxLength={1000}
              placeholder="Ceritakan patokan lokasi atau tingkat bahayanya..."
            />
          </Card>

          <div className="rounded-xl border border-brand/30 bg-brand-soft/45 px-3.5 py-3 flex flex-col gap-0.5">
            <span className="font-head text-xs font-semibold text-brand">
              3. Tujuan Otomatis Sesuai Lokasi GPS
            </span>
            <p className="font-sans text-xs text-fg leading-relaxed">
              Laporan akan langsung dikirim ke{" "}
              <strong>{routingPreview.agencyName}</strong> dengan batas waktu penanganan{" "}
              <strong>{routingPreview.deadlineLabel}</strong>.
            </p>
          </div>

          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              {submitError}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={submitting}
            leftIcon={<Send className="size-4" />}
            className="w-full"
          >
            {submitError ? "Kirim Ulang Laporan" : "Kirim Laporan"}
          </Button>
        </form>
      </main>

      <BottomNavbar activeTab="lapor" />

      <LiveCameraCapture
        open={cameraOpen}
        publicLat={draft.lat}
        publicLng={draft.lng}
        categoryCode={draft.category}
        actionType="CREATE_TICKET"
        gpsAccuracy={draft.gpsAccuracyMeters}
        onClose={() => setCameraOpen(false)}
        onCapture={({
          photoBase64,
          isLowQualityOverride,
          clientNsfwScore,
          isSimulated,
          lat: simLat,
          lng: simLng,
        }) => {
          setDraft((prev) => ({
            ...prev,
            photoBase64,
            isLowQualityOverride: Boolean(isLowQualityOverride),
            clientNsfwScore: Number(clientNsfwScore ?? 0),
            ...(isSimulated && Number.isFinite(Number(simLat)) && Number.isFinite(Number(simLng))
              ? {
                  lat: Number(Number(simLat).toFixed(6)),
                  lng: Number(Number(simLng).toFixed(6)),
                  gpsAccuracyMeters: 10,
                }
              : {}),
          }));
          prewarmCreateNonce();
          setCameraOpen(false);
          if (isSimulated) {
            showToast({ type: "success", message: "Foto sampel simulasi juri siap dikirim." });
          }
        }}
      />
    </div>
  );
}

export default WargaLaporPage;

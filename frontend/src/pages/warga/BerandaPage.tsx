import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  ThumbsUp,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { CitizenOnly } from "../../components/auth/index.ts";
import {
  BottomNavbar,
  Header,
  TopNavbar,
} from "../../components/layout/index.ts";
import {
  Badge,
  Button,
  Card,
  HomeShellSkeleton,
  MapSkeleton,
  TicketCardSkeleton,
  useToast,
} from "../../components/ui/index.js";
import type { MapFocusTarget } from "../../components/map/CivicLeafletMap.tsx";
const CivicLeafletMap = lazy(() =>
  import("../../components/map/CivicLeafletMap.tsx").then((m) => ({
    default: m.CivicLeafletMap,
  }))
);
import { useLiveSync } from "../../hooks/useLiveSync.ts";
import {
  getRecentActivity,
  getTicketMediaSignedUrl,
  listTickets,
  onJuryEvent,
} from "../../services/api.js";
import {
  distanceMeters,
  inferRegionFromCoords,
  mapPublicTicketsToWargaPins,
  type ApiPublicTicket,
  type WargaMapPinView,
} from "../../utils/ticketMappers.ts";
import { formatRelativeWib } from "../../utils/notifications.ts";
import { CATEGORIES, TICKET_STATUSES } from "../../constants/designTokens.js";
import { BerandaTamu } from "./BerandaTamu.tsx";

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  JALAN_AMBLES: "Jalan Ambles",
  KABEL_MENJUNTAI: "Kabel & Tiang",
  POHON_TUMBANG: "Pohon Tumbang",
  PJU_MATI: "Lampu PJU",
  SAMPAH_LIAR: "Sampah Liar",
  SALURAN_TERSUMBAT: "Drainase",
  REKLAME_LIAR: "Reklame Liar",
  JALAN_BERLUBANG: "Jalan Berlubang",
};

interface MascotDialoguePair {
  pipit: string;
  bero: string;
}

const STATIC_DIALOGUES: MascotDialoguePair[] = [
  {
    pipit: "Eh Bero, perbaikannya beneran udah beres?",
    bero: "Cek fotonya langsung di Uji Publik dong!",
  },
  {
    pipit: "Namaku aman kan kalau ikut melapor?",
    bero: "Aman 100%, publik cuma lihat samaranmu!",
  },
  {
    pipit: "Kalau jalan ambles tenggatnya berapa lama?",
    bero: "Darurat 24 jam! Tim langsung meluncur!",
  },
  {
    pipit: "Foto kerusakan, klik kirim, 30 detik beres.",
    bero: "Deal! Aku siapin helm proyek dulu ya.",
  },
];

const SLA_CHIP_CLASS: Record<WargaMapPinView["slaTone"], string> = {
  overdue: "bg-red-50 text-red-700",
  disputed: "bg-purple-50 text-purple-800", // taste-skill-ignore: semantic DISPUTED ticket status color
  warning: "bg-orange-50 text-orange-700",
  normal: "bg-blue-50 text-blue-800",
  muted: "bg-surface-2 text-fg-muted",
};

interface PublicActivityItem {
  id: string;
  ticketId: string;
  ticketCode: string;
  ticketTitle: string;
  status: string;
  departmentLabel: string;
  regionLabel: string;
  actorDisplayLabel: string;
  summary: string;
  createdAt: string;
}

/** Koordinat posisi GPS pengguna (lintang dan bujur). */
interface KoordinatPengguna {
  lat: number;
  lng: number;
}

/**
 * Halaman Beranda Utama (/).
 *
 * Menampilkan 2 tampilan berbeda sesuai status login:
 * 1. Belum login -> BerandaTamu (informatif memperkenalkan LaporPAK!, tanpa peta & laporan sekitar).
 * 2. Sudah login -> BerandaWargaMasuk (halaman lengkap dengan preview peta & daftar laporan sekitar).
 */
export function WargaBerandaPage() {
  const { user, loading: sedangCekLogin } = useAuth();

  if (sedangCekLogin) {
    return (
      <div className="min-h-dvh bg-bg text-fg flex flex-col">
        <div className="hidden md:block">
          <TopNavbar transparentAtTop />
        </div>
        <div className="md:hidden">
          <Header transparentAtTop />
        </div>
        <HomeShellSkeleton />
      </div>
    );
  }

  // Kondisi 1: Pengunjung belum login -> tampilkan beranda pengenalan web
  if (!user) {
    return (
      <div className="min-h-dvh bg-bg text-fg flex flex-col">
        <div className="hidden md:block">
          <TopNavbar transparentAtTop />
        </div>
        <div className="md:hidden">
          <Header transparentAtTop />
        </div>
        <BerandaTamu />
      </div>
    );
  }

  // Kondisi 2: Pengguna sudah login -> tampilkan halaman beranda lengkap seperti sekarang
  return <BerandaWargaMasuk />;
}

/**
 * Tampilan Beranda saat pengguna SUDAH login:
 * berisi ringkasan jumlah laporan, preview peta interaktif, dan daftar Laporan Sekitar.
 */
function BerandaWargaMasuk() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, accessToken } = useAuth();
  const { showToast } = useToast();
  const listSectionRef = useRef<HTMLElement | null>(null);

  const initialUjiPublik =
    new URLSearchParams(location.search).get("filter") === "uji-publik";

  const [rawTickets, setRawTickets] = useState<ApiPublicTicket[]>([]);
  const [recentFeed, setRecentFeed] = useState<PublicActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [activeCategory, setActiveCategory] = useState<string>("Semua");
  const [onlyPendingValidation, setOnlyPendingValidation] = useState<boolean>(initialUjiPublik);
  const [revealedPhotos, setRevealedPhotos] = useState<Record<string, string>>({});
  const [revealingId, setRevealingId] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<KoordinatPengguna | null>(null);
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [dialogIndex, setDialogIndex] = useState(0);
  const [activeSpeaker, setActiveSpeaker] = useState<"pipit" | "bero">("pipit");
  const replyTimerRef = useRef<number | null>(null);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  const loadTickets = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const [data, activityData] = await Promise.all([
          listTickets(),
          getRecentActivity(4).catch(() => null),
        ]);
        setRawTickets(Array.isArray(data) ? data : []);
        if (Array.isArray(activityData?.items)) {
          setRecentFeed(activityData.items);
        }
      } catch (err) {
        if (!silent) setError(err);
        if (silent) showToast({ type: "error", error: err });
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  const { nowMs, markSynced } = useLiveSync({
    onRefresh: () => loadTickets({ silent: true }),
    intervalMs: 25_000,
    realtimeTable: "Ticket",
  });

  useEffect(() => {
    loadTickets().then(markSynced).catch(() => {});
  }, [loadTickets]);

  useEffect(
    () => onJuryEvent("reset", () => loadTickets({ silent: true }).then(markSynced)),
    [loadTickets]
  );

  useEffect(
    () =>
      onJuryEvent("gps", (coords: { lat?: number; lng?: number }) => {
        const lat = Number(coords?.lat);
        const lng = Number(coords?.lng);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          setUserCoords({ lat, lng });
          setFocusTarget({ lat, lng, zoom: 14, seq: Date.now() });
          showToast({ type: "info", message: "Lokasi simulasi juri diterapkan." });
        }
      }),
    [showToast]
  );

  const tickets = useMemo(
    () => mapPublicTicketsToWargaPins(rawTickets, nowMs),
    [rawTickets, nowMs]
  );

  const categoryOptions = useMemo(
    () => [
      { code: "Semua", label: "Semua" },
      ...CATEGORIES.map((category: { code: string; label: string }) => ({
        code: category.code,
        label: SHORT_CATEGORY_LABELS[category.code] || category.label,
      })),
    ],
    []
  );

  const visiblePins = useMemo(() => {
    let filtered =
      activeCategory === "Semua"
        ? tickets
        : tickets.filter((ticket) => ticket.category === activeCategory);
    if (onlyPendingValidation) {
      filtered = filtered.filter((ticket) => ticket.status === "PENDING_VALIDATION");
    }
    if (!userCoords) return filtered;
    return [...filtered].sort((a, b) => {
      if (a.publicLat == null || a.publicLng == null) return 1;
      if (b.publicLat == null || b.publicLng == null) return -1;
      return (
        distanceMeters(userCoords, { lat: a.publicLat, lng: a.publicLng }) -
        distanceMeters(userCoords, { lat: b.publicLat, lng: b.publicLng })
      );
    });
  }, [tickets, activeCategory, onlyPendingValidation, userCoords]);

  const jumpToUjiPublik = useCallback(() => {
    setActiveCategory("Semua");
    setOnlyPendingValidation(true);
    listSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const counters = useMemo(() => {
    let active = 0;
    let pending = 0;
    let resolved = 0;
    for (const ticket of tickets) {
      const status = TICKET_STATUSES[ticket.status];
      if (!status?.terminal) active += 1;
      if (ticket.status === "PENDING_VALIDATION") pending += 1;
      if (ticket.status === "CLOSED" || ticket.status === "AUTO_CLOSED") resolved += 1;
    }
    return { active, pending, resolved };
  }, [tickets]);

  const mascotDialogues = useMemo<MascotDialoguePair[]>(
    () => [
      {
        pipit:
          counters.active > 0
            ? `Halo! Ada ${counters.active} titik aktif nih, Bero!`
            : "Halo! Siap kawal fasilitas kota hari ini?",
        bero:
          counters.pending > 0
            ? `Siap! ${counters.pending} perbaikan udah bisa dicek warga!`
            : "Siap, tim lapangan langsung gerak!",
      },
      ...STATIC_DIALOGUES,
    ],
    [counters.active, counters.pending]
  );

  // Sapaan pembuka otomatis: Pipit menyapa duluan, lalu Bero membalas
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveSpeaker("bero");
    }, 3200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    };
  }, []);

  const handleTapMascot = useCallback(
    (speaker: "pipit" | "bero") => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
        replyTimerRef.current = null;
      }

      if (speaker === "pipit") {
        setDialogIndex((prev) => (prev + 1) % mascotDialogues.length);
        setActiveSpeaker("pipit");
        replyTimerRef.current = window.setTimeout(() => {
          setActiveSpeaker("bero");
          replyTimerRef.current = null;
        }, 2100);
        return;
      }

      // Ketuk Bero: jika Bero baru saja bicara, lanjut topik baru lalu Pipit ikut nimbrung
      if (activeSpeaker === "bero") {
        setDialogIndex((prev) => (prev + 1) % mascotDialogues.length);
        setActiveSpeaker("bero");
        replyTimerRef.current = window.setTimeout(() => {
          setActiveSpeaker("pipit");
          replyTimerRef.current = null;
        }, 2100);
      } else {
        setActiveSpeaker("bero");
      }
    },
    [activeSpeaker, mascotDialogues.length]
  );

  const currentDialogue = mascotDialogues[dialogIndex] ?? mascotDialogues[0];
  const pipitPoseSrc =
    activeSpeaker === "pipit"
      ? "/mascots/pipit-pose1.webp"
      : "/mascots/pipit-pose2.webp";
  const beroSpeakingPoses = [
    "/mascots/bero-pose1.webp",
    "/mascots/bero-pose2.webp",
    "/mascots/bero-pose3.webp",
  ];
  const beroPoseSrc =
    activeSpeaker === "bero"
      ? beroSpeakingPoses[dialogIndex % beroSpeakingPoses.length]
      : "/mascots/bero-pose3.webp";

  const mapPins = useMemo(
    () =>
      visiblePins.map((pin) => ({
        id: pin.id,
        title: pin.title,
        code: pin.code,
        displayCode: pin.displayCode,
        status: pin.status,
        lat: pin.publicLat,
        lng: pin.publicLng,
        photoUrl: pin.beforePhotoUrl,
        isNsfwPendingReview: pin.isNsfwPendingReview,
      })),
    [visiblePins]
  );

  const focusGps = useCallback(() => {
    if (!navigator.geolocation) {
      showToast({
        type: "warning",
        title: "GPS tidak tersedia",
        message: "Perangkat ini belum mendukung pembacaan lokasi.",
      });
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserCoords(next);
        setFocusTarget({ lat: next.lat, lng: next.lng, zoom: 14, seq: Date.now() });
        setGpsLoading(false);
        showToast({
          type: "success",
          title: "Lokasi ditemukan",
          message: `Menampilkan laporan terdekat dari posisimu (akurasi ${Math.round(position.coords.accuracy)} m).`,
        });
      },
      (err) => {
        setGpsLoading(false);
        showToast({
          type: "warning",
          title: "Izin lokasi diperlukan",
          message:
            err.code === err.PERMISSION_DENIED
              ? "Ketuk ikon gembok di bilah alamat lalu pilih Izinkan Lokasi."
              : "Posisi GPS belum terkunci. Coba lagi di area terbuka.",
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [showToast]);

  const handleRevealPhoto = async (
    event: React.MouseEvent,
    ticket: WargaMapPinView
  ) => {
    event.stopPropagation();
    if (revealedPhotos[ticket.id]) return;
    setRevealingId(ticket.id);
    try {
      const media = await getTicketMediaSignedUrl(ticket.id, "before", accessToken);
      setRevealedPhotos((prev) => ({ ...prev, [ticket.id]: media?.signedUrl || media?.url }));
    } catch (err) {
      showToast({ type: "error", error: err });
    } finally {
      setRevealingId(null);
    }
  };

  return (
    <div className="min-h-dvh bg-bg text-fg flex flex-col pb-24 md:pb-12">
      <div className="hidden md:contents">
        <TopNavbar />
      </div>
      <div className="contents md:hidden">
        <Header />
      </div>

      {/* Header Berporos Tengah: latar peta lingkungan hangat (beda dari skyline landing page) + Pipit & Bero interaktif */}
      <section
        aria-label="Ringkasan Peta Laporan"
        className="relative w-full overflow-hidden bg-[#F7ECDC] border-b border-line/50"
      >
        {/* Ilustrasi latar peta lingkungan hangat Surabaya-Sidoarjo */}
        <img
          src="/mascots/bg-peta-warga.webp"
          alt=""
          aria-hidden="true"
          decoding="async"
          className="pointer-events-none select-none absolute inset-x-0 bottom-12 w-full h-auto scale-[1.16] origin-bottom opacity-95 md:inset-0 md:bottom-0 md:size-full md:scale-100 md:object-cover md:object-bottom"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 md:h-12 bg-gradient-to-t from-bg via-bg/85 to-transparent md:via-transparent"
        />

        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 md:px-6 lg:px-8 pt-4 md:pt-8 pb-4 md:pb-7">
          {/* Pipit Kiri (Desktop) — bisa diklik untuk ngobrol dengan Bero */}
          <div className="hidden md:flex flex-col items-center absolute left-4 lg:left-8 bottom-3 z-20 w-28 lg:w-36">
            {activeSpeaker === "pipit" && (
              <div
                key={`desk-pipit-${dialogIndex}`}
                role="status"
                aria-live="polite"
                className="animate-lapor-fade pointer-events-none absolute bottom-full left-0 mb-2 w-48 lg:w-52 rounded-2xl bg-brand px-3 py-2 text-left font-sans text-xs font-medium leading-snug text-brand-fg shadow-elevated"
              >
                {currentDialogue.pipit}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-8 size-3 rotate-45 bg-brand"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => handleTapMascot("pipit")}
              aria-label="Sapa Pipit untuk mengobrol dengan Bero"
              title="Klik Pipit untuk ngobrol"
              className="group relative flex flex-col items-center w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-2xl transition-transform duration-150 hover:-translate-y-1 active:scale-95 motion-reduce:transition-none"
            >
              <img
                src={pipitPoseSrc}
                alt="Pipit, maskot warga pelapor"
                width={144}
                height={144}
                decoding="async"
                className="animate-lapor-float relative z-10 w-full aspect-square object-contain drop-shadow-[0_10px_14px_rgba(28,25,23,0.14)]"
              />
              <span
                aria-hidden="true"
                className="-mt-3 w-20 lg:w-24 h-3 rounded-full bg-fg/20 blur-sm transition-transform duration-150 group-hover:scale-90"
              />
            </button>
          </div>

          {/* Bero Kanan (Desktop) — bisa diklik untuk balas ngobrol */}
          <div className="hidden md:flex flex-col items-center absolute right-4 lg:right-8 bottom-3 z-20 w-28 lg:w-36">
            {activeSpeaker === "bero" && (
              <div
                key={`desk-bero-${dialogIndex}`}
                role="status"
                aria-live="polite"
                className="animate-lapor-fade pointer-events-none absolute bottom-full right-0 mb-2 w-48 lg:w-52 rounded-2xl bg-[#F59E0B] px-3 py-2 text-left font-sans text-xs font-semibold leading-snug text-[#1C1917] shadow-elevated"
              >
                {currentDialogue.bero}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 right-8 size-3 rotate-45 bg-[#F59E0B]"
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => handleTapMascot("bero")}
              aria-label="Sapa Bero untuk membalas obrolan"
              title="Klik Bero untuk ngobrol"
              className="group relative flex flex-col items-center w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-2xl transition-transform duration-150 hover:-translate-y-1 active:scale-95 motion-reduce:transition-none"
            >
              <img
                src={beroPoseSrc}
                alt="Bero, maskot petugas dinas"
                width={144}
                height={144}
                decoding="async"
                className="animate-lapor-float-alt relative z-10 w-full aspect-square object-contain drop-shadow-[0_10px_14px_rgba(28,25,23,0.14)]"
              />
              <span
                aria-hidden="true"
                className="-mt-3 w-20 lg:w-24 h-3 rounded-full bg-fg/20 blur-sm transition-transform duration-150 group-hover:scale-90"
              />
            </button>
          </div>

          {/* Konten Poros Tengah */}
          <div className="max-w-xl mx-auto flex flex-col items-center text-center gap-2.5 md:gap-3.5 relative z-20">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-surface/90 px-3 py-1 font-head text-[11px] md:text-xs font-semibold text-fg shadow-card">
              <span>{user?.aliasName ? `Halo, ${user.aliasName}` : "Surabaya & Sidoarjo"}</span>
            </span>

            <h1 className="font-head font-bold text-[21px] leading-tight sm:text-3xl md:text-[34px] md:leading-[1.15] tracking-tight text-fg">
              Pantau &amp; Kawal Laporan Sekitar
            </h1>

            <div className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center justify-center gap-2 sm:gap-2.5 w-full sm:w-auto pt-0.5">
              <CitizenOnly>
                <Link
                  to="/lapor"
                  className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-brand text-brand-fg min-h-10 sm:min-h-11 px-3 sm:px-6 text-xs sm:text-sm font-head font-semibold shadow-elevated hover:brightness-110 active:brightness-95 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg whitespace-nowrap"
                >
                  <Camera className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Lapor<span className="hidden sm:inline"> Kerusakan</span>
                  </span>
                </Link>
              </CitizenOnly>
              <Link
                to="/peta"
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-line bg-surface/95 text-fg min-h-10 sm:min-h-11 px-3 sm:px-5 text-xs sm:text-sm font-head font-semibold shadow-card hover:bg-surface-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg whitespace-nowrap"
              >
                <MapIcon className="size-4 text-brand shrink-0" aria-hidden="true" />
                <span>
                  <span className="hidden sm:inline">Buka </span>Peta Penuh
                </span>
              </Link>
            </div>

            {/* Maskot Mobile kompak + bubble obrolan interaktif di atas kapsul 3 angka */}
            <div className="w-full max-w-md flex flex-col items-center pt-1">
              <div className="md:hidden w-full flex flex-col items-center">
                <div
                  key={`mob-${activeSpeaker}-${dialogIndex}`}
                  role="status"
                  aria-live="polite"
                  className={[
                    "animate-lapor-fade relative mb-1.5 max-w-[280px] rounded-2xl px-3.5 py-2 font-sans text-xs leading-snug shadow-card",
                    activeSpeaker === "pipit"
                      ? "self-start ml-2 bg-brand text-brand-fg font-medium text-left"
                      : "self-end mr-2 bg-[#F59E0B] text-[#1C1917] font-semibold text-left",
                  ].join(" ")}
                >
                  <span className="font-head font-bold mr-1">
                    {activeSpeaker === "pipit" ? "Pipit:" : "Bero:"}
                  </span>
                  <span>
                    {activeSpeaker === "pipit"
                      ? currentDialogue.pipit
                      : currentDialogue.bero}
                  </span>
                  <span
                    aria-hidden="true"
                    className={[
                      "absolute -bottom-1.5 size-3 rotate-45",
                      activeSpeaker === "pipit"
                        ? "left-5 bg-brand"
                        : "right-5 bg-[#F59E0B]",
                    ].join(" ")}
                  />
                </div>

                <div className="w-full flex items-end justify-between px-3 -mb-2.5">
                  <button
                    type="button"
                    onClick={() => handleTapMascot("pipit")}
                    aria-label="Ketuk Pipit untuk mengobrol"
                    className="inline-flex items-end justify-center p-1 cursor-pointer rounded-xl active:scale-90 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <img
                      src={pipitPoseSrc}
                      alt="Pipit, maskot warga"
                      width={60}
                      height={60}
                      decoding="async"
                      className="animate-lapor-float size-14 object-contain drop-shadow-[0_6px_10px_rgba(28,25,23,0.14)]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTapMascot("bero")}
                    aria-label="Ketuk Bero untuk mengobrol"
                    className="inline-flex items-end justify-center p-1 cursor-pointer rounded-xl active:scale-90 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <img
                      src={beroPoseSrc}
                      alt="Bero, maskot dinas"
                      width={60}
                      height={60}
                      decoding="async"
                      className="animate-lapor-float-alt size-14 object-contain drop-shadow-[0_6px_10px_rgba(28,25,23,0.14)]"
                    />
                  </button>
                </div>
              </div>

              <div className="relative z-10 grid grid-cols-3 w-full rounded-2xl border border-line/85 bg-surface/95 backdrop-blur-md divide-x divide-line shadow-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setOnlyPendingValidation(false);
                    listSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="px-3 py-2.5 flex flex-col items-center text-center gap-0.5 hover:bg-brand-soft/40 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  title="Lihat semua laporan aktif di bawah"
                >
                  <span className="font-head font-bold text-lg sm:text-xl leading-tight tabular-nums text-brand">
                    {counters.active}
                  </span>
                  <span className="font-sans font-medium text-[11px] sm:text-xs text-fg-muted">
                    Aktif
                  </span>
                </button>
                <button
                  type="button"
                  onClick={jumpToUjiPublik}
                  className="px-3 py-2.5 flex flex-col items-center text-center gap-0.5 bg-orange-50/45 hover:bg-orange-50 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  title="Bantu cek perbaikan dinas yang menunggu konfirmasi warga"
                >
                  <span className="font-head font-bold text-lg sm:text-xl leading-tight tabular-nums text-orange-700">
                    {counters.pending}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-sans font-semibold text-[11px] sm:text-xs text-orange-800">
                    <span>Cek Warga</span>
                    <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
                  </span>
                </button>
                <div className="px-3 py-2.5 flex flex-col items-center text-center gap-0.5">
                  <span className="font-head font-bold text-lg sm:text-xl leading-tight tabular-nums text-green-700">
                    {counters.resolved}
                  </span>
                  <span className="font-sans font-medium text-[11px] sm:text-xs text-fg-muted">
                    Tuntas
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 pt-5 md:pt-6 flex flex-col gap-6 md:gap-8">
        <section aria-label="Filter dan peta laporan" className="flex flex-col gap-3.5">
          <div className="lapor-no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 flex items-center md:flex-wrap md:justify-center gap-2 overflow-x-auto pb-0.5">
            {categoryOptions.map((cat) => {
              const active = activeCategory === cat.code;
              return (
                <Button
                  key={cat.code}
                  variant={active ? "primary" : "secondary"}
                  size="sm"
                  onClick={() => setActiveCategory(cat.code)}
                  className="min-h-10 rounded-full shrink-0"
                >
                  {cat.label}
                </Button>
              );
            })}
          </div>

          {loading && tickets.length === 0 ? (
            <MapSkeleton />
          ) : error && tickets.length === 0 ? (
            <Card className="text-center py-8 flex flex-col items-center gap-3">
              <p className="font-head font-semibold text-base text-fg">
                Peta laporan belum bisa dimuat
              </p>
              <p className="font-sans text-sm text-fg-muted max-w-md">
                Koneksi ke server terputus. Data yang sudah tampil tetap aman.
              </p>
              <Button variant="secondary" size="sm" onClick={() => loadTickets()}>
                Coba Lagi
              </Button>
            </Card>
          ) : (
            <div className="relative isolate z-0 h-[220px] sm:h-[290px] md:h-[420px] w-full rounded-2xl border border-line overflow-hidden shadow-card">
              <Suspense fallback={<MapSkeleton className="h-full" />}>
                <CivicLeafletMap
                  pins={mapPins}
                  showPhotoPins
                  selectedPinId={selectedPinId}
                  onSelectPin={setSelectedPinId}
                  onOpenDetail={(pinId) => navigate(`/tiket/${pinId}`)}
                  userCoords={userCoords}
                  focusTarget={focusTarget}
                  ariaLabel="Peta interaktif laporan warga Surabaya dan Sidoarjo"
                />
              </Suspense>

              <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-[400] inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-surface/95 border border-line px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs text-fg shadow-card">
                <span className="font-head font-bold text-brand tabular-nums">{visiblePins.length}</span>
                <span className="sm:hidden">titik aktif</span>
                <span className="hidden sm:inline">titik di peta · Klik pin untuk detail</span>
              </div>

              <Button
                variant="secondary"
                density="icon"
                aria-label="Fokus ke lokasi saya"
                loading={gpsLoading}
                onClick={focusGps}
                className="absolute bottom-4 right-3 z-[400] !size-11 shadow-popover text-brand"
              >
                <LocateFixed className="size-5" aria-hidden="true" />
              </Button>
            </div>
          )}
        </section>

        {/* Strip Dorongan Uji Publik tepat di bawah peta sebagai jembatan ke daftar kartu */}
        {!loading && counters.pending > 0 && (
          <section
            aria-label="Ajakan uji publik perbaikan dinas"
            className="rounded-2xl border border-orange-300/80 bg-orange-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              <span className="size-9 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle2 className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-head font-semibold text-sm text-fg">
                  Ada {counters.pending} perbaikan dinas menunggu Uji Publik warga
                </p>
                <p className="font-sans text-xs leading-relaxed text-fg-muted">
                  Pastikan hasil kerjanya benar beres di lapangan — sekaligus menaikkan Skor Kepercayaan akunmu.
                </p>
              </div>
            </div>
            <Button
              variant={onlyPendingValidation ? "primary" : "secondary"}
              size="sm"
              onClick={
                onlyPendingValidation
                  ? () => setOnlyPendingValidation(false)
                  : jumpToUjiPublik
              }
              className="w-full sm:w-auto min-h-10 shrink-0"
            >
              {onlyPendingValidation ? "Tampilkan Semua" : "Bantu Cek Sekarang"}
            </Button>
          </section>
        )}

        {/* Kabar Lapangan Terkini dari AuditLog publik */}
        {recentFeed.length > 0 && (
          <section
            aria-label="Kabar lapangan terkini Surabaya dan Sidoarjo"
            className="flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="size-4 text-brand shrink-0" aria-hidden="true" />
                <h2 className="font-head font-semibold text-base md:text-lg text-fg">
                  Kabar Lapangan Terkini
                </h2>
              </div>
              <Link
                to="/catatan"
                className="inline-flex items-center gap-1 font-head text-xs font-semibold text-brand hover:underline"
              >
                <span>Kinerja Dinas</span>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="lapor-no-scrollbar -mx-4 px-4 flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-1 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 md:overflow-visible">
              {recentFeed.map((item, idx) => (
                <Link
                  key={item.id}
                  to={`/tiket/${item.ticketId}`}
                  style={{ animationDelay: `${Math.min(idx, 5) * 45}ms` }}
                  className="animate-lapor-stagger snap-start shrink-0 w-[82vw] max-w-[320px] md:w-auto md:max-w-none group rounded-2xl border border-line bg-surface p-3.5 flex items-start justify-between gap-3 hover:border-brand/45 hover:bg-surface-2/40 active:scale-[0.99] transition"
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge status={item.status} size="sm" />
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 font-sans text-[10px] font-semibold text-fg-muted">
                        <MapPin className="size-2.5 text-brand" aria-hidden="true" />
                        {item.regionLabel}
                      </span>
                      <span className="font-sans text-[11px] text-fg-muted ml-auto">
                        {formatRelativeWib(item.createdAt)}
                      </span>
                    </div>
                    <p className="font-head font-semibold text-xs sm:text-[13px] text-fg group-hover:text-brand transition-colors truncate">
                      {item.ticketTitle}
                    </p>
                    <p className="font-sans text-xs text-fg-muted leading-snug line-clamp-1">
                      {item.summary}
                    </p>
                  </div>
                  <ChevronRight
                    className="size-4 text-fg-muted shrink-0 mt-1 group-hover:text-brand transition-colors"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section
          ref={listSectionRef}
          aria-label="Daftar laporan sekitar"
          className="flex flex-col gap-3.5 scroll-mt-20"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-baseline justify-between sm:justify-start gap-2.5">
              <h2 className="font-head font-semibold text-lg md:text-xl text-fg">
                Laporan Sekitar
              </h2>
              <span className="font-head font-semibold text-xs text-brand">
                {userCoords ? "Terdekat dari GPS" : "Surabaya & Sidoarjo"}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Saring status laporan"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface p-1 self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!onlyPendingValidation}
                onClick={() => setOnlyPendingValidation(false)}
                className={[
                  "min-h-9 px-3 rounded-lg font-head text-xs font-semibold transition cursor-pointer",
                  !onlyPendingValidation
                    ? "bg-brand text-brand-fg shadow-sm"
                    : "text-fg-muted hover:text-fg",
                ].join(" ")}
              >
                Semua ({tickets.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={onlyPendingValidation}
                onClick={() => setOnlyPendingValidation(true)}
                className={[
                  "min-h-9 px-3 rounded-lg font-head text-xs font-semibold transition cursor-pointer",
                  onlyPendingValidation
                    ? "bg-orange-600 text-white shadow-sm"
                    : "text-fg-muted hover:text-fg",
                ].join(" ")}
              >
                Cek Warga ({counters.pending})
              </button>
            </div>
          </div>

          {loading && tickets.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[0, 1, 2].map((index) => (
                <TicketCardSkeleton key={index} />
              ))}
            </div>
          ) : visiblePins.length === 0 ? (
            <Card className="text-center py-8 px-4 flex flex-col items-center gap-3">
              <img
                src="/mascots/pipit.webp"
                alt="Pipit, maskot warga"
                width={64}
                height={64}
                className="size-16 object-contain"
              />
              <p className="font-head font-semibold text-base text-fg">
                {onlyPendingValidation
                  ? "Belum ada tiket Uji Publik di kategori ini"
                  : "Belum ada laporan pada kategori ini"}
              </p>
              <p className="font-sans text-xs text-fg-muted max-w-sm">
                Kamu bisa mengatur ulang filter atau langsung memotret kerusakan baru jika melihatnya di lapangan.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setActiveCategory("Semua");
                    setOnlyPendingValidation(false);
                  }}
                >
                  Reset Filter
                </Button>
                <CitizenOnly>
                  <Link
                    to="/lapor"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand text-brand-fg min-h-9 px-4 text-xs font-head font-semibold hover:brightness-110 transition"
                  >
                    <Camera className="size-3.5" aria-hidden="true" />
                    <span>Buat Laporan</span>
                  </Link>
                </CitizenOnly>
              </div>
            </Card>
          ) : (
            <div
              key={`${activeCategory}-${onlyPendingValidation ? "uji" : "all"}`}
              className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4"
            >
              {visiblePins.slice(0, 9).map((ticket, idx) => {
                const isNsfw = Boolean(ticket.isNsfwPendingReview);
                const revealedUrl = revealedPhotos[ticket.id];
                const photoUrl = revealedUrl || ticket.beforePhotoUrl || null;
                const showBlur = Boolean(isNsfw && !revealedUrl);
                const regionText =
                  ticket.publicLat != null && ticket.publicLng != null
                    ? inferRegionFromCoords(ticket.publicLat, ticket.publicLng)
                    : null;

                return (
                  <Card
                    key={ticket.id}
                    density="none"
                    interactive
                    style={{ animationDelay: `${Math.min(idx, 5) * 45}ms` }}
                    onClick={() => navigate(`/tiket/${ticket.id}`)}
                    className="animate-lapor-stagger lapor-cv-auto group p-3 md:p-4 flex flex-row md:flex-col gap-3 transition-[transform,border-color] duration-200 hover:-translate-y-0.5 active:scale-[0.99] hover:border-brand/40"
                  >
                    <div
                      className={[
                        "relative w-[104px] h-[104px] shrink-0 md:w-full md:h-[180px] rounded-xl overflow-hidden flex flex-col",
                        showBlur
                          ? "bg-slate-800 items-center justify-center gap-1.5 md:gap-2 p-2 md:p-3 text-center"
                          : "bg-surface-2",
                      ].join(" ")}
                    >
                      {showBlur ? (
                        <>
                          <span className="font-sans font-semibold text-[10px] md:text-xs text-slate-200 leading-tight">
                            Foto disamarkan
                          </span>
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={revealingId === ticket.id}
                            leftIcon={<Eye className="size-3 md:size-3.5" />}
                            onClick={(event) => handleRevealPhoto(event, ticket)}
                            className="!min-h-8 !px-2 !text-[11px] md:!min-h-9 md:!px-3 md:!text-xs"
                          >
                            Lihat
                          </Button>
                        </>
                      ) : photoUrl ? (
                        <>
                          <img
                            src={photoUrl}
                            alt={`Foto laporan ${ticket.title}`}
                            className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                            loading="lazy"
                            decoding="async"
                          />
                          <div className="hidden md:block absolute top-2.5 left-2.5">
                            <Badge status={ticket.status} size="sm" />
                          </div>
                          {regionText && (
                            <span className="hidden md:inline-flex absolute top-2.5 right-2.5 items-center gap-1 rounded-full bg-surface border border-line px-2.5 py-1 font-head text-[11px] font-semibold text-fg shadow-card">
                              <MapPin className="size-3 text-brand shrink-0" aria-hidden="true" />
                              {regionText}
                            </span>
                          )}
                        </>
                      ) : (
                        <div className="p-2 md:p-3">
                          <Badge status={ticket.status} size="sm" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col gap-1 md:gap-2">
                      {/* Mobile compact badges (tidak menutupi thumbnail 104px) */}
                      <div className="flex md:hidden items-center gap-1.5 flex-wrap">
                        <Badge status={ticket.status} size="sm" />
                        {regionText && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-surface-2 px-2 py-0.5 font-sans text-[10px] font-semibold text-fg-muted">
                            <MapPin className="size-2.5 text-brand shrink-0" aria-hidden="true" />
                            {regionText}
                          </span>
                        )}
                      </div>

                      {showBlur && (
                        <div className="hidden md:block self-start">
                          <Badge status={ticket.status} />
                        </div>
                      )}

                      <div className="flex flex-col gap-0.5 md:gap-1">
                        <h3 className="font-head font-semibold text-sm leading-snug line-clamp-2 md:text-[16px] md:leading-[22px] text-fg group-hover:text-brand transition-colors">
                          {ticket.title}
                        </h3>
                        <p className="font-sans text-[11px] leading-4 md:text-[13px] md:leading-[18px] text-fg-muted truncate">
                          {ticket.departmentLabel}
                          <span className="hidden md:inline"> · {ticket.location}</span>
                        </p>
                      </div>

                      <div className="mt-auto flex flex-wrap items-center justify-between gap-1.5 pt-1 md:pt-2">
                        <span
                          className={[
                            "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 md:py-1 font-head font-bold text-[10px] md:text-[11px] tabular-nums",
                            SLA_CHIP_CLASS[ticket.slaTone],
                          ].join(" ")}
                        >
                          <Clock className="size-3 shrink-0" aria-hidden="true" />
                          <span>{ticket.slaText}</span>
                        </span>

                        <span
                          className={[
                            "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 md:py-1 font-sans font-semibold text-[11px] md:text-xs",
                            ticket.supportCount > 0
                              ? "bg-brand-soft/75 text-brand"
                              : "bg-surface-2 text-fg-muted",
                          ].join(" ")}
                        >
                          <ThumbsUp
                            className="size-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {ticket.supportCount > 0 ? (
                              <>
                                {ticket.supportCount}
                                <span className="hidden sm:inline"> warga</span> mengawal
                              </>
                            ) : (
                              "0 dukungan"
                            )}
                          </span>
                        </span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Tombol lanjutan + strip dorongan cepat melapor (Mobile-First) */}
          {visiblePins.length > 9 && (
            <div className="flex justify-center pt-1">
              <Link
                to="/peta"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 min-h-11 font-head text-sm font-semibold text-fg hover:bg-surface-2 transition"
              >
                <span>Lihat semua {visiblePins.length} laporan di Peta Penuh</span>
                <ArrowRight className="size-4 text-brand shrink-0" aria-hidden="true" />
              </Link>
            </div>
          )}

          <CitizenOnly>
            <div className="mt-2 rounded-2xl border border-brand/25 bg-brand-soft/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/mascots/pipit.webp"
                  alt="Pipit mengajak warga melapor"
                  width={48}
                  height={48}
                  className="size-12 rounded-full bg-surface border border-line object-contain p-0.5 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-head font-semibold text-sm text-fg">
                    Lihat fasilitas rusak di dekatmu?
                  </p>
                  <p className="font-sans text-xs leading-relaxed text-fg-muted">
                    Foto langsung 30 detik di lokasi — identitas asli tetap disamarkan otomatis.
                  </p>
                </div>
              </div>
              <Link
                to="/lapor"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-11 px-5 text-sm font-head font-semibold shadow-card hover:brightness-110 transition shrink-0"
              >
                <Camera className="size-4 shrink-0" aria-hidden="true" />
                <span>Mulai Lapor Sekarang</span>
              </Link>
            </div>
          </CitizenOnly>
        </section>
      </main>

      <BottomNavbar activeTab="beranda" />
    </div>
  );
}

export default WargaBerandaPage;

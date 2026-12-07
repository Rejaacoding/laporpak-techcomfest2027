import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Award,
  BarChart3,
  Building2,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileEdit,
  FileText,
  LogIn,
  LogOut,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import {
  BottomNavbar,
  Header,
  TopNavbar,
  requestLogoutConfirm,
  type DinasQueueCounts,
} from "../../components/layout/index.ts";
import {
  Badge,
  Button,
  Card,
  ProfilSkeleton,
  Skeleton,
  useToast,
} from "../../components/ui/index.js";
import {
  createTicket,
  getMyActivity,
  getRapor,
  issueCaptureNonce,
  listDinasTickets,
} from "../../services/api.js";
import { loadLaporDraft } from "../../utils/laporDraft.ts";
import {
  listOfflineReports,
  removeOfflineReport,
  type OfflineQueuedReport,
} from "../../utils/offlineQueue.ts";
import { formatRelativeWib } from "../../utils/notifications.ts";
import {
  computeDinasQueueCounts,
  mapRaporResponse,
  type RaporDinasCardView,
} from "../../utils/ticketMappers.ts";

type ActivityTab = "reported" | "supported" | "validations";

interface ActivityTicketSummary {
  id: string;
  code: string;
  title: string;
  category: string;
  status: string;
  departmentId: string;
  departmentLabel: string;
  supportCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

interface ActivityData {
  reported: ActivityTicketSummary[];
  supported: Array<{
    id: string;
    supportedAt: string;
    ticket: ActivityTicketSummary;
  }>;
  validations: Array<{
    id: string;
    type: "CONFIRM_RESOLVED" | "DISPUTE_FALSE";
    validationRound: number;
    createdAt: string;
    ticket: ActivityTicketSummary;
  }>;
}

const STATUS_META: Record<
  string,
  { label: string; variant: "neutral" | "brand" | "warning" | "error" | "success" }
> = {
  OPEN: { label: "Laporan Masuk", variant: "brand" },
  IN_PROGRESS: { label: "Sedang Dikerjakan", variant: "brand" },
  OVERDUE: { label: "Melewati Tenggat", variant: "error" },
  PENDING_VALIDATION: { label: "Uji Publik", variant: "warning" },
  DISPUTED: { label: "Dibantah Warga", variant: "error" },
  ESCALATED: { label: "Eskalasi", variant: "error" },
  CLOSED: { label: "Tuntas", variant: "success" },
  AUTO_CLOSED: { label: "Tuntas Otomatis", variant: "success" },
  OUT_OF_SCOPE: { label: "Di Luar Kewenangan", variant: "neutral" },
  REJECTED_SPAM: { label: "Ditolak", variant: "neutral" },
};

const TINGKAT_KEPERCAYAAN = [
  {
    skor: "0.5",
    judul: "Akun Baru",
    penjelasan:
      "Sudah bisa melapor kerusakan, mendukung laporan tetangga, dan memberi konfirmasi selesai.",
  },
  {
    skor: "1.0",
    judul: "Warga Terpercaya",
    penjelasan:
      "Terbuka setelah riwayat laporan valid. Berhak membantah foto selesai dinas bila di lapangan masih rusak.",
  },
  {
    skor: "2.0",
    judul: "Bobot Maksimal",
    penjelasan:
      "Suara verifikasi lapangan bernilai lebih kuat sehingga hasil kerja cepat mencapai kuorum warga.",
  },
];

function getStatusBadge(status: string) {
  return STATUS_META[status] || { label: "Dipantau", variant: "neutral" as const };
}

/**
 * Tampilan halaman Profil untuk pengunjung yang BELUM login:
 * mempratinjau cara identitas samaran dan skor kepercayaan bekerja.
 */
function ProfilTamu() {
  const drafLokal = loadLaporDraft();
  const adaDraf = Boolean(
    drafLokal &&
      (drafLokal.title.trim() ||
        drafLokal.description.trim() ||
        drafLokal.photoBase64)
  );

  return (
    <main className="max-w-5xl w-full mx-auto px-4 md:px-6 py-7 md:py-12 flex flex-col gap-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card density="none" className="lg:col-span-6 p-6 md:p-7 flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="inline-flex items-center gap-1.5 font-head text-xs font-semibold text-brand">
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span>Profil &amp; Identitas Samaran</span>
            </span>
            <h1 className="font-head font-bold text-2xl md:text-[30px] md:leading-tight text-fg tracking-tight">
              Awasi fasilitas kota tanpa membuka identitas aslimu
            </h1>
            <p className="font-sans text-sm md:text-[15px] text-fg-muted leading-relaxed">
              Begitu mendaftar, sistem menyiapkan nama samaran acak untuk setiap
              laporan serta menyimpan rekam jejak kepercayaanmu sendiri.
            </p>
          </div>

          {adaDraf && (
            <div className="rounded-xl border border-brand/30 bg-brand-soft/50 px-4 py-3 flex items-center gap-2.5 text-xs text-fg">
              <FileEdit className="size-4 text-brand shrink-0" aria-hidden="true" />
              <span>
                Ada draf laporan tersimpan di perangkat ini. Masuk ke akunmu untuk
                langsung melanjutkan pengiriman.
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link
              to="/login?mode=register"
              state={{ initialMode: "register", from: "/profil" }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-12 px-5 text-sm font-head font-semibold shadow-elevated hover:brightness-110 active:brightness-95 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <UserPlus className="size-4 shrink-0" aria-hidden="true" />
              <span>Buat Akun Warga</span>
            </Link>

            <Link
              to="/login"
              state={{ initialMode: "login", from: "/profil" }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-fg min-h-12 px-5 text-sm font-head font-semibold hover:bg-surface-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <LogIn className="size-4 text-brand shrink-0" aria-hidden="true" />
              <span>Sudah Punya Akun</span>
            </Link>
          </div>
        </Card>

        <Card density="none" className="lg:col-span-6 p-6 md:p-7 flex flex-col gap-5">
          <div className="rounded-2xl border border-line bg-surface-2/50 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="size-11 rounded-full bg-brand text-brand-fg flex items-center justify-center shrink-0">
                <User className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-head text-[11px] font-medium text-fg-muted">
                  Contoh identitas yang tampil di publik
                </p>
                <p className="font-mono font-bold text-base text-fg truncate">
                  Warga-Delta-402
                </p>
              </div>
            </div>
            <Badge variant="brand" size="sm" icon={null}>
              Alias Aktif
            </Badge>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="font-head font-semibold text-sm text-fg">
              Cara kerja Skor Kepercayaan Warga (0.5 sampai 2.0)
            </h2>
            <ol className="divide-y divide-line border-t border-line">
              {TINGKAT_KEPERCAYAAN.map((tier) => (
                <li key={tier.skor} className="py-3 flex items-start gap-3">
                  <span className="font-mono text-xs font-bold text-brand bg-brand-soft/70 px-2 py-1 rounded-md shrink-0 tabular-nums">
                    {tier.skor}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <p className="font-head font-semibold text-sm text-fg">
                      {tier.judul}
                    </p>
                    <p className="font-sans text-xs leading-relaxed text-fg-muted">
                      {tier.penjelasan}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Card>
      </div>
    </main>
  );
}

/**
 * Halaman Profil (/profil).
 * - Jika BELUM login: menampilkan halaman profil tamu yang mengajak buat akun dulu.
 * - Jika SUDAH login: menampilkan ringkasan akun, antrean offline, dan riwayat lengkap aktivitas warga.
 */
export function WargaProfilPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, isJuryMode, accessToken } = useAuth();
  const { showToast } = useToast();
  const [activityTab, setActivityTab] = useState<ActivityTab>("reported");
  const [activity, setActivity] = useState<ActivityData>({
    reported: [],
    supported: [],
    validations: [],
  });
  const [activityLoading, setActivityLoading] = useState(false);
  const [offlineItems, setOfflineItems] = useState<OfflineQueuedReport[]>([]);
  const [syncingOffline, setSyncingOffline] = useState(false);
  const [dinasLoading, setDinasLoading] = useState(false);
  const [dinasCard, setDinasCard] = useState<RaporDinasCardView | null>(null);
  const [dinasQueueCounts, setDinasQueueCounts] = useState<DinasQueueCounts>(() =>
    computeDinasQueueCounts([])
  );
  const [dinasTickets, setDinasTickets] = useState<
    Array<{
      id: string;
      code: string;
      title: string;
      status: string;
      categoryLabel?: string;
      slaDeadline?: string;
      syncedAt?: string;
    }>
  >([]);

  const userKey = user?.aliasName ?? null;
  const userRole = user?.role ?? null;
  const userDepartmentId = user?.departmentId ?? null;

  useEffect(() => {
    if (!userKey || (!accessToken && !isJuryMode) || userRole !== "WARGA") return;
    let active = true;
    setActivityLoading(true);
    getMyActivity(accessToken)
      .then((data) => {
        if (!active) return;
        setActivity({
          reported: Array.isArray(data?.reported) ? data.reported : [],
          supported: Array.isArray(data?.supported) ? data.supported : [],
          validations: Array.isArray(data?.validations) ? data.validations : [],
        });
      })
      .catch(() => {
        if (active) {
          setActivity({ reported: [], supported: [], validations: [] });
        }
      })
      .finally(() => {
        if (active) setActivityLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userKey, userRole, accessToken, isJuryMode]);

  useEffect(() => {
    if (userRole !== "ADMIN_DINAS" || (!accessToken && !isJuryMode)) {
      setDinasCard(null);
      setDinasTickets([]);
      return;
    }
    let active = true;
    setDinasLoading(true);
    Promise.all([
      getRapor().catch(() => null),
      listDinasTickets({}, accessToken).catch(() => []),
    ])
      .then(([raporPayload, ticketRows]) => {
        if (!active) return;
        const rows = Array.isArray(ticketRows) ? ticketRows : [];
        setDinasQueueCounts(computeDinasQueueCounts(rows));
        setDinasTickets(rows.slice(0, 5));
        if (raporPayload) {
          const mapped = mapRaporResponse(raporPayload);
          const matched =
            mapped.departments.find((d) => d.id === userDepartmentId) || null;
          setDinasCard(matched);
        }
      })
      .finally(() => {
        if (active) setDinasLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userRole, userDepartmentId, accessToken, isJuryMode]);

  useEffect(() => {
    if (userRole !== "WARGA") {
      setOfflineItems([]);
      return;
    }
    listOfflineReports().then(setOfflineItems).catch(() => setOfflineItems([]));
  }, [userRole]);

  const handleSyncOffline = async () => {
    if (syncingOffline || offlineItems.length === 0) return;
    setSyncingOffline(true);
    let syncedCount = 0;
    try {
      for (const item of offlineItems) {
        const nonceRes = await issueCaptureNonce(
          { actionType: "CREATE_TICKET" },
          accessToken
        );
        const captureNonce = nonceRes?.captureNonce || nonceRes?.nonce;
        if (!captureNonce) throw new Error("Kupon foto tidak diterima.");
        await createTicket(
          { ...item.payload, captureNonce },
          { token: accessToken, idempotencyKey: item.idempotencyKey }
        );
        await removeOfflineReport(item.idempotencyKey);
        syncedCount += 1;
      }
      const remaining = await listOfflineReports();
      setOfflineItems(remaining);
      showToast({
        type: "success",
        mascot: "pipit-pose1",
        title: "Sinkronisasi selesai!",
        message: `${syncedCount} laporan offline berhasil dikirim ke server.`,
      });
    } catch (err) {
      const remaining = await listOfflineReports().catch(() => offlineItems);
      setOfflineItems(remaining);
      showToast({ type: "error", error: err });
    } finally {
      setSyncingOffline(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-dvh bg-bg text-fg flex flex-col pb-8 md:pb-12">
        <div className="hidden md:contents">
          <TopNavbar />
        </div>
        <div className="contents md:hidden">
          <Header />
        </div>
        <ProfilSkeleton />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-dvh bg-bg text-fg flex flex-col pb-8 md:pb-12">
        <div className="hidden md:contents">
          <TopNavbar />
        </div>
        <div className="contents md:hidden">
          <Header />
        </div>
        <ProfilTamu />
      </div>
    );
  }

  const adalahWarga = user.role === "WARGA";
  const skorKepercayaan = Number(user.trustScore ?? 0.5);
  const persenSkor = Math.max(0, Math.min(100, (skorKepercayaan / 2.0) * 100));
  const drafLokal = adalahWarga ? loadLaporDraft() : null;
  const adaDrafTersimpan = Boolean(
    drafLokal &&
      (drafLokal.title.trim() ||
        drafLokal.description.trim() ||
        drafLokal.photoBase64)
  );

  const tabs: Array<{ key: ActivityTab; label: string; count: number }> = [
    { key: "reported", label: "Dilaporkan", count: activity.reported.length },
    { key: "supported", label: "Didukung", count: activity.supported.length },
    { key: "validations", label: "Uji Publik & Bantahan", count: activity.validations.length },
  ];

  return (
    <div className="min-h-dvh bg-bg text-fg flex flex-col pb-24 md:pb-12">
      <div className="hidden md:contents">
        <TopNavbar />
      </div>
      <div className="contents md:hidden">
        <Header />
      </div>

      <main className="max-w-3xl w-full mx-auto px-4 md:px-6 py-6 md:py-10 flex flex-col gap-5">
        <Card density="none" className="p-5 md:p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3.5">
            <img
              src={adalahWarga ? "/mascots/pipit.webp" : "/mascots/bero-pose1.webp"}
              alt={adalahWarga ? "Pipit, maskot warga" : "Bero, maskot dinas"}
              width={56}
              height={56}
              className="size-14 rounded-full border border-line bg-surface-2 object-contain p-0.5 shrink-0 shadow-card"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-head font-bold text-xl text-fg truncate">
                  {user.aliasName}
                </h1>
                {!adalahWarga && (
                  <Badge variant="brand" size="sm" icon={<ShieldCheck className="size-3" />}>
                    Mitra Terverifikasi
                  </Badge>
                )}
              </div>
              <p className="font-sans text-sm text-fg-muted truncate">
                {adalahWarga
                  ? "Akun Warga Pelapor & Validator"
                  : user.departmentName || "Petugas Instansi Mitra"}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-surface-2 border border-line p-3.5 flex items-start gap-2.5">
            {adalahWarga ? (
              <ShieldCheck
                className="size-4 text-brand mt-0.5 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Building2
                className="size-4 text-brand mt-0.5 shrink-0"
                aria-hidden="true"
              />
            )}
            <p className="font-sans text-xs leading-relaxed text-fg-muted">
              {adalahWarga ? (
                <>
                  Nama asli dan emailmu tidak pernah tampil di peta maupun dinas.
                  Publik hanya melihat alias{" "}
                  <strong className="text-fg">{user.aliasName}</strong>.
                </>
              ) : (
                <>
                  Akun resmi petugas{" "}
                  <strong className="text-fg">
                    {user.departmentName || user.departmentShortName || "Instansi Mitra"}
                  </strong>
                  {dinasCard ? ` · Wilayah ${dinasCard.regionLabel} (${dinasCard.scope})` : ""}.
                  Setiap tindak lanjut dan foto bukti perbaikan otomatis tercatat pada log transparansi publik.
                </>
              )}
            </p>
          </div>

          {!adalahWarga && (
            dinasLoading ? (
              <div className="flex flex-col gap-3" aria-busy="true">
                <Skeleton className="h-24 w-full rounded-xl" />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <Skeleton className="h-20 w-full rounded-xl" />
                  <Skeleton className="h-20 w-full rounded-xl" />
                  <Skeleton className="h-20 w-full rounded-xl" />
                  <Skeleton className="h-20 w-full rounded-xl" />
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-xl border border-line bg-surface p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-head font-semibold text-sm text-fg inline-flex items-center gap-1.5">
                      <Award className="size-4 text-brand" aria-hidden="true" />
                      Nilai Kerja Instansi
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          (dinasCard?.score ?? 80) >= 80
                            ? "success"
                            : (dinasCard?.score ?? 80) >= 60
                              ? "warning"
                              : "error"
                        }
                        size="sm"
                        icon={null}
                      >
                        {(dinasCard?.score ?? 80) >= 80
                          ? "Standar Baik"
                          : (dinasCard?.score ?? 80) >= 60
                            ? "Perlu Perhatian"
                            : "Perlu Evaluasi"}
                      </Badge>
                      <span className="font-mono font-bold text-base text-brand tabular-nums">
                        {dinasCard?.score ?? 80} / 100
                      </span>
                    </div>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={dinasCard?.score ?? 80}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Nilai kerja instansi"
                    className="h-2.5 w-full rounded-full bg-surface-2 overflow-hidden"
                  >
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${
                        (dinasCard?.score ?? 80) >= 80
                          ? "bg-green-600"
                          : (dinasCard?.score ?? 80) >= 60
                            ? "bg-amber-600"
                            : "bg-red-600"
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, dinasCard?.score ?? 80))}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
                    <span>
                      Tepat waktu:{" "}
                      <strong className="font-mono text-fg">
                        {dinasCard && dinasCard.totalResolved > 0
                          ? dinasCard.slaCompliance
                          : "—"}
                      </strong>{" "}
                      · Tuntas:{" "}
                      <strong className="font-mono text-fg">
                        {dinasCard?.totalResolved ?? 0}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="size-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
                      <strong className="font-mono text-fg">
                        {dinasCard?.ratingAverage != null
                          ? dinasCard.ratingAverage.toFixed(1)
                          : "—"}
                      </strong>
                      <span>({dinasCard?.ratingCount ?? 0} ulasan)</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border border-line bg-surface-2 p-3">
                    <span className="block font-sans text-[11px] text-fg-muted">
                      Semua Antrean
                    </span>
                    <span className="font-mono font-bold text-lg text-fg tabular-nums">
                      {dinasQueueCounts.ALL}
                    </span>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-2 p-3">
                    <span className="block font-sans text-[11px] text-fg-muted">
                      Lewat Tenggat
                    </span>
                    <span className="font-mono font-bold text-lg text-semantic-error tabular-nums">
                      {dinasQueueCounts.OVERDUE}
                    </span>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-2 p-3">
                    <span className="block font-sans text-[11px] text-fg-muted">
                      Dibantah / Eskalasi
                    </span>
                    <span className="font-mono font-bold text-lg text-purple-800 tabular-nums">
                      {dinasQueueCounts.DISPUTED + dinasQueueCounts.ESCALATED}
                    </span>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-2 p-3">
                    <span className="block font-sans text-[11px] text-fg-muted">
                      Uji Publik
                    </span>
                    <span className="font-mono font-bold text-lg text-brand tabular-nums">
                      {dinasQueueCounts.PENDING_VALIDATION}
                    </span>
                  </div>
                </div>
              </>
            )
          )}

          {adalahWarga && (
            <>
              <div className="rounded-xl border border-line bg-surface p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-head font-semibold text-sm text-fg inline-flex items-center gap-1.5">
                    <Sparkles className="size-4 text-brand" aria-hidden="true" />
                    Skor Kepercayaan
                  </span>
                  <span className="font-head font-bold text-base text-brand tabular-nums">
                    {skorKepercayaan.toFixed(1)} / 2.0
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={skorKepercayaan}
                  aria-valuemin={0}
                  aria-valuemax={2}
                  aria-label="Skor kepercayaan warga"
                  className="h-2.5 w-full rounded-full bg-surface-2 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-brand transition-[width] duration-300"
                    style={{ width: `${persenSkor}%` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  {TINGKAT_KEPERCAYAAN.map((item) => {
                    const targetVal = Number(item.skor);
                    const tercapai = skorKepercayaan >= targetVal;
                    return (
                      <div
                        key={item.skor}
                        className={[
                          "rounded-xl border p-2.5 flex flex-col gap-1",
                          tercapai
                            ? "border-brand/40 bg-brand-soft/40"
                            : "border-line bg-surface-2/50 opacity-85",
                        ].join(" ")}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-xs font-bold text-brand">
                            {item.skor}
                          </span>
                          {tercapai && (
                            <span className="font-head text-[10px] font-semibold text-brand">
                              Aktif
                            </span>
                          )}
                        </div>
                        <p className="font-head font-semibold text-xs text-fg">
                          {item.judul}
                        </p>
                        <p className="font-sans text-[11px] leading-snug text-fg-muted">
                          {item.penjelasan}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                  <span className="block font-sans text-xs text-fg-muted">
                    Laporan Aktif
                  </span>
                  <span className="font-head font-bold text-lg text-fg tabular-nums">
                    {user.activeTicketCount ?? 0} / 5
                  </span>
                </div>
                <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                  <span className="block font-sans text-xs text-fg-muted">
                    Status Sesi
                  </span>
                  <div className="mt-1">
                    <Badge variant={isJuryMode ? "warning" : "success"} size="sm">
                      {isJuryMode ? "Simulasi Juri" : "Warga Aktif"}
                    </Badge>
                  </div>
                </div>
              </div>

              {offlineItems.length > 0 && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-950">
                  <div className="min-w-0">
                    <p className="font-head font-semibold text-sm">
                      Antrean Offline ({offlineItems.length} laporan)
                    </p>
                    <p className="font-sans text-xs leading-relaxed mt-0.5">
                      Foto dan lokasi tersimpan di perangkat. Tekan tombol ini saat sinyal kembali.
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={syncingOffline}
                    onClick={handleSyncOffline}
                    className="w-full sm:w-auto min-h-10 shrink-0"
                  >
                    {syncingOffline ? "Menyinkronkan..." : "Kirim Sekarang"}
                  </Button>
                </div>
              )}

              {adaDrafTersimpan ? (
                <div className="rounded-xl border border-brand/30 bg-brand-soft/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-brand font-head font-semibold text-sm min-w-0">
                    <FileEdit className="size-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Ada draf laporan tersimpan di perangkat ini
                    </span>
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => navigate("/lapor")}
                    className="w-full sm:w-auto min-h-10"
                  >
                    Lanjutkan
                  </Button>
                </div>
              ) : (
                <div className="rounded-xl border border-brand/25 bg-brand-soft/35 p-4 flex flex-col gap-3">
                  <div>
                    <p className="font-head font-semibold text-sm text-fg">
                      {(user.activeTicketCount ?? 0) === 0
                        ? "Mulai kontribusi pertamamu"
                        : "Aksi cepat pengawasan warga"}
                    </p>
                    <p className="font-sans text-xs leading-relaxed text-fg-muted mt-0.5">
                      Laporkan kerusakan di sekitar dalam 30 detik atau bantu cek foto perbaikan dinas agar Skor Kepercayaanmu naik.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Link
                      to="/lapor"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-11 px-4 text-sm font-head font-semibold hover:brightness-110 transition"
                    >
                      <Camera className="size-4 shrink-0" aria-hidden="true" />
                      <span>
                        {(user.activeTicketCount ?? 0) === 0
                          ? "Buat Laporan Pertama"
                          : "Buat Laporan Baru"}
                      </span>
                    </Link>
                    <Link
                      to="/?filter=uji-publik"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-fg min-h-11 px-4 text-sm font-head font-semibold hover:bg-surface-2 transition"
                    >
                      <CheckCircle2 className="size-4 text-brand shrink-0" aria-hidden="true" />
                      <span>Cek Uji Publik</span>
                    </Link>
                  </div>
                </div>
              )}
            </>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {!adalahWarga ? (
              <>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => navigate("/dinas")}
                  className="flex-1 min-h-11"
                >
                  Buka Meja Kerja Dinas
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  leftIcon={<BarChart3 className="size-4" />}
                  onClick={() => navigate("/dinas/catatan")}
                  className="flex-1 min-h-11"
                >
                  Papan Kinerja
                </Button>
              </>
            ) : (
              <Link
                to="/peta"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-fg min-h-11 px-4 text-sm font-head font-semibold hover:bg-surface-2 transition"
              >
                <MapPin className="size-4 text-brand shrink-0" aria-hidden="true" />
                <span>Pantau Peta Laporan</span>
              </Link>
            )}
            <Button
              variant="secondary"
              size="md"
              leftIcon={<LogOut className="size-4" />}
              onClick={requestLogoutConfirm}
              className="flex-1 min-h-11"
            >
              Keluar dari Akun
            </Button>
          </div>
        </Card>

        {/* Antrean Prioritas & Ulasan untuk Petugas Dinas */}
        {!adalahWarga && (
          <>
            <Card density="none" className="p-5 md:p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-head font-bold text-lg text-fg">
                    Antrean Prioritas Instansi
                  </h2>
                  <p className="font-sans text-xs text-fg-muted">
                    Tiket teratas yang otomatis diarahkan GPS ke wilayah tugasmu.
                  </p>
                </div>
                <Link
                  to="/dinas"
                  className="font-head font-semibold text-xs text-brand hover:underline shrink-0"
                >
                  Semua Antrean
                </Link>
              </div>

              {dinasLoading ? (
                <div className="flex flex-col gap-2.5">
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              ) : dinasTickets.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 p-6 text-center flex flex-col items-center gap-2">
                  <img
                    src="/mascots/bero-pose1.webp"
                    alt="Bero"
                    width={60}
                    height={60}
                    className="size-[60px] object-contain"
                  />
                  <p className="font-head font-semibold text-sm text-fg">
                    Antrean wilayahmu sedang bersih!
                  </p>
                  <p className="font-sans text-xs text-fg-muted max-w-xs">
                    Belum ada tiket aktif yang menunggu tindak lanjut untuk instansi ini.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-line border border-line rounded-2xl overflow-hidden bg-surface">
                  {dinasTickets.map((ticket) => {
                    const badge = getStatusBadge(ticket.status);
                    return (
                      <li key={ticket.id}>
                        <Link
                          to={`/tiket/${ticket.id}`}
                          className="p-4 flex items-center justify-between gap-3 hover:bg-surface-2/60 transition"
                        >
                          <div className="min-w-0 flex-1 flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={badge.variant} size="sm">
                                {badge.label}
                              </Badge>
                              <span className="font-mono text-[11px] text-fg-muted">
                                {ticket.code}
                              </span>
                            </div>
                            <p className="font-head font-semibold text-sm text-fg truncate">
                              {ticket.title}
                            </p>
                            <p className="font-sans text-xs text-fg-muted">
                              {ticket.categoryLabel || "Laporan Publik"} ·{" "}
                              {formatRelativeWib(ticket.syncedAt)}
                            </p>
                          </div>
                          <ChevronRight
                            className="size-4 text-fg-muted shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <Card density="none" className="p-5 md:p-6 flex flex-col gap-3">
              <h2 className="font-head font-bold text-lg text-fg">
                Ulasan Warga Terbaru
              </h2>
              {!dinasCard || dinasCard.recentRatings.length === 0 ? (
                <p className="font-sans text-xs text-fg-muted">
                  Belum ada ulasan warga untuk instansi ini. Ulasan muncul setelah laporan tuntas dinilai pelapor.
                </p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {dinasCard.recentRatings.map((rating) => (
                    <li
                      key={rating.id}
                      className="rounded-xl border border-line bg-surface-2/50 p-3.5 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-bold text-amber-600">
                          {"★".repeat(Math.max(1, Math.min(5, rating.stars)))}
                        </span>
                        <span className="font-mono text-[11px] text-fg-muted">
                          {rating.citizenAlias} · {rating.ticketCode}
                        </span>
                      </div>
                      <p className="font-sans text-xs text-fg leading-relaxed">
                        “{rating.comment}”
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}

        {/* Riwayat Aktivitas Warga */}
        {adalahWarga && (
          <Card density="none" className="p-5 md:p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-head font-bold text-lg text-fg">
                Riwayat Aktivitas Saya
              </h2>
              <p className="font-sans text-xs text-fg-muted">
                Pantau semua laporan yang pernah kamu buat, dukung, konfirmasi, atau bantah.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Kategori riwayat aktivitas"
              className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1"
            >
              {tabs.map((tab) => {
                const active = activityTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActivityTab(tab.key)}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 min-h-10 text-xs font-head font-semibold whitespace-nowrap shrink-0 transition cursor-pointer",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                      active
                        ? "bg-brand text-brand-fg shadow-card"
                        : "border border-line bg-surface-2 text-fg-muted hover:text-fg",
                    ].join(" ")}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={[
                        "font-mono text-[11px] px-1.5 py-0.5 rounded-full tabular-nums",
                        active ? "bg-white/20 text-brand-fg" : "bg-surface text-fg",
                      ].join(" ")}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {activityLoading ? (
              <div className="flex flex-col gap-3" aria-busy="true" aria-label="Memuat riwayat aktivitas">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : activityTab === "reported" ? (
              activity.reported.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 p-6 text-center flex flex-col items-center gap-2.5">
                  <img
                    src="/mascots/pipit-pose2.webp"
                    alt="Pipit"
                    width={60}
                    height={60}
                    className="size-[60px] object-contain"
                  />
                  <p className="font-head font-semibold text-sm text-fg">
                    Belum ada laporan yang kamu buat
                  </p>
                  <p className="font-sans text-xs text-fg-muted max-w-xs">
                    Temukan jalan berlubang, lampu PJU mati, atau drainase mampet di sekitarmu? Foto langsung bareng Pipit!
                  </p>
                  <Link
                    to="/lapor"
                    className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-brand text-brand-fg px-4 min-h-10 text-xs font-head font-semibold hover:brightness-110 transition"
                  >
                    <Camera className="size-3.5" aria-hidden="true" />
                    <span>Buat Laporan Sekarang</span>
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-line border border-line rounded-2xl overflow-hidden bg-surface">
                  {activity.reported.map((ticket) => {
                    const badge = getStatusBadge(ticket.status);
                    return (
                      <li key={ticket.id}>
                        <Link
                          to={`/tiket/${ticket.id}`}
                          className="p-4 flex items-center justify-between gap-3 hover:bg-surface-2/60 transition"
                        >
                          <div className="min-w-0 flex-1 flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={badge.variant} size="sm">
                                {badge.label}
                              </Badge>
                              <span className="font-mono text-[11px] text-fg-muted">
                                {ticket.code}
                              </span>
                            </div>
                            <p className="font-head font-semibold text-sm text-fg truncate">
                              {ticket.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 font-sans text-xs text-fg-muted">
                              <span className="inline-flex items-center gap-1">
                                <FileText className="size-3 text-brand" aria-hidden="true" />
                                {ticket.departmentLabel}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="size-3" aria-hidden="true" />
                                {formatRelativeWib(ticket.updatedAt || ticket.createdAt)}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="size-4 text-fg-muted shrink-0" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : activityTab === "supported" ? (
              activity.supported.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 p-6 text-center flex flex-col items-center gap-2.5">
                  <img
                    src="/mascots/pipit-pose2.webp"
                    alt="Pipit"
                    width={60}
                    height={60}
                    className="size-[60px] object-contain"
                  />
                  <p className="font-head font-semibold text-sm text-fg">
                    Belum ada laporan yang kamu dukung
                  </p>
                  <p className="font-sans text-xs text-fg-muted max-w-xs">
                    Dukunganmu membantu laporan warga sekitar mendapat prioritas tenggat lebih cepat dari dinas.
                  </p>
                  <Link
                    to="/"
                    className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface text-fg px-4 min-h-10 text-xs font-head font-semibold hover:bg-surface-2 transition"
                  >
                    <ThumbsUp className="size-3.5 text-brand" aria-hidden="true" />
                    <span>Lihat Laporan Sekitar</span>
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-line border border-line rounded-2xl overflow-hidden bg-surface">
                  {activity.supported.map((row) => {
                    const badge = getStatusBadge(row.ticket.status);
                    return (
                      <li key={row.id}>
                        <Link
                          to={`/tiket/${row.ticket.id}`}
                          className="p-4 flex items-center justify-between gap-3 hover:bg-surface-2/60 transition"
                        >
                          <div className="min-w-0 flex-1 flex flex-col gap-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={badge.variant} size="sm">
                                {badge.label}
                              </Badge>
                              <span className="font-sans text-[11px] text-fg-muted">
                                Didukung {formatRelativeWib(row.supportedAt)}
                              </span>
                            </div>
                            <p className="font-head font-semibold text-sm text-fg truncate">
                              {row.ticket.title}
                            </p>
                            <p className="font-sans text-xs text-fg-muted truncate">
                              {row.ticket.departmentLabel} · {row.ticket.code}
                            </p>
                          </div>
                          <ChevronRight className="size-4 text-fg-muted shrink-0" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : activity.validations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 p-6 text-center flex flex-col items-center gap-2.5">
                <img
                  src="/mascots/pipit.webp"
                  alt="Pipit"
                  width={56}
                  height={56}
                  className="size-14 object-contain"
                />
                <p className="font-head font-semibold text-sm text-fg">
                  Belum ada riwayat uji publik atau bantahan
                </p>
                <p className="font-sans text-xs text-fg-muted max-w-xs">
                  Bantu cek foto perbaikan dinas di lapangan agar tidak ada klaim selesai palsu sekaligus menaikkan Skor Kepercayaanmu.
                </p>
                <Link
                  to="/?filter=uji-publik"
                  className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-brand text-brand-fg px-4 min-h-10 text-xs font-head font-semibold hover:brightness-110 transition"
                >
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  <span>Buka Antrean Uji Publik</span>
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-line border border-line rounded-2xl overflow-hidden bg-surface">
                {activity.validations.map((row) => {
                  const isDispute = row.type === "DISPUTE_FALSE";
                  const badge = getStatusBadge(row.ticket.status);
                  return (
                    <li key={row.id}>
                      <Link
                        to={`/tiket/${row.ticket.id}`}
                        className="p-4 flex items-center justify-between gap-3 hover:bg-surface-2/60 transition"
                      >
                        <div className="min-w-0 flex-1 flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={[
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-head font-semibold",
                                isDispute
                                  ? "bg-red-100 text-red-800"
                                  : "bg-green-100 text-green-800",
                              ].join(" ")}
                            >
                              {isDispute ? (
                                <ShieldAlert className="size-3" aria-hidden="true" />
                              ) : (
                                <CheckCircle2 className="size-3" aria-hidden="true" />
                              )}
                              {isDispute ? "Bantahan Klaim Palsu" : "Konfirmasi Sudah Beres"}
                            </span>
                            <Badge variant={badge.variant} size="sm">
                              {badge.label}
                            </Badge>
                          </div>
                          <p className="font-head font-semibold text-sm text-fg truncate">
                            {row.ticket.title}
                          </p>
                          <p className="font-sans text-xs text-fg-muted">
                            {row.ticket.departmentLabel} · Putaran #{row.validationRound} ·{" "}
                            {formatRelativeWib(row.createdAt)}
                          </p>
                        </div>
                        <ChevronRight className="size-4 text-fg-muted shrink-0" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        )}
      </main>

      <BottomNavbar activeTab="profil" />
    </div>
  );
}

export default WargaProfilPage;

import { Link, useNavigate } from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  FileEdit,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import {
  BottomNavbar,
  Header,
  TopNavbar,
} from "../../components/layout/index.ts";
import { Badge, Button, Card, ProfilSkeleton } from "../../components/ui/index.js";
import { loadLaporDraft } from "../../utils/laporDraft.ts";

const TINGKAT_KEPERCAYAAN = [
  {
    skor: "0.5",
    judul: "Akun Baru",
    penjelasan: "Sudah bisa melapor kerusakan, mendukung laporan tetangga, dan memberi konfirmasi selesai.",
  },
  {
    skor: "1.0",
    judul: "Warga Terpercaya",
    penjelasan: "Terbuka setelah riwayat laporan valid. Berhak membantah foto selesai dinas bila di lapangan masih rusak.",
  },
  {
    skor: "2.0",
    judul: "Bobot Maksimal",
    penjelasan: "Suara verifikasi lapangan bernilai lebih kuat sehingga hasil kerja cepat mencapai kuorum warga.",
  },
];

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
        {/* Kiri: Penjelasan Identitas Samaran & Ajakan Masuk */}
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

        {/* Kanan: Pratinjau Kartu Alias & Tangga Skor Kepercayaan */}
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
 * - Jika SUDAH login: menampilkan ringkasan akun aktif pengguna.
 */
export function WargaProfilPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading, isJuryMode, signOut } = useAuth();

  const handleKeluar = async () => {
    await signOut();
    navigate("/");
  };

  if (authLoading) {
    return (
      <div className="min-h-dvh bg-bg text-fg flex flex-col pb-24 md:pb-12">
        <div className="hidden md:contents">
          <TopNavbar />
        </div>
        <div className="contents md:hidden">
          <Header />
        </div>
        <ProfilSkeleton />
        <BottomNavbar activeTab="profil" />
      </div>
    );
  }

  // Kondisi 1: Pengunjung belum login -> tampilkan halaman ajakan buat akun
  if (!user) {
    return (
      <div className="min-h-dvh bg-bg text-fg flex flex-col pb-24 md:pb-12">
        <div className="hidden md:contents">
          <TopNavbar />
        </div>
        <div className="contents md:hidden">
          <Header />
        </div>
        <ProfilTamu />
        <BottomNavbar activeTab="profil" />
      </div>
    );
  }

  // Kondisi 2: Pengguna sudah login -> tampilkan ringkasan profil akun aktif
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

  return (
    <div className="min-h-dvh bg-bg text-fg flex flex-col pb-24 md:pb-12">
      <div className="hidden md:contents">
        <TopNavbar />
      </div>
      <div className="contents md:hidden">
        <Header />
      </div>

      <main className="max-w-2xl w-full mx-auto px-4 md:px-6 py-6 md:py-10 flex flex-col gap-5">
        <Card density="none" className="p-5 md:p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3.5">
            <img
              src={adalahWarga ? "/mascots/pipit.webp" : "/mascots/bero.webp"}
              alt={adalahWarga ? "Pipit, maskot warga" : "Bero, maskot dinas"}
              width={52}
              height={52}
              className="size-[52px] rounded-full border border-line bg-surface-2 object-contain p-0.5 shrink-0 shadow-card"
            />
            <div className="min-w-0">
              <h1 className="font-head font-bold text-xl text-fg truncate">
                {user.aliasName}
              </h1>
              <p className="font-sans text-sm text-fg-muted">
                {adalahWarga
                  ? "Akun Warga Pelapor & Validator"
                  : user.departmentName || "Petugas Instansi Mitra"}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-surface-2 border border-line p-3.5 flex items-start gap-2.5">
            <ShieldCheck
              className="size-4 text-brand mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <p className="font-sans text-xs leading-relaxed text-fg-muted">
              Nama asli dan emailmu tidak pernah tampil di peta maupun dinas.
              Publik hanya melihat alias{" "}
              <strong className="text-fg">{user.aliasName}</strong>.
            </p>
          </div>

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

                {/* Tangga Manfaat Skor Kepercayaan (Mobile-first stack -> 3 kolom di tablet+) */}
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
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate("/dinas")}
                className="flex-1 min-h-11"
              >
                Buka Meja Kerja Dinas
              </Button>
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
              onClick={handleKeluar}
              className="flex-1 min-h-11"
            >
              Keluar dari Akun
            </Button>
          </div>
        </Card>
      </main>

      <BottomNavbar activeTab="profil" />
    </div>
  );
}

export default WargaProfilPage;

import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  FileEdit,
  LogIn,
  LogOut,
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
import { Badge, Button, Card } from "../../components/ui/index.js";
import { loadLaporDraft } from "../../utils/laporDraft.ts";

/**
 * Daftar manfaat membuat akun warga yang dijelaskan dengan bahasa sederhana.
 */
interface ManfaatAkun {
  judul: string;
  penjelasan: string;
}

const MANFAAT_AKUN: ManfaatAkun[] = [
  {
    judul: "Nama Samaran",
    penjelasan:
      "Identitas aslimu tetap aman. Publik dan dinas hanya melihat alias acak buatan sistem.",
  },
  {
    judul: "Buka Peta & Kirim Laporan",
    penjelasan:
      "Akses penuh peta kerusakan Surabaya–Sidoarjo, foto langsung di lokasi, dan simpan draf otomatis.",
  },
  {
    judul: "Ikut Cek & Nilai Kinerja Dinas",
    penjelasan:
      "Bantu pastikan perbaikan di lingkunganmu benar-benar selesai dan beri ulasan bintang.",
  },
];

/**
 * Tampilan halaman Profil khusus pengguna yang BELUM login.
 *
 * Halaman ini berdiri sendiri di /profil (tidak melempar langsung ke /login)
 * dan mengajak pengunjung membuat akun warga terlebih dahulu.
 */
function ProfilTamu() {
  return (
    <main className="max-w-3xl w-full mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-6">
      {/* Kartu ajakan utama membuat akun */}
      <Card density="none" className="p-6 md:p-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="size-16 rounded-2xl bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <User className="size-8" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <Badge variant="neutral" size="sm" icon={null} className="self-start">
              Mode Pengunjung (Belum Punya Akun)
            </Badge>
            <h1 className="font-head font-bold text-2xl md:text-3xl text-fg tracking-tight">
              Buat Akun Warga Dulu untuk Mulai Mengawal Lingkunganmu
            </h1>
            <p className="font-sans text-sm md:text-base text-fg-muted leading-relaxed">
              Pendaftaran gratis dan cepat. Setelah punya akun, profil wargamu
              otomatis aktif lengkap dengan nama samaran dan skor kepercayaan.
            </p>
          </div>
        </div>

        {/* Tombol utama daftar akun & tombol masuk */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to="/login?mode=register"
            state={{ initialMode: "register", from: "/" }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-12 px-6 text-base font-head font-semibold shadow-elevated hover:brightness-110 active:brightness-95 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <UserPlus className="size-5 shrink-0" aria-hidden="true" />
            <span>Buat Akun Warga Sekarang</span>
          </Link>

          <Link
            to="/login"
            state={{ initialMode: "login", from: "/" }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-fg min-h-12 px-6 text-base font-head font-semibold hover:bg-surface-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <LogIn className="size-5 text-brand shrink-0" aria-hidden="true" />
            <span>Sudah Punya Akun? Masuk</span>
          </Link>
        </div>

        <p className="text-center font-sans text-xs text-fg-muted">
          Kamu petugas instansi pemerintah?{" "}
          <Link
            to="/aktivasi-mitra"
            className="font-semibold text-brand hover:underline"
          >
            Aktifkan akun dinas dengan kode undangan
          </Link>
        </p>
      </Card>

      {/* 3 Manfaat membuat akun warga */}
      <section aria-label="Manfaat membuat akun warga" className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {MANFAAT_AKUN.map((item) => (
          <Card key={item.judul} density="none" className="p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-fg">
              <CheckCircle2
                className="size-4 text-brand shrink-0"
                aria-hidden="true"
              />
              <h2 className="font-head font-semibold text-sm">{item.judul}</h2>
            </div>
            <p className="font-sans text-xs leading-relaxed text-fg-muted">
              {item.penjelasan}
            </p>
          </Card>
        ))}
      </section>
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
      <div className="min-h-screen bg-bg text-fg flex flex-col pb-24 md:pb-12">
        <div className="hidden md:block">
          <TopNavbar />
        </div>
        <div className="md:hidden">
          <Header />
        </div>
        <main className="max-w-3xl w-full mx-auto px-4 py-12 flex items-center justify-center">
          <div className="h-8 w-8 rounded-full border-2 border-line border-t-brand animate-spin" />
        </main>
        <BottomNavbar activeTab="profil" />
      </div>
    );
  }

  // Kondisi 1: Pengunjung belum login -> tampilkan halaman ajakan buat akun
  if (!user) {
    return (
      <div className="min-h-screen bg-bg text-fg flex flex-col pb-24 md:pb-12">
        <div className="hidden md:block">
          <TopNavbar />
        </div>
        <div className="md:hidden">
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
    <div className="min-h-screen bg-bg text-fg flex flex-col pb-24 md:pb-12">
      <div className="hidden md:block">
        <TopNavbar />
      </div>
      <div className="md:hidden">
        <Header />
      </div>

      <main className="max-w-2xl w-full mx-auto px-4 md:px-6 py-8 md:py-10 flex flex-col gap-5">
        <Card density="none" className="p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3.5 border-b border-line pb-4">
            <span className="size-12 rounded-full bg-brand text-brand-fg flex items-center justify-center shrink-0">
              <User className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="font-mono font-bold text-lg text-fg truncate">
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
              <div className="rounded-xl border border-line bg-surface p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-head font-semibold text-sm text-fg inline-flex items-center gap-1.5">
                    <Sparkles className="size-4 text-brand" aria-hidden="true" />
                    Skor Kepercayaan
                  </span>
                  <span className="font-mono font-bold text-base text-brand tabular-nums">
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
                    className="h-full rounded-full bg-brand transition-all"
                    style={{ width: `${persenSkor}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                  <span className="block font-sans text-xs text-fg-muted">
                    Laporan Aktif
                  </span>
                  <span className="font-mono font-bold text-lg text-fg tabular-nums">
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

              {adaDrafTersimpan && (
                <div className="rounded-xl border border-brand/30 bg-brand-soft/60 p-4 flex items-center justify-between gap-3">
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
                  >
                    Lanjutkan
                  </Button>
                </div>
              )}
            </>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-line">
            {!adalahWarga && (
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate("/dinas")}
                className="flex-1"
              >
                Buka Meja Kerja Dinas
              </Button>
            )}
            <Button
              variant="secondary"
              size="md"
              leftIcon={<LogOut className="size-4" />}
              onClick={handleKeluar}
              className="flex-1"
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

import { Link } from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  Lock,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import {
  BottomNavbar,
  Header,
  TopNavbar,
} from "../../components/layout/index.ts";
import { Card } from "../../components/ui/index.js";

/**
 * Daftar syarat singkat yang dijelaskan kepada pengunjung sebelum melapor.
 */
const ALASAN_PERLU_MASUK: string[] = [
  "Mencegah laporan palsu atau spam agar petugas fokus ke kerusakan nyata.",
  "Kamu bisa memantau progres perbaikan dan menerima kabar saat dinas selesai.",
  "Skor kepercayaan akunmu bertambah setiap kali laporan atau cek lapanganmu terbukti benar.",
];

/**
 * Tampilan halaman Lapor (/lapor) khusus pengguna yang BELUM login.
 *
 * Memberi arahan jelas agar pengguna masuk terlebih dahulu sebelum
 * membuka kamera dan mengirim laporan kerusakan.
 */
export function LaporPerluMasuk() {
  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col pb-24 md:pb-12">
      <div className="hidden md:block">
        <TopNavbar />
      </div>
      <div className="md:hidden">
        <Header />
      </div>

      <main className="max-w-2xl w-full mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-5">
        <Card density="none" className="p-6 md:p-8 flex flex-col gap-5">
          {/* Ikon dan pesan perintah login */}
          <div className="flex flex-col items-start gap-3">
            <span className="size-12 rounded-2xl bg-brand-soft text-brand flex items-center justify-center">
              <Camera className="size-6" aria-hidden="true" />
            </span>

            <div className="flex flex-col gap-1.5">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
                Akses Pelaporan Warga
              </p>
              <h1 className="font-head font-bold text-2xl md:text-3xl text-fg tracking-tight">
                Masuk Terlebih Dahulu untuk Membuat Laporan
              </h1>
              <p className="font-sans text-sm md:text-base leading-relaxed text-fg-muted">
                Sebelum memotret kerusakan dan mengunci lokasi GPS, silakan
                masuk ke akun wargamu dulu. Setelah masuk, kamu akan langsung
                diarahkan kembali ke halaman ini.
              </p>
            </div>
          </div>

          {/* Penjelasan singkat kenapa perlu login */}
          <div className="rounded-xl border border-line bg-surface-2 p-4 flex flex-col gap-2.5">
            <p className="font-head font-semibold text-sm text-fg">
              Kenapa perlu masuk sebelum melapor?
            </p>
            <ul className="flex flex-col gap-2">
              {ALASAN_PERLU_MASUK.map((alasan) => (
                <li
                  key={alasan}
                  className="flex items-start gap-2.5 font-sans text-sm leading-relaxed text-fg-muted"
                >
                  <CheckCircle2
                    className="size-4 text-brand shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{alasan}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Tombol aksi utama: Masuk atau Buat Akun */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              to="/login"
              state={{ from: "/lapor", initialMode: "login" }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-12 px-5 text-base font-head font-semibold shadow-elevated hover:brightness-110 active:brightness-95 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <Lock className="size-4 shrink-0" aria-hidden="true" />
              <span>Masuk untuk Melapor</span>
            </Link>

            <Link
              to="/profil"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-fg min-h-12 px-5 text-base font-head font-semibold hover:bg-surface-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <UserPlus className="size-4 text-brand shrink-0" aria-hidden="true" />
              <span>Belum Punya Akun?</span>
            </Link>
          </div>
        </Card>

        {/* Jaminan kerahasiaan identitas pelapor */}
        <Card className="bg-brand-soft/45 border-brand/30">
          <div className="flex items-start gap-3 text-sm text-fg">
            <ShieldCheck
              className="size-5 text-brand shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Tenang, nama asli dan emailmu tidak pernah tampil di peta maupun
              ke petugas dinas. Laporanmu memakai nama samaran otomatis seperti{" "}
              <code className="font-mono text-xs font-semibold bg-surface px-1.5 py-0.5 rounded">
                Warga-Delta-402
              </code>
              .
            </p>
          </div>
        </Card>
      </main>

      <BottomNavbar activeTab="lapor" />
    </div>
  );
}

export default LaporPerluMasuk;

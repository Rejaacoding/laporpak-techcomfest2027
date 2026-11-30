import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  FileBarChart2,
  MapPin,
  Scale,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge, Card } from "../../components/ui/index.js";
import { CATEGORIES } from "../../constants/designTokens.js";

/**
 * Struktur data sederhana untuk 1 langkah cara kerja LaporPAK!.
 */
interface LangkahKerja {
  nomor: string;
  judul: string;
  deskripsi: string;
  ikon: LucideIcon;
}

/**
 * Struktur data untuk poin jaminan privasi & keamanan warga.
 */
interface PoinKeamanan {
  judul: string;
  deskripsi: string;
}

/**
 * Struktur data untuk ringkasan fakta layanan pada bagian atas beranda.
 */
interface FaktaLayanan {
  angka: string;
  label: string;
}

const FAKTA_LAYANAN: FaktaLayanan[] = [
  { angka: "24 Jam", label: "Batas respon darurat" },
  { angka: "4 Dinas", label: "Terhubung langsung" },
  { angka: "100%", label: "Nama asli dirahasiakan" },
];

const LANGKAH_KERJA: LangkahKerja[] = [
  {
    nomor: "01",
    judul: "Foto Langsung di Lokasi",
    deskripsi:
      "Ambil foto kerusakan lewat kamera langsung di tempat kejadian. Lokasi GPS otomatis terkunci agar petugas tahu titik pastinya.",
    ikon: Camera,
  },
  {
    nomor: "02",
    judul: "Dinas Bekerja Sesuai Tenggat",
    deskripsi:
      "Laporan langsung diteruskan ke dinas terkait dengan hitung mundur waktu kerja (24 jam untuk darurat, 72 jam menengah, 7 hari standar).",
    ikon: Clock,
  },
  {
    nomor: "03",
    judul: "Warga Sekitar Cek Hasilnya",
    deskripsi:
      "Saat dinas mengunggah foto selesai, warga di sekitar lokasi bisa memastikan perbaikannya benar-benar beres atau membantah jika belum rapi.",
    ikon: Scale,
  },
  {
    nomor: "04",
    judul: "Catatan Kinerja Dinas Terbuka",
    deskripsi:
      "Ketepatan waktu dan ulasan warga dirangkum terbuka agar publik dapat memantau dinas mana yang cepat dan bertanggung jawab.",
    ikon: FileBarChart2,
  },
];

const POIN_KEAMANAN: PoinKeamanan[] = [
  {
    judul: "Identitas Disamarkan Otomatis",
    deskripsi:
      "Nama asli dan emailmu tidak pernah tampil di publik maupun ke dinas. Sistem otomatis memberi nama samaran seperti Warga-Delta-402.",
  },
  {
    judul: "Alamat Rumah Tetap Aman",
    deskripsi:
      "Titik koordinat yang tampil ke publik dibulatkan sekitar 11 meter dan data bawaan kamera dihapus otomatis saat foto diambil.",
  },
  {
    judul: "Riwayat Tidak Bisa Dimanipulasi",
    deskripsi:
      "Setiap perubahan status laporan dan foto perbaikan dicatat berurutan dengan segel digital sehingga tidak bisa dihapus diam-diam.",
  },
];

/**
 * Halaman Beranda khusus pengunjung yang BELUM login.
 * Hero panoramic Surabaya–Sidoarjo dengan efek cahaya hangat,
 * teks & CTA di tengah, maskot Pipit (kiri) & Bero (kanan), dan kartu statistik.
 */
export function BerandaTamu() {
  return (
    <div className="w-full flex flex-col">
      {/* 1. Hero Panoramic: Skyline Surabaya–Sidoarjo + Cahaya Hangat + Maskot Kiri/Kanan */}
      <section
        aria-label="Pengenalan LaporPAK!"
        className="relative w-full overflow-hidden border-b border-line bg-[#FFFBF5]"
      >
        {/* Background Ilustrasi Landmark Surabaya (Suramadu, Tugu Pahlawan, Sura-Baya) & Sidoarjo (Jayandaru, Candi Pari, Delta) */}
        <img
          src="/mascots/skyline-sby-sda.svg"
          alt=""
          aria-hidden="true"
          decoding="async"
          className="pointer-events-none select-none absolute inset-x-0 bottom-0 w-full h-full object-cover object-bottom opacity-95"
        />

        {/* Layer Cahaya Hangat & Radial Veil agar teks pusat tetap tajam terbaca */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 72% 64% at 50% 36%, rgba(255, 251, 245, 0.92) 0%, rgba(254, 246, 232, 0.76) 50%, rgba(255, 251, 245, 0.10) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[min(92vw,760px)] h-64 rounded-full blur-3xl opacity-55"
          style={{
            background:
              "radial-gradient(circle, rgba(253, 224, 71, 0.42) 0%, rgba(251, 191, 36, 0.16) 55%, rgba(255, 251, 245, 0) 100%)",
          }}
        />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 pt-8 md:pt-14 pb-6 md:pb-10">
          {/* Maskot Kiri (Pipit) — Desktop/Tablet berdiri di pojok kiri bawah */}
          <div className="hidden md:flex flex-col items-center pointer-events-none select-none absolute left-3 lg:left-6 bottom-0 z-10 w-36 lg:w-48 xl:w-52">
            <img
              src="/mascots/pipit.webp"
              alt="Ilustrasi Pipit, maskot warga pelapor dan pengawas uji publik"
              width={208}
              height={208}
              decoding="async"
              className="w-full h-auto object-contain drop-shadow-[0_10px_18px_rgba(24,43,58,0.14)]"
            />
            <span className="-mt-2 mb-2 rounded-full border border-line bg-surface/95 px-2.5 py-0.5 font-head text-[11px] font-semibold text-fg shadow-card">
              Pipit · Warga
            </span>
          </div>

          {/* Maskot Kanan (Bero) — Desktop/Tablet berdiri di pojok kanan bawah */}
          <div className="hidden md:flex flex-col items-center pointer-events-none select-none absolute right-3 lg:right-6 bottom-0 z-10 w-36 lg:w-48 xl:w-52">
            <img
              src="/mascots/bero.webp"
              alt="Ilustrasi Bero, maskot petugas dinas penindak laporan"
              width={208}
              height={208}
              decoding="async"
              className="w-full h-auto object-contain drop-shadow-[0_10px_18px_rgba(24,43,58,0.14)]"
            />
            <span className="-mt-2 mb-2 rounded-full border border-line bg-surface/95 px-2.5 py-0.5 font-head text-[11px] font-semibold text-fg shadow-card">
              Bero · Dinas
            </span>
          </div>

          {/* Konten Tengah: Badge Wilayah, Headline, Deskripsi, CTA & Statistik */}
          <div className="max-w-2xl mx-auto flex flex-col items-center text-center gap-4 md:gap-5 relative z-20">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/95 px-3.5 py-1.5 text-xs font-head font-semibold text-brand shadow-card">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Wilayah Layanan Kota Surabaya &amp; Kab. Sidoarjo</span>
            </div>

            <h1 className="font-head font-bold text-3xl sm:text-4xl md:text-[42px] md:leading-[1.14] tracking-tight text-fg">
              Laporkan Fasilitas Rusak, Awasi Tenggat Dinasnya Sampai Beres.
            </h1>

            <p className="font-sans text-base md:text-lg leading-relaxed text-fg-muted max-w-xl">
              <strong className="font-semibold text-fg">LaporPAK!</strong> adalah
              platform pengaduan fasilitas publik dua arah. Warga memotret
              kerusakan di lokasi, lalu ikut memantau tenggat kerja dinas
              hingga perbaikan tuntas di lapangan.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto pt-1">
              <Link
                to="/login?mode=register"
                state={{ initialMode: "register", from: "/" }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-12 px-6 text-base font-head font-semibold shadow-elevated hover:brightness-110 active:brightness-95 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <UserPlus className="size-5 shrink-0" aria-hidden="true" />
                <span>Buat Akun Warga</span>
              </Link>

              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface/95 text-fg min-h-12 px-6 text-base font-head font-semibold shadow-card hover:bg-surface-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <span>Sudah Punya Akun? Masuk</span>
                <ArrowRight className="size-4 shrink-0 text-brand" aria-hidden="true" />
              </Link>
            </div>

            {/* Mobile Mascot Pairing (Kiri & Kanan tanpa menimpa teks) */}
            <div className="md:hidden w-full flex items-end justify-between px-2 pt-2 pointer-events-none select-none">
              <div className="flex flex-col items-center w-28 sm:w-32">
                <img
                  src="/mascots/pipit.webp"
                  alt="Ilustrasi Pipit, maskot warga pelapor"
                  width={128}
                  height={128}
                  decoding="async"
                  className="w-full h-auto object-contain drop-shadow-[0_6px_12px_rgba(24,43,58,0.14)]"
                />
                <span className="-mt-1.5 rounded-full border border-line bg-surface/95 px-2 py-0.5 font-head text-[10px] font-semibold text-fg shadow-card">
                  Pipit · Warga
                </span>
              </div>
              <div className="flex flex-col items-center w-28 sm:w-32">
                <img
                  src="/mascots/bero.webp"
                  alt="Ilustrasi Bero, maskot petugas dinas"
                  width={128}
                  height={128}
                  decoding="async"
                  className="w-full h-auto object-contain drop-shadow-[0_6px_12px_rgba(24,43,58,0.14)]"
                />
                <span className="-mt-1.5 rounded-full border border-line bg-surface/95 px-2 py-0.5 font-head text-[10px] font-semibold text-fg shadow-card">
                  Bero · Dinas
                </span>
              </div>
            </div>

            {/* Kartu 3 Statistik Layanan di bawah CTA */}
            <div className="w-full md:max-w-md lg:max-w-lg mt-1 md:mt-4 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface/95 backdrop-blur-sm px-2 py-3.5 shadow-elevated">
              {FAKTA_LAYANAN.map((fakta) => (
                <div
                  key={fakta.label}
                  className="px-2 sm:px-3 flex flex-col items-center text-center gap-0.5"
                >
                  <span className="font-mono font-bold text-base sm:text-xl text-brand tabular-nums">
                    {fakta.angka}
                  </span>
                  <span className="font-sans text-[11px] sm:text-xs leading-snug text-fg-muted">
                    {fakta.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 pt-10 md:pt-14 flex flex-col gap-12 md:gap-16">
        {/* 2. Cara Kerja LaporPAK! dalam 4 langkah mudah dipahami */}
        <section aria-labelledby="judul-cara-kerja" className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
              Alur Pengawasan Dua Arah
            </p>
            <h2
              id="judul-cara-kerja"
              className="font-head font-bold text-2xl md:text-3xl text-fg tracking-tight"
            >
              Cara Kerja LaporPAK! dari Laporan sampai Tuntas
            </h2>
            <p className="font-sans text-sm md:text-base text-fg-muted leading-relaxed">
              Laporan tidak berhenti di kotak masuk. Setiap tahap punya batas
              waktu dan verifikasi bersama di lokasi kejadian.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {LANGKAH_KERJA.map((langkah) => {
              const IkonLangkah = langkah.ikon;
              return (
                <Card
                  key={langkah.nomor}
                  density="none"
                  className="p-5 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="size-10 rounded-xl bg-brand-soft text-brand flex items-center justify-center shrink-0">
                      <IkonLangkah className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-sm font-bold text-fg-muted tabular-nums">
                      {langkah.nomor}
                    </span>
                  </div>

                  <h3 className="font-head font-semibold text-base text-fg">
                    {langkah.judul}
                  </h3>

                  <p className="font-sans text-sm leading-relaxed text-fg-muted">
                    {langkah.deskripsi}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* 3. Bukti Sebelum-Sesudah & Jenis Fasilitas yang Bisa Dilaporkan */}
        <section
          aria-labelledby="judul-kategori-masalah"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Sisi Kiri: Contoh perbandingan foto nyata sebelum & sesudah */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-brand">
                Transparansi Bukti Lapangan
              </p>
              <h2
                id="judul-kategori-masalah"
                className="font-head font-bold text-2xl text-fg tracking-tight"
              >
                Foto Sebelum &amp; Sesudah Dicek Bersama
              </h2>
              <p className="font-sans text-sm md:text-base text-fg-muted leading-relaxed">
                Dinas wajib mengunggah foto kondisi terbaru langsung di lokasi
                perbaikan agar warga bisa membandingkan hasil kerja secara jujur.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-line bg-surface-2">
                <img
                  src="/samples/jalan_berlubang.webp"
                  alt="Contoh kondisi jalan berlubang saat pertama kali dilaporkan warga"
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
                <div className="absolute top-2.5 left-2.5">
                  <Badge status="OPEN" size="sm" />
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 py-2.5">
                  <p className="font-head text-xs font-semibold text-white">
                    Sebelum · Foto Live Warga di Lokasi
                  </p>
                </div>
              </div>

              <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-line bg-surface-2">
                <img
                  src="/samples/jalan_berlubang-fixed.webp"
                  alt="Contoh kondisi jalan setelah diperbaiki dan diverifikasi warga"
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
                <div className="absolute top-2.5 left-2.5">
                  <Badge status="CLOSED" size="sm" />
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 py-2.5">
                  <p className="font-head text-xs font-semibold text-white">
                    Sesudah · Lolos Uji Publik Warga
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sisi Kanan: 8 Kategori kerusakan + tenggat SLA */}
          <Card density="none" className="lg:col-span-5 p-5 md:p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h3 className="font-head font-semibold text-lg text-fg">
                8 Jenis Masalah yang Bisa Dilaporkan
              </h3>
              <p className="font-sans text-sm text-fg-muted">
                Setiap kategori otomatis mendapat tingkat prioritas dan batas
                waktu kerja dinas yang jelas.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {CATEGORIES.map((kategori) => (
                <div
                  key={kategori.code}
                  className="rounded-xl border border-line bg-bg px-3.5 py-3 flex items-center justify-between gap-2"
                >
                  <span className="font-sans font-semibold text-sm text-fg">
                    {kategori.label}
                  </span>
                  <Badge status={kategori.tier} size="sm" icon={null} />
                </div>
              ))}
            </div>
          </Card>
        </section>

        {/* 4. Jaminan Privasi & Keamanan untuk Warga */}
        <section
          aria-labelledby="judul-jaminan-warga"
          className="rounded-2xl border border-line bg-surface-2 p-6 md:p-8 flex flex-col gap-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div className="flex flex-col gap-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-brand font-head font-semibold text-sm">
                <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />
                <span>Aman Melapor Tanpa Takut</span>
              </div>
              <h2
                id="judul-jaminan-warga"
                className="font-head font-bold text-2xl md:text-3xl text-fg tracking-tight"
              >
                Dirancang Melindungi Pelapor dan Menjaga Kejujuran Data
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {POIN_KEAMANAN.map((poin) => (
              <div
                key={poin.judul}
                className="rounded-2xl border border-line bg-surface p-5 flex flex-col gap-2"
              >
                <div className="flex items-center gap-2 text-fg">
                  <CheckCircle2
                    className="size-4 text-brand shrink-0"
                    aria-hidden="true"
                  />
                  <h3 className="font-head font-semibold text-base">
                    {poin.judul}
                  </h3>
                </div>
                <p className="font-sans text-sm leading-relaxed text-fg-muted">
                  {poin.deskripsi}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Penutup Ajakan Bergabung */}
        <section
          aria-label="Mulai menggunakan LaporPAK!"
          className="rounded-2xl border border-brand/30 bg-surface p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-card"
        >
          <div className="flex flex-col gap-1.5 max-w-xl">
            <h2 className="font-head font-bold text-xl md:text-2xl text-fg">
              Siap Ikut Mengawal Fasilitas di Sekitarmu?
            </h2>
            <p className="font-sans text-sm md:text-base text-fg-muted leading-relaxed">
              Masuk atau buat akun warga gratis untuk membuka peta laporan
              sekitar, mengirim laporan kerusakan, dan ikut memvalidasi perbaikan
              dinas.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <Link
              to="/login?mode=register"
              state={{ initialMode: "register", from: "/" }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-12 px-5 text-sm md:text-base font-head font-semibold hover:brightness-110 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <UserPlus className="size-4 shrink-0" aria-hidden="true" />
              <span>Buat Akun Warga</span>
            </Link>

            <Link
              to="/peta"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 text-fg min-h-12 px-5 text-sm md:text-base font-head font-semibold hover:bg-surface transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <MapPin className="size-4 text-brand shrink-0" aria-hidden="true" />
              <span>Lihat Peta Laporan</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

export default BerandaTamu;

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  ChevronRight,
  Eye,
  MapPin,
  MoveHorizontal,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { CATEGORIES } from "../../constants/designTokens.js";
import { getRapor } from "../../services/api.js";
import { mapRaporResponse } from "../../utils/ticketMappers.ts";

interface LangkahAlur {
  judul: string;
  deskripsi: string;
}

interface PoinPrivasi {
  judul: string;
  deskripsi: string;
}

interface FaktaLayanan {
  angka: string;
  label: string;
}

const FAKTA_LAYANAN: FaktaLayanan[] = [
  { angka: "24 Jam", label: "Batas respon darurat" },
  { angka: "8 Dinas", label: "Surabaya & Sidoarjo" },
  { angka: "100%", label: "Nama asli dirahasiakan" },
];

const INSTANSI_MITRA = [
  {
    code: "DPU",
    nama: "Dinas PU Bina Marga",
    tugas: "Jalan ambles, aspal berlubang, trotoar, jembatan, dan drainase tersumbat.",
    respon: "Darurat 24 jam · Standar 7 hari",
  },
  {
    code: "DISHUB",
    nama: "Dinas Perhubungan",
    tugas: "Lampu penerangan jalan padam, kabel menjuntai, rambu, dan marka jalan.",
    respon: "Darurat 24 jam · Menengah 72 jam",
  },
  {
    code: "DLH",
    nama: "Dinas Lingkungan Hidup",
    tugas: "Pohon tumbang menghalangi jalur, sampah liar menumpuk, dan taman publik.",
    respon: "Darurat 24 jam · Menengah 72 jam",
  },
  {
    code: "SATPOLPP",
    nama: "Satpol PP",
    tugas: "Reklame liar berbahaya, bangunan melanggar ruang publik, dan ketertiban.",
    respon: "Menengah 72 jam",
  },
];

const LANGKAH_ALUR: LangkahAlur[] = [
  {
    judul: "Foto langsung di lokasi",
    deskripsi:
      "Buka kamera di tempat kejadian. Koordinat GPS terkunci otomatis supaya dinas tahu titik kerusakannya.",
  },
  {
    judul: "Dinas kejar tenggat",
    deskripsi:
      "Laporan langsung masuk ke instansi terkait dengan hitung mundur: 24 jam darurat, 72 jam menengah, atau 7 hari standar.",
  },
  {
    judul: "Warga sekitar ikut cek",
    deskripsi:
      "Begitu dinas mengunggah foto selesai, warga di sekitar lokasi bisa memastikan hasilnya beres atau membantah.",
  },
  {
    judul: "Kinerja tercatat terbuka",
    deskripsi:
      "Ketepatan waktu dan penilaian warga dirangkum terbuka di halaman Kinerja Dinas supaya semua orang bisa memantau.",
  },
];

const POIN_PRIVASI: PoinPrivasi[] = [
  {
    judul: "Nama asli tidak pernah tampil",
    deskripsi:
      "Publik dan petugas dinas hanya melihat nama samaran acak buatan sistem, misalnya Warga-Delta-402.",
  },
  {
    judul: "Titik sekitar rumah tetap aman",
    deskripsi:
      "Koordinat yang tampil di peta publik dibulatkan sekitar 11 meter dan data bawaan kamera dihapus saat foto diambil.",
  },
  {
    judul: "Riwayat tidak bisa diubah diam-diam",
    deskripsi:
      "Setiap perubahan status laporan dan foto perbaikan dikunci berurutan dengan segel digital anti rekayasa.",
  },
];

const KELOMPOK_TENGGAT: Array<{
  tier: "DARURAT" | "MENENGAH" | "STANDAR";
  label: string;
  waktu: string;
  accentClass: string;
}> = [
  {
    tier: "DARURAT",
    label: "Darurat",
    waktu: "Tenggat 24 jam",
    accentClass: "bg-red-500/20 text-red-200 border border-red-400/35",
  },
  {
    tier: "MENENGAH",
    label: "Menengah",
    waktu: "Tenggat 72 jam",
    accentClass: "bg-amber-400/20 text-amber-200 border border-amber-300/35",
  },
  {
    tier: "STANDAR",
    label: "Standar",
    waktu: "Tenggat 7 hari",
    accentClass: "bg-teal-400/20 text-teal-200 border border-teal-300/35",
  },
];

const SAMPEL_KASUS: Record<string, { before: string; after: string }> = {
  JALAN_AMBLES: {
    before: "/samples/jalan_ambles.webp",
    after: "/samples/jalan_ambles-fixed.webp",
  },
  KABEL_MENJUNTAI: {
    before: "/samples/kabel_menjuntai.webp",
    after: "/samples/kabel_menjuntai-fixed.webp",
  },
  POHON_TUMBANG: {
    before: "/samples/pohon_tumbang.webp",
    after: "/samples/pohon_tumbang-fixed.webp",
  },
  PJU_MATI: {
    before: "/samples/pju_mati.webp",
    after: "/samples/pju_mati-fixed.webp",
  },
  SAMPAH_LIAR: {
    before: "/samples/sampah_liar.webp",
    after: "/samples/sampah_liar-fixed.webp",
  },
  SALURAN_TERSUMBAT: {
    before: "/samples/saluran_tersumbat.webp",
    after: "/samples/saluran_tersumbat-fixed.webp",
  },
  REKLAME_LIAR: {
    before: "/samples/reklame_liar.webp",
    after: "/samples/reklame_liar-fixed.webp",
  },
  JALAN_BERLUBANG: {
    before: "/samples/jalan_berlubang.webp",
    after: "/samples/jalan_berlubang-fixed.webp",
  },
};

/**
 * Progressive scroll-reveal hook (MOTION 2): uses async IntersectionObserver only
 * (zero synchronous getBoundingClientRect forced reflow) and honors prefers-reduced-motion.
 */
function useScrollReveal() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let checkedInitial = false;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (!checkedInitial) {
          checkedInitial = true;
          if (!entry.isIntersecting && entry.boundingClientRect.top > 0) {
            setShown(false);
          } else {
            observer.disconnect();
          }
          return;
        }
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -48px 0px", threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, shown };
}

function RevealBlock({
  children,
  className = "",
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const { ref, shown } = useScrollReveal();
  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={[
        "transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        shown ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}

/**
 * Halaman Beranda pengunjung yang belum login.
 * Dial: ENERGY 2 / RHYTHM 3 / MOTION 2.
 * Mengalir dari Hero panoramic Surabaya & Sidoarjo -> Alur 1 jalur -> Slider bukti interaktif 8 kasus -> Privasi deep-teal -> Penutup & Footer.
 */
export function BerandaTamu() {
  const [comparePos, setComparePos] = useState(52);
  const [selectedCode, setSelectedCode] = useState("JALAN_BERLUBANG");
  const [liveSnapshot, setLiveSnapshot] = useState<{
    totalTickets: number;
    totalResolved: number;
    pendingValidationCount: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    getRapor()
      .then((payload) => {
        if (!active) return;
        const mapped = mapRaporResponse(payload);
        const totalTickets = mapped.departments.reduce((s, d) => s + d.totalTickets, 0);
        const totalResolved = mapped.departments.reduce((s, d) => s + d.totalResolved, 0);
        setLiveSnapshot({
          totalTickets,
          totalResolved,
          pendingValidationCount: mapped.pendingValidationCount,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeCategory =
    CATEGORIES.find((cat) => cat.code === selectedCode) ?? CATEGORIES[7];
  const activeSample =
    SAMPEL_KASUS[activeCategory.code] ?? SAMPEL_KASUS.JALAN_BERLUBANG;
  const activeDeadline =
    KELOMPOK_TENGGAT.find((k) => k.tier === activeCategory.tier)?.waktu ??
    "Tenggat 7 hari";

  return (
    <div className="w-full flex flex-col">
      {/* 1. HERO PANORAMIC: Surabaya & Sidoarjo + Shadow Depth + Pipit (Kiri) & Bero (Kanan) */}
      <section
        aria-label="Pengenalan LaporPAK!"
        className="relative w-full md:min-h-[600px] flex items-center overflow-hidden bg-[#F6EAD7]"
      >
        <img
          src="/mascots/skyline-sby-sda.webp"
          alt=""
          aria-hidden="true"
          width={1120}
          height={630}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="pointer-events-none select-none absolute inset-x-0 bottom-0 w-full h-full object-cover object-bottom"
        />

        {/* Depth langit atas agar menyatu halus dengan tema & memberi ruang navbar transparan */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(255, 251, 245, 0.78) 0%, rgba(255, 251, 245, 0.34) 26%, rgba(246, 234, 215, 0) 56%)", // taste-skill-ignore: top sky gradient fade matching theme surface
          }}
        />

        {/* Scrim halo tengah agar headline tegas sekaligus mempertahankan siluet landmark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 58% at 50% 38%, rgba(255, 251, 245, 0.86) 0%, rgba(254, 246, 232, 0.58) 48%, rgba(255, 251, 245, 0) 84%)", // taste-skill-ignore: neutral warm scrim over skyline for WCAG text contrast
          }}
        />

        {/* Pendar cahaya pagi lembut di atas horizon */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[min(92vw,760px)] h-64 rounded-full blur-3xl opacity-55"
          style={{
            background:
              "radial-gradient(circle, rgba(253, 224, 71, 0.44) 0%, rgba(251, 191, 36, 0.16) 58%, rgba(255, 251, 245, 0) 100%)", // taste-skill-ignore: warm morning sun accent requested by owner
          }}
        />

        {/* Bayangan tepi bawah agar transisi air ke section Alur Kerja terasa menyatu dan berdimensi */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{
            background:
              "linear-gradient(180deg, rgba(28, 25, 23, 0) 0%, rgba(28, 25, 23, 0.05) 38%, rgba(246, 234, 215, 0.78) 82%, #F6EAD7 100%)", // taste-skill-ignore: subtle shoreline ground shadow fading cleanly into section 2
          }}
        />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 pt-24 md:pt-28 pb-10 md:pb-14">
          {/* Maskot Kiri (Pipit) - desktop berdiri di pojok kiri bawah dengan contact shadow */}
          <div className="hidden md:flex flex-col items-center pointer-events-none select-none absolute left-3 lg:left-6 bottom-0 z-10 w-36 lg:w-48 xl:w-52">
            <img
              src="/mascots/pipit.webp"
              alt="Ilustrasi Pipit, maskot warga pelapor dan pengawas uji publik"
              width={208}
              height={208}
              decoding="async"
              className="animate-lapor-float relative z-10 w-full h-auto object-contain drop-shadow-[0_12px_18px_rgba(28,25,23,0.16)]"
            />
            <span
              aria-hidden="true"
              className="-mt-4 w-28 lg:w-36 h-4 rounded-full bg-fg/20 blur-md"
            />
            <span className="-mt-1 mb-2.5 relative z-10 rounded-full border border-line/70 bg-surface/95 shadow-card px-2.5 py-0.5 font-head text-[11px] font-semibold text-fg">
              Pipit · Warga
            </span>
          </div>

          {/* Maskot Kanan (Bero) - desktop berdiri di pojok kanan bawah dengan contact shadow */}
          <div className="hidden md:flex flex-col items-center pointer-events-none select-none absolute right-3 lg:right-6 bottom-0 z-10 w-36 lg:w-48 xl:w-52">
            <img
              src="/mascots/bero.webp"
              alt="Ilustrasi Bero, maskot petugas dinas penindak laporan"
              width={208}
              height={208}
              decoding="async"
              className="animate-lapor-float-alt relative z-10 w-full h-auto object-contain drop-shadow-[0_12px_18px_rgba(28,25,23,0.16)]"
            />
            <span
              aria-hidden="true"
              className="-mt-4 w-28 lg:w-36 h-4 rounded-full bg-fg/20 blur-md"
            />
            <span className="-mt-1 mb-2.5 relative z-10 rounded-full border border-line/70 bg-surface/95 shadow-card px-2.5 py-0.5 font-head text-[11px] font-semibold text-fg">
              Bero · Dinas
            </span>
          </div>

          {/* Konten Tengah */}
          <div className="max-w-2xl mx-auto flex flex-col items-center text-center gap-5 relative z-20">
            <h1 className="font-head font-bold text-3xl sm:text-4xl md:text-[44px] md:leading-[1.12] tracking-tight text-fg [text-shadow:0_2px_14px_rgba(255,251,245,0.92)]">
              Laporkan fasilitas rusak, awasi tenggat dinas sampai beres.
            </h1>

            <p className="font-sans text-base md:text-lg leading-relaxed text-fg/85 max-w-xl [text-shadow:0_1px_10px_rgba(255,251,245,0.85)]">
              Warga Surabaya dan Sidoarjo cukup memotret kerusakan di lokasi,
              lalu ikut mengawal batas waktu perbaikan dinas sampai benar-benar
              selesai di lapangan.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto pt-1">
              <Link
                to="/lapor"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-brand text-brand-fg min-h-12 px-7 text-base font-head font-semibold shadow-elevated hover:brightness-110 active:brightness-95 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <Camera className="size-4 shrink-0" aria-hidden="true" />
                <span>Ayo Buat Laporan</span>
              </Link>

              <Link
                to="/peta"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-line/80 bg-surface/90 backdrop-blur-sm text-fg min-h-12 px-7 text-base font-head font-semibold shadow-card hover:bg-surface-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <MapPin className="size-4 shrink-0 text-brand" aria-hidden="true" />
                <span>Lihat Peta Laporan</span>
              </Link>
            </div>

            {/* Maskot Mobile */}
            <div className="md:hidden w-full flex items-end justify-between px-2 pt-2 pointer-events-none select-none">
              <div className="flex flex-col items-center w-28 sm:w-32">
                <img
                  src="/mascots/pipit.webp"
                  alt="Ilustrasi Pipit, maskot warga pelapor"
                  width={128}
                  height={128}
                  decoding="async"
                  className="animate-lapor-float w-full h-auto object-contain drop-shadow-[0_8px_14px_rgba(28,25,23,0.14)]"
                />
                <span className="-mt-1.5 rounded-full border border-line/70 bg-surface/95 shadow-card px-2 py-0.5 font-head text-[10px] font-semibold text-fg">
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
                  className="animate-lapor-float-alt w-full h-auto object-contain drop-shadow-[0_8px_14px_rgba(28,25,23,0.14)]"
                />
                <span className="-mt-1.5 rounded-full border border-line/70 bg-surface/95 shadow-card px-2 py-0.5 font-head text-[10px] font-semibold text-fg">
                  Bero · Dinas
                </span>
              </div>
            </div>

            {/* Kartu 3 Fakta Layanan */}
            <div className="w-full md:max-w-md lg:max-w-lg mt-1 md:mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-line/80 bg-surface/90 backdrop-blur-md shadow-elevated px-3 py-4">
              {FAKTA_LAYANAN.map((fakta) => (
                <div
                  key={fakta.label}
                  className="px-2 flex flex-col items-center text-center gap-0.5"
                >
                  <span className="font-head font-bold text-lg sm:text-xl text-brand tabular-nums">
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

      <main className="w-full flex flex-col">
        {/* 2. LATAR MASALAH & 8 INSTANSI: Permukaan trotoar (#F6EAD7) mulai meluruh halus ke kabut pantai (#E1E4DA) */}
        <section
          aria-labelledby="judul-masalah-kota"
          className="w-full py-16 md:py-24"
          style={{
            background:
              "linear-gradient(180deg, #F6EAD7 0%, #EFE5D5 55%, #E1E4DA 100%)",
          }}
        >
          <div className="max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <RevealBlock className="lg:col-span-5 flex flex-col gap-5">
              <div className="flex flex-col gap-3">
                <h2
                  id="judul-masalah-kota"
                  className="font-head font-bold text-2xl sm:text-3xl md:text-[34px] md:leading-[1.18] text-fg tracking-tight"
                >
                  Laporan warga tidak boleh berhenti di kolom komentar
                </h2>
                <p className="font-sans text-base leading-relaxed text-fg/85">
                  Di Surabaya dan Sidoarjo, keluhan jalan ambles atau lampu jalan
                  padam sering tenggelam tanpa kejelasan dinas mana yang
                  bertanggung jawab dan kapan selesai diperbaiki.
                </p>
              </div>

              <dl className="flex flex-col divide-y divide-line border-y border-line text-sm">
                <div className="py-3 flex flex-col gap-1">
                  <dt className="font-head font-semibold text-fg-muted">
                    Pelaporan satu arah biasa
                  </dt>
                  <dd className="font-sans text-fg/80">
                    Keluhan berhenti setelah dibalas admin tanpa hitung mundur
                    kerja dan tanpa bukti ulang dari lapangan.
                  </dd>
                </div>
                <div className="py-3 flex flex-col gap-1">
                  <dt className="font-head font-semibold text-brand">
                    Pengawasan dua arah di LaporPAK!
                  </dt>
                  <dd className="font-sans text-fg">
                    Tenggat dinas berjalan otomatis sejak foto masuk, lalu warga
                    sekitar lokasi ikut memastikan perbaikannya benar beres.
                  </dd>
                </div>
              </dl>
            </RevealBlock>

            <RevealBlock delayMs={90} className="lg:col-span-7 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/mascots/bero.webp"
                    alt="Bero, maskot petugas dinas lapangan"
                    width={36}
                    height={36}
                    loading="lazy"
                    decoding="async"
                    className="size-9 rounded-full border border-line bg-surface object-contain p-0.5 shrink-0 shadow-card"
                  />
                  <div className="min-w-0">
                    <h3 className="font-head font-semibold text-base text-fg leading-snug">
                      4 bidang layanan di 8 dinas Surabaya &amp; Sidoarjo
                    </h3>
                    <p className="font-sans text-xs text-fg-muted">
                      Otomatis masuk ke instansi kota/kabupaten sesuai titik GPS laporanmu
                    </p>
                  </div>
                </div>
                <Link
                  to="/catatan"
                  className="inline-flex items-center gap-1 font-head text-xs font-semibold text-brand hover:underline shrink-0"
                >
                  <span>Lihat kinerja dinas</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="rounded-2xl border border-line bg-surface/90 divide-y divide-line overflow-hidden">
                {INSTANSI_MITRA.map((dinas) => (
                  <div
                    key={dinas.code}
                    className="px-4 py-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-head font-semibold text-sm text-fg">
                        {dinas.nama}
                      </p>
                      <p className="font-sans text-xs leading-relaxed text-fg-muted">
                        {dinas.tugas}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-medium text-brand bg-brand-soft/60 px-2.5 py-1 rounded-full self-start sm:self-center shrink-0">
                      {dinas.respon}
                    </span>
                  </div>
                ))}
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* 3. ALUR KERJA 1 JALUR: Meluruh mulus dari #E1E4DA ke perairan dangkal #8EB7AE tanpa potongan putih */}
        <section
          aria-labelledby="judul-cara-kerja"
          className="w-full pt-14 pb-20 md:pt-20 md:pb-28"
          style={{
            background:
              "linear-gradient(180deg, #E1E4DA 0%, #C6DAD4 55%, #8EB7AE 100%)",
          }}
        >
          <div className="max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 flex flex-col gap-10 md:gap-14">
            <RevealBlock className="max-w-2xl flex flex-col gap-3">
              <h2
                id="judul-cara-kerja"
                className="font-head font-bold text-2xl sm:text-3xl md:text-4xl text-[#102927] tracking-tight"
              >
                Begini jalannya laporan sampai tuntas
              </h2>
              <p className="font-sans text-base md:text-lg text-[#163633]/90 leading-relaxed">
                Laporan warga tidak berhenti di kotak masuk. Setiap tahap punya
                batas waktu dan pengecekan langsung di lapangan.
              </p>
            </RevealBlock>

            {/* Jalur terhubung menyatu lembut di atas gradasi air dangkal */}
            <ol className="relative grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-6">
              <div
                aria-hidden="true"
                className="hidden md:block absolute top-[11px] left-3 right-3 h-[2px] bg-[#0F5D56]/30"
              />
              {LANGKAH_ALUR.map((langkah, idx) => (
                <li key={langkah.judul} className="relative">
                  <RevealBlock
                    delayMs={idx * 70}
                    className="flex md:flex-col gap-4 md:gap-5 items-start"
                  >
                    <span
                      aria-hidden="true"
                      className="relative z-10 mt-1.5 md:mt-0 size-6 rounded-full bg-[#D7E6E1] ring-2 ring-[#0F5D56]/25 flex items-center justify-center shrink-0"
                    >
                      <span className="size-3 rounded-full bg-[#0F5D56]" />
                    </span>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="font-head font-semibold text-lg text-[#102927] leading-snug">
                        {langkah.judul}
                      </h3>
                      <p className="font-sans text-sm md:text-[15px] leading-relaxed text-[#143330]/90">
                        {langkah.deskripsi}
                      </p>
                    </div>
                  </RevealBlock>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 4. BUKTI INTERAKTIF SEBELUM-SESUDAH: Menyelam mulus dari #8EB7AE ke teal dalam #0C2F2D */}
        <section
          aria-labelledby="judul-bukti-nyata"
          className="relative w-full pt-24 pb-16 md:pt-32 md:pb-24 text-[#FFFBF5] overflow-hidden"
          style={{
            background:
              "linear-gradient(180deg, #8EB7AE 0%, #427C75 9%, #1A504B 20%, #113C39 62%, #0C2F2D 100%)",
          }}
        >
          {/* Bias sinar lembut dari permukaan air */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-60"
            style={{
              background:
                "radial-gradient(ellipse 65% 55% at 50% 10%, rgba(153, 246, 228, 0.22) 0%, rgba(20, 184, 166, 0.06) 55%, rgba(12, 47, 45, 0) 100%)",
            }}
          />

          <div className="relative z-10 max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
            {/* Kiri (7 kolom): Slider interaktif Sebelum & Sesudah */}
            <RevealBlock className="lg:col-span-7 flex flex-col gap-5">
              <div className="flex flex-col gap-2 max-w-xl">
                <h2
                  id="judul-bukti-nyata"
                  className="font-head font-bold text-2xl sm:text-3xl text-[#FFFBF5] tracking-tight"
                >
                  Bandingkan foto sebelum dan sesudah
                </h2>
                <p className="font-sans text-base text-[#D3ECE7] leading-relaxed">
                  Dinas wajib mengunggah foto perbaikan langsung di lokasi.
                  Geser pembatas di bawah untuk melihat bagaimana warga
                  membandingkan hasil kerjanya.
                </p>
              </div>

              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-white/20 bg-[#0A2624] shadow-[0_24px_48px_-14px_rgba(0,0,0,0.48)] select-none">
                <img
                  src={activeSample.after}
                  alt={`Kondisi ${activeCategory.label} setelah diperbaiki dinas dan lolos uji warga`}
                  width={640}
                  height={400}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover"
                />

                <img
                  src={activeSample.before}
                  alt={`Kondisi ${activeCategory.label} saat pertama kali dilaporkan warga`}
                  width={640}
                  height={400}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover"
                  style={{ clipPath: `inset(0 ${100 - comparePos}% 0 0)` }}
                />

                <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-[#1C1917]/85 px-2.5 py-1 font-head text-xs font-semibold text-white shadow-sm">
                  <img
                    src="/mascots/pipit.webp"
                    alt=""
                    aria-hidden="true"
                    width={16}
                    height={16}
                    loading="lazy"
                    decoding="async"
                    className="size-4 rounded-full bg-white/95 object-contain"
                  />
                  <span>Sebelum · Warga</span>
                </span>
                <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-brand/95 px-2.5 py-1 font-head text-xs font-semibold text-white shadow-sm">
                  <img
                    src="/mascots/bero.webp"
                    alt=""
                    aria-hidden="true"
                    width={16}
                    height={16}
                    loading="lazy"
                    decoding="async"
                    className="size-4 rounded-full bg-white/95 object-contain"
                  />
                  <span>Sesudah · Dinas</span>
                </span>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.4)]"
                  style={{ left: `${comparePos}%` }}
                >
                  <span className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-9 px-2.5 rounded-full border border-line/80 bg-surface/95 text-fg shadow-elevated inline-flex items-center gap-1 whitespace-nowrap">
                    <MoveHorizontal className="size-3.5 text-brand" />
                    <span className="font-head text-[11px] font-semibold">
                      Geser
                    </span>
                  </span>
                </div>

                <input
                  type="range"
                  min={5}
                  max={95}
                  value={comparePos}
                  onChange={(e) => setComparePos(Number(e.target.value))}
                  aria-label={`Geser untuk membandingkan foto sebelum dan sesudah perbaikan kasus ${activeCategory.label}`}
                  className="absolute inset-0 z-10 size-full opacity-0 cursor-ew-resize focus-visible:opacity-100 focus-visible:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-sans text-sm text-[#CBE6E0]">
                  Contoh kasus:{" "}
                  <strong className="font-semibold text-[#FFFBF5]">
                    {activeCategory.label}
                  </strong>{" "}
                  ({activeDeadline}). Pilih jenis masalah di kanan untuk melihat
                  foto kasus lainnya.
                </p>
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setComparePos(88)}
                    className={[
                      "min-h-10 px-3.5 rounded-lg font-head text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]",
                      comparePos >= 70
                        ? "bg-[#FFFBF5] text-[#0B2E2B]"
                        : "bg-white/10 text-[#E5F6F2] border border-white/15 hover:bg-white/15",
                    ].join(" ")}
                  >
                    Fokus Sebelum
                  </button>
                  <button
                    type="button"
                    onClick={() => setComparePos(12)}
                    className={[
                      "min-h-10 px-3.5 rounded-lg font-head text-xs font-semibold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]",
                      comparePos <= 30
                        ? "bg-[#14B8A6] text-[#051817]"
                        : "bg-white/10 text-[#E5F6F2] border border-white/15 hover:bg-white/15",
                    ].join(" ")}
                  >
                    Fokus Sesudah
                  </button>
                </div>
              </div>
            </RevealBlock>

            {/* Kanan (5 kolom): 8 Jenis Masalah interaktif per tenggat */}
            <RevealBlock delayMs={100} className="lg:col-span-5 flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h3 className="font-head font-bold text-xl sm:text-2xl text-[#FFFBF5] tracking-tight">
                  Delapan jenis masalah dan tenggat kerjanya
                </h3>
                <p className="font-sans text-sm md:text-base text-[#CBE6E0] leading-relaxed">
                  Klik salah satu jenis masalah di bawah untuk melihat contoh
                  foto sebelum dan sesudah perbaikannya.
                </p>
              </div>

              <div className="flex flex-col gap-5">
                {KELOMPOK_TENGGAT.map((kelompok) => {
                  const items = CATEGORIES.filter(
                    (cat) => cat.tier === kelompok.tier
                  );
                  return (
                    <div key={kelompok.tier} className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-md px-2.5 py-1 font-head text-xs font-semibold ${kelompok.accentClass}`}
                        >
                          {kelompok.label}
                        </span>
                        <span className="font-head text-xs font-semibold text-[#A9D6CE] tabular-nums">
                          {kelompok.waktu}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {items.map((kategori) => {
                          const selected = kategori.code === activeCategory.code;
                          return (
                            <button
                              key={kategori.code}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => setSelectedCode(kategori.code)}
                              className={[
                                "group w-full text-left rounded-xl border px-3.5 py-2.5 font-sans text-[15px] flex items-center justify-between gap-3 transition duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4]",
                                selected
                                  ? "border-[#5EEAD4]/80 bg-white/15 font-semibold text-[#FFFBF5] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.4)]"
                                  : "border-white/12 bg-white/[0.06] font-medium text-[#E4F4F1] hover:border-white/30 hover:bg-white/[0.11] hover:text-[#FFFBF5]",
                              ].join(" ")}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span
                                  aria-hidden="true"
                                  className={[
                                    "size-2 rounded-full shrink-0 transition-colors",
                                    selected ? "bg-[#5EEAD4]" : "bg-[#5EEAD4]/35 group-hover:bg-[#5EEAD4]/75",
                                  ].join(" ")}
                                />
                                <span className="truncate">{kategori.label}</span>
                              </span>
                              {selected ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#5EEAD4]/20 border border-[#5EEAD4]/40 px-2 py-0.5 font-head text-[11px] font-semibold text-[#99F6E4] shrink-0">
                                  <Eye className="size-3" aria-hidden="true" />
                                  <span>Ditampilkan</span>
                                </span>
                              ) : (
                                <ChevronRight
                                  className="size-4 text-[#A9D6CE] group-hover:text-[#5EEAD4] group-hover:translate-x-0.5 transition shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* 5. JAMINAN PRIVASI: Menyelam lebih dalam dari #0C2F2D ke ruang brankas #082322 */}
        <section
          aria-labelledby="judul-jaminan-warga"
          className="relative w-full text-[#FFFBF5] py-16 md:py-24 overflow-hidden"
          style={{
            background: "linear-gradient(180deg, #0C2F2D 0%, #082322 100%)",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2 size-[420px] rounded-full blur-3xl opacity-35"
            style={{
              background:
                "radial-gradient(circle, rgba(45, 212, 191, 0.24) 0%, rgba(8, 35, 34, 0) 70%)",
            }}
          />
          <div className="relative z-10 max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <RevealBlock className="lg:col-span-5 flex flex-col gap-5">
              <h2
                id="judul-jaminan-warga"
                className="font-head font-bold text-3xl sm:text-4xl leading-tight tracking-tight text-[#FFFBF5]"
              >
                Melapor tanpa takut identitas bocor
              </h2>
              <p className="font-sans text-base md:text-lg leading-relaxed text-[#D6EDE9]">
                Kami merancang perlindungan privasi pelapor dan segel data sejak
                awal agar warga berani melapor dengan tenang dan jujur.
              </p>

              {/* Kartu mini contoh samaran warga memakai avatar Pipit */}
              <div className="inline-flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm max-w-sm">
                <img
                  src="/mascots/pipit.webp"
                  alt="Avatar samaran Pipit untuk warga pelapor"
                  width={44}
                  height={44}
                  loading="lazy"
                  decoding="async"
                  className="size-11 rounded-full bg-[#FFFBF5] object-contain p-0.5 shrink-0"
                />
                <div className="min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-[#FFFBF5] truncate">
                      Warga-Delta-402
                    </span>
                    <ShieldCheck
                      className="size-3.5 text-[#8BE0CF] shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="font-sans text-xs text-[#D6EDE9]/90 leading-snug">
                    Nama asli diganti samaran · Data kamera dihapus, titik ±11 m.
                  </p>
                </div>
              </div>
            </RevealBlock>

            <div className="lg:col-span-7 flex flex-col gap-8">
              {POIN_PRIVASI.map((poin, idx) => (
                <RevealBlock
                  key={poin.judul}
                  delayMs={idx * 80}
                  className="flex flex-col gap-2"
                >
                  <h3 className="font-head font-semibold text-xl text-[#FFFBF5]">
                    {poin.judul}
                  </h3>
                  <p className="font-sans text-base leading-relaxed text-[#D6EDE9]">
                    {poin.deskripsi}
                  </p>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>

        {/* 6. KEADAAN LAPANGAN TERKINI & PENUTUP: Menyelam ke #061A1A dengan CTA kontras tinggi */}
        <section
          aria-label="Keadaan lapangan dan mulai menggunakan LaporPAK!"
          className="w-full text-[#FFFBF5] py-16 md:py-24"
          style={{
            background: "linear-gradient(180deg, #082322 0%, #061A1A 100%)",
          }}
        >
          <RevealBlock className="max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 flex flex-col gap-10">
            {liveSnapshot && (
              <div className="rounded-2xl border border-white/12 bg-white/[0.06] backdrop-blur-sm p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex flex-col gap-1">
                  <p className="font-head font-semibold text-sm text-[#FFFBF5]">
                    Rekaman laporan publik Surabaya dan Sidoarjo saat ini
                  </p>
                  <p className="font-sans text-xs text-[#B5DCD5]">
                    Seluruh angka dihitung langsung dari laporan aktif dan penilaian
                    warga pada halaman Kinerja Dinas.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-6 md:gap-8 shrink-0">
                  <div className="flex flex-col">
                    <span className="font-mono font-bold text-2xl text-[#FFFBF5] tabular-nums">
                      {liveSnapshot.totalTickets}
                    </span>
                    <span className="font-sans text-xs text-[#A7CFC8]">
                      Laporan masuk
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-mono font-bold text-2xl text-[#5EEAD4] tabular-nums">
                      {liveSnapshot.pendingValidationCount}
                    </span>
                    <span className="font-sans text-xs text-[#A7CFC8]">
                      Dicek warga
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-mono font-bold text-2xl text-[#FFFBF5] tabular-nums">
                      {liveSnapshot.totalResolved}
                    </span>
                    <span className="font-sans text-xs text-[#A7CFC8]">
                      Tuntas
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
              <div className="flex flex-col gap-3 max-w-xl">
                <h2 className="font-head font-bold text-3xl sm:text-4xl text-[#FFFBF5] tracking-tight leading-tight">
                  Ikut kawal fasilitas di sekitarmu
                </h2>
                <p className="font-sans text-base md:text-lg text-[#CBE6E0] leading-relaxed">
                  Buat akun warga gratis untuk mengirim laporan kerusakan,
                  memantau tenggat dinas, dan ikut mengecek hasil perbaikan di
                  Surabaya serta Sidoarjo.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Link
                  to="/login?mode=register"
                  state={{ initialMode: "register", from: "/" }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FFFBF5] text-[#082322] min-h-12 px-7 text-base font-head font-bold shadow-[0_12px_32px_-8px_rgba(94,234,212,0.35)] hover:brightness-95 active:scale-[0.98] transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#061A1A]"
                >
                  <UserPlus className="size-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                  <span>Buat Akun Warga</span>
                </Link>

                <Link
                  to="/catatan"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.08] text-[#FFFBF5] min-h-12 px-7 text-base font-head font-semibold hover:bg-white/[0.14] transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5EEAD4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#061A1A]"
                >
                  <MapPin className="size-4 text-[#5EEAD4] shrink-0" aria-hidden="true" />
                  <span>Lihat Kinerja Dinas</span>
                </Link>
              </div>
            </div>
          </RevealBlock>
        </section>
      </main>

      {/* 7. FOOTER DASAR PALUNG: Menyatu mulus ke gelap terdalam #041111 */}
      <footer
        className="w-full text-[#FFFBF5] pt-12 pb-10 md:pt-14 md:pb-12 border-t border-white/10"
        style={{
          background: "linear-gradient(180deg, #061A1A 0%, #041111 100%)",
        }}
      >
        <div className="max-w-7xl w-full mx-auto px-4 md:px-6 lg:px-8 flex flex-col gap-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
            <div className="md:col-span-5 flex flex-col items-start gap-3">
              <span className="inline-flex items-center rounded-xl bg-[#FFFBF5] px-3 py-1.5 shadow-card">
                <img
                  src="/mascots/logo.webp"
                  alt="Logo LaporPAK!"
                  width={220}
                  height={111}
                  loading="lazy"
                  decoding="async"
                  className="h-8 w-auto object-contain shrink-0"
                />
              </span>
              <p className="font-sans text-sm leading-relaxed text-[#B5DCD5] max-w-sm">
                Platform pengawasan perbaikan fasilitas publik dua arah untuk
                warga Surabaya dan Sidoarjo.
              </p>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-1.5 font-head text-xs font-semibold text-[#E6F7F3]">
                <MapPin className="size-3.5 text-[#5EEAD4] shrink-0" aria-hidden="true" />
                <span>Surabaya &amp; Sidoarjo</span>
              </span>
            </div>

            <nav
              aria-label="Navigasi footer LaporPAK!"
              className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8"
            >
              <div className="flex flex-col gap-3">
                <h3 className="font-head text-xs font-bold uppercase tracking-wider text-[#7FB3AA]">
                  Untuk Warga
                </h3>
                <ul className="flex flex-col gap-2 font-sans text-sm font-medium text-[#E5F6F2]">
                  <li>
                    <Link to="/lapor" className="hover:text-[#5EEAD4] transition-colors">
                      Buat Laporan
                    </Link>
                  </li>
                  <li>
                    <Link to="/peta" className="hover:text-[#5EEAD4] transition-colors">
                      Peta Laporan
                    </Link>
                  </li>
                  <li>
                    <Link to="/catatan" className="hover:text-[#5EEAD4] transition-colors">
                      Kinerja Dinas
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="font-head text-xs font-bold uppercase tracking-wider text-[#7FB3AA]">
                  Akun Warga
                </h3>
                <ul className="flex flex-col gap-2 font-sans text-sm font-medium text-[#E5F6F2]">
                  <li>
                    <Link
                      to="/login?mode=register"
                      state={{ initialMode: "register", from: "/" }}
                      className="hover:text-[#5EEAD4] transition-colors"
                    >
                      Buat Akun Warga
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-[#5EEAD4] transition-colors">
                      Masuk Akun
                    </Link>
                  </li>
                  <li>
                    <Link to="/profil" className="hover:text-[#5EEAD4] transition-colors">
                      Profil Saya
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="font-head text-xs font-bold uppercase tracking-wider text-[#7FB3AA]">
                  Instansi Mitra
                </h3>
                <ul className="flex flex-col gap-2 font-sans text-sm font-medium text-[#E5F6F2]">
                  <li>
                    <Link to="/dinas" className="hover:text-[#5EEAD4] transition-colors">
                      Portal Dinas
                    </Link>
                  </li>
                  <li>
                    <Link to="/catatan" className="hover:text-[#5EEAD4] transition-colors">
                      Kinerja Kerja Dinas
                    </Link>
                  </li>
                </ul>
              </div>
            </nav>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9CCAC2]">
            <span>LaporPAK! · Transparansi perbaikan fasilitas publik</span>
            <span>Identitas pelapor disamarkan otomatis</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default BerandaTamu;

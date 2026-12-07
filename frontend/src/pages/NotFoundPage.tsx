import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Construction,
  Home,
  Map as MapIcon,
  Megaphone,
  ShieldCheck,
} from "lucide-react";
import {
  BottomNavbar,
  Header,
  TopNavbar,
} from "../components/layout/index.ts";
import { useAuth } from "../context/AuthContext.tsx";
import { Button, Card } from "../components/ui/index.js";

interface BanterPair {
  pipit: string;
  bero: string;
  pipitPose: string;
  beroPose: string;
}

const BANTERS: BanterPair[] = [
  {
    pipit: "Waduh Bero, halamannya ambles ditelan lubang nih!",
    bero: "Sabar ya, tim lagi bawa cone oranye sama aspal panas!",
    pipitPose: "/mascots/pipit-pose1.webp",
    beroPose: "/mascots/bero-pose1.webp",
  },
  {
    pipit: "Kayaknya warga nyasar keluar batas GPS Surabaya–Sidoarjo deh...",
    bero: "Pantesan di radar kosong, alamatnya nggak terdaftar di peta!",
    pipitPose: "/mascots/pipit-pose2.webp",
    beroPose: "/mascots/bero-pose2.webp",
  },
  {
    pipit: "Jangan-jangan ada yang mindahin halaman ini diam-diam?!",
    bero: "Segel SHA-256 aman 100% kok — memang URL-nya aja yang typo!",
    pipitPose: "/mascots/pipit-pose1.webp",
    beroPose: "/mascots/bero-pose3.webp",
  },
  {
    pipit: "Tenggat perbaikan halaman hilang ini 24 jam nggak?",
    bero: "Nggak perlu nunggu 24 jam — klik Beranda langsung beres sekarang!",
    pipitPose: "/mascots/pipit-pose2.webp",
    beroPose: "/mascots/bero-pose1.webp",
  },
];

const FUNNY_RESPONSES = [
  "Status: Ditolak Sopan — Bero lagi sibuk nambal jalan beneran di Surabaya & Sidoarjo.",
  "Status: Dialihkan ke Jalan yang Benar — coba cek ulang ejaan alamatnya ya!",
  "Status: Investigasi Selesai — halaman ini memang tidak pernah dibangun di kota ini.",
  "Status: Darurat Nyasar — Pipit sudah menyiapkan tombol pulang ke Beranda di bawah!",
];

/**
 * Halaman 404 Not Found bertema "Jalan Buntu / Tiket #404" bersama maskot Pipit & Bero.
 */
export function NotFoundPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [banterIdx, setBanterIdx] = useState(0);
  const [speaker, setSpeaker] = useState<"pipit" | "bero">("pipit");
  const [mockReportCount, setMockReportCount] = useState(0);
  const isDinas = user?.role === "ADMIN_DINAS";

  const currentBanter = BANTERS[banterIdx % BANTERS.length];
  const displayPath =
    location.pathname.length > 42
      ? `${location.pathname.slice(0, 40)}…`
      : location.pathname;

  const handleTapMascot = (who: "pipit" | "bero") => {
    setSpeaker(who);
    setBanterIdx((prev) => (prev + 1) % BANTERS.length);
  };

  const handleMockReport = () => {
    setMockReportCount((prev) => prev + 1);
    setSpeaker((prev) => (prev === "pipit" ? "bero" : "pipit"));
    setBanterIdx((prev) => (prev + 1) % BANTERS.length);
  };

  return (
    <div className={`min-h-dvh bg-bg text-fg flex flex-col ${user ? "pb-24" : "pb-8"} md:pb-8`}>
      <div className="hidden md:contents">
        <TopNavbar />
      </div>
      <div className="contents md:hidden">
        <Header />
      </div>

      <main className="flex-1 flex items-center justify-center px-4 py-6 md:py-10">
        <Card
          density="none"
          className="relative w-full max-w-2xl overflow-hidden border border-line bg-surface shadow-elevated"
        >
          {/* Pita proyek kuning-gelap khas rambu perbaikan jalan */}
          <div
            aria-hidden="true"
            className="h-3 w-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, #F59E0B 0px, #F59E0B 14px, #1C1917 14px, #1C1917 28px)",
            }}
          />

          <div className="p-5 sm:p-7 md:p-8 flex flex-col items-center text-center gap-5">
            {/* Stempel kode jalan buntu */}
            <div className="inline-flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 font-mono text-[11px] font-bold text-amber-900">
                <Construction className="size-3.5 text-amber-700" aria-hidden="true" />
                TIKET #404 · JALAN BUNTU
              </span>
              <span className="rounded-full border border-line bg-surface-2 px-3 py-1 font-mono text-[11px] font-medium text-fg-muted max-w-[260px] truncate">
                {displayPath}
              </span>
            </div>

            {/* Panggung Maskot Pipit & Bero + Angka 404 Raksasa */}
            <div className="relative w-full max-w-lg pt-3 pb-1 flex flex-col items-center gap-3">
              {/* Balon obrolan interaktif */}
              <div
                key={`${speaker}-${banterIdx}`}
                role="status"
                aria-live="polite"
                className={[
                  "animate-lapor-fade relative max-w-[340px] rounded-2xl px-4 py-2.5 text-xs sm:text-[13px] leading-snug shadow-card text-left",
                  speaker === "pipit"
                    ? "bg-brand text-brand-fg font-medium"
                    : "bg-[#F59E0B] text-[#1C1917] font-semibold",
                ].join(" ")}
              >
                <span className="font-head font-bold mr-1">
                  {speaker === "pipit" ? "Pipit:" : "Bero:"}
                </span>
                <span>
                  {speaker === "pipit" ? currentBanter.pipit : currentBanter.bero}
                </span>
              </div>

              <div className="w-full flex items-end justify-center gap-2 sm:gap-5">
                <button
                  type="button"
                  onClick={() => handleTapMascot("pipit")}
                  aria-label="Ketuk Pipit untuk obrolan lucu 404"
                  title="Ketuk Pipit"
                  className="group flex flex-col items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-2xl p-1 transition-transform duration-150 hover:-translate-y-1 active:scale-95"
                >
                  <img
                    src={currentBanter.pipitPose}
                    alt="Pipit kebingungan melihat jalan buntu 404"
                    width={112}
                    height={112}
                    className="size-20 sm:size-28 object-contain drop-shadow-[0_10px_14px_rgba(28,25,23,0.16)]"
                  />
                  <span className="mt-1 rounded-full bg-surface-2 border border-line px-2 py-0.5 font-head text-[10px] font-semibold text-fg-muted group-hover:text-brand transition-colors">
                    Pipit · Klik aku
                  </span>
                </button>

                {/* Rambu 404 bergaya papan jalan kota */}
                <div className="flex flex-col items-center justify-center px-2 sm:px-4 pb-3 select-none">
                  <span className="font-head font-extrabold text-5xl sm:text-7xl leading-none tracking-tight text-fg">
                    4
                    <span className="inline-block text-brand mx-0.5 rotate-[-6deg]">
                      0
                    </span>
                    4
                  </span>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-fg px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-surface uppercase">
                    AWAS NYASAR
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleTapMascot("bero")}
                  aria-label="Ketuk Bero untuk obrolan lucu 404"
                  title="Ketuk Bero"
                  className="group flex flex-col items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-2xl p-1 transition-transform duration-150 hover:-translate-y-1 active:scale-95"
                >
                  <img
                    src={currentBanter.beroPose}
                    alt="Bero petugas dinas membawa perlengkapan perbaikan"
                    width={112}
                    height={112}
                    className="size-20 sm:size-28 object-contain drop-shadow-[0_10px_14px_rgba(28,25,23,0.16)]"
                  />
                  <span className="mt-1 rounded-full bg-surface-2 border border-line px-2 py-0.5 font-head text-[10px] font-semibold text-fg-muted group-hover:text-brand transition-colors">
                    Bero · Klik aku
                  </span>
                </button>
              </div>
            </div>

            {/* Pesan utama */}
            <div className="max-w-md flex flex-col gap-1.5">
              <h1 className="font-head font-bold text-xl sm:text-2xl text-fg tracking-tight">
                Waduh, halaman yang kamu cari nggak ada di peta!
              </h1>
              <p className="font-sans text-xs sm:text-sm text-fg-muted leading-relaxed">
                Bisa jadi tautannya salah ketik atau halamannya sudah dipindahkan.
                Tenang, Pipit &amp; Bero siap antar kamu balik ke jalur utama.
              </p>
            </div>

            {/* Easter Egg: Laporin Halaman Hilang */}
            {mockReportCount > 0 && (
              <div
                role="status"
                aria-live="polite"
                className="animate-lapor-fade w-full max-w-md rounded-xl border border-brand/35 bg-brand-soft/45 px-3.5 py-2.5 text-left flex items-start gap-2.5"
              >
                <ShieldCheck className="size-4 text-brand shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0 flex flex-col gap-0.5">
                  <span className="font-mono text-[11px] font-bold text-brand">
                    TIKET #404-NYASAR · TERSEGEL ({mockReportCount}x lapor)
                  </span>
                  <p className="font-sans text-xs text-fg leading-snug">
                    {FUNNY_RESPONSES[(mockReportCount - 1) % FUNNY_RESPONSES.length]}
                  </p>
                </div>
              </div>
            )}

            {/* Tombol aksi utama */}
            <div className="w-full max-w-md flex flex-col gap-2.5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  to={isDinas ? "/dinas" : "/"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-11 px-4 text-sm font-head font-semibold shadow-card hover:brightness-110 active:brightness-95 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  <Home className="size-4 shrink-0" aria-hidden="true" />
                  <span>{isDinas ? "Kembali ke Antrean" : "Kembali ke Beranda"}</span>
                </Link>

                <Link
                  to={isDinas ? "/dinas/peta" : "/peta"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 text-fg min-h-11 px-4 text-sm font-head font-semibold hover:bg-bg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  <MapIcon className="size-4 text-brand shrink-0" aria-hidden="true" />
                  <span>Buka Peta Laporan</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={<Megaphone className="size-3.5 text-amber-600" />}
                  onClick={handleMockReport}
                >
                  {mockReportCount === 0
                    ? "Laporkan Halaman Hilang Ini!"
                    : "Lapor Lagi Biar Bero Ngebut"}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  leftIcon={<ArrowLeft className="size-3.5" />}
                  onClick={() => navigate(-1)}
                >
                  Halaman Sebelumnya
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </main>

      <BottomNavbar />
    </div>
  );
}

export default NotFoundPage;

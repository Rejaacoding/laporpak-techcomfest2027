import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import {
  BottomNavbar,
  Header,
  TopNavbar,
} from "../../components/layout/index.ts";
import { Card } from "../../components/ui/index.js";
import { CATEGORIES } from "../../constants/designTokens.js";

type TierCode = "DARURAT" | "MENENGAH" | "STANDAR";

const TIER_TABS: Array<{
  tier: TierCode;
  label: string;
  waktu: string;
  ringkas: string;
}> = [
  {
    tier: "DARURAT",
    label: "Darurat",
    waktu: "24 jam",
    ringkas: "Berbahaya langsung bagi pengendara atau pejalan kaki.",
  },
  {
    tier: "MENENGAH",
    label: "Menengah",
    waktu: "72 jam",
    ringkas: "Mengganggu keamanan, penerangan, atau aliran air warga.",
  },
  {
    tier: "STANDAR",
    label: "Standar",
    waktu: "7 hari",
    ringkas: "Perbaikan permukaan jalan untuk kenyamanan jangka panjang.",
  },
];

const DINAS_BY_CATEGORY: Record<string, string> = {
  JALAN_AMBLES: "Dinas PU Bina Marga",
  KABEL_MENJUNTAI: "Dinas Perhubungan",
  POHON_TUMBANG: "Dinas Lingkungan Hidup",
  PJU_MATI: "Dinas Perhubungan",
  SAMPAH_LIAR: "Dinas Lingkungan Hidup",
  SALURAN_TERSUMBAT: "Dinas PU Bina Marga",
  REKLAME_LIAR: "Satpol PP",
  JALAN_BERLUBANG: "Dinas PU Bina Marga",
};

const SYARAT_LAPOR = [
  {
    icon: Camera,
    judul: "Foto langsung di lokasi",
    detail: "Kamera aplikasi membuka lensa langsung agar foto bukan unggahan ulang lama.",
  },
  {
    icon: MapPin,
    judul: "Lokasi otomatis akurat",
    detail: "Titik GPS presisi (radius <= 50 m) dikirim ke petugas lapangan, lalu dibulatkan sekitar 11 m di peta umum agar rumah tetap aman.",
  },
  {
    icon: ShieldCheck,
    judul: "Identitas tetap samaran",
    detail: "Info perangkat dan metadata foto dihapus otomatis. Publik dan dinas hanya melihat nama samaran acak.",
  },
];

/**
 * Tampilan halaman Lapor (/lapor) untuk pengunjung yang belum login:
 * menyajikan panduan kategori, tenggat dinas, dan syarat teknis sebelum masuk.
 */
export function LaporPerluMasuk() {
  const [activeTier, setActiveTier] = useState<TierCode>("DARURAT");
  const selectedTierInfo =
    TIER_TABS.find((item) => item.tier === activeTier) ?? TIER_TABS[0];
  const filteredCategories = CATEGORIES.filter((cat) => cat.tier === activeTier);

  return (
    <div className="min-h-dvh bg-bg text-fg flex flex-col pb-24 md:pb-12">
      <div className="hidden md:contents">
        <TopNavbar />
      </div>
      <div className="contents md:hidden">
        <Header />
      </div>

      <main className="max-w-5xl w-full mx-auto px-4 md:px-6 py-7 md:py-12 flex flex-col gap-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Kiri: Arah utama & Syarat Lapor */}
          <Card density="none" className="lg:col-span-6 p-6 md:p-7 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <span className="inline-flex items-center gap-1.5 font-head text-xs font-semibold text-brand">
                <Camera className="size-4" aria-hidden="true" />
                <span>Panduan Siap Lapor</span>
              </span>
              <h1 className="font-head font-bold text-2xl md:text-[30px] md:leading-tight text-fg tracking-tight">
                Ketahui batas waktu dinas sebelum memotret di lokasi
              </h1>
              <p className="font-sans text-sm md:text-[15px] leading-relaxed text-fg-muted">
                Laporan yang masuk lewat kamera lokasi langsung mengunci jadwal
                penanganan dinas terkait di Surabaya dan Sidoarjo.
              </p>
            </div>

            <div className="divide-y divide-line border-y border-line">
              {SYARAT_LAPOR.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.judul} className="py-3 flex items-start gap-3">
                    <span className="size-8 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0 mt-0.5">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <p className="font-head font-semibold text-sm text-fg">
                        {item.judul}
                      </p>
                      <p className="font-sans text-xs leading-relaxed text-fg-muted">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Link
                to="/login"
                state={{ from: "/lapor", initialMode: "login" }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-12 px-5 text-sm font-head font-semibold shadow-elevated hover:brightness-110 active:brightness-95 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <Lock className="size-4 shrink-0" aria-hidden="true" />
                <span>Masuk untuk Melapor</span>
              </Link>

              <Link
                to="/login?mode=register"
                state={{ from: "/lapor", initialMode: "register" }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-fg min-h-12 px-5 text-sm font-head font-semibold hover:bg-surface-2 transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <UserPlus className="size-4 text-brand shrink-0" aria-hidden="true" />
                <span>Buat Akun Warga</span>
              </Link>
            </div>
          </Card>

          {/* Kanan: Jelajah 8 Kategori & Tenggat Dinas */}
          <Card density="none" className="lg:col-span-6 p-6 md:p-7 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-head font-bold text-lg text-fg">
                Pilih tingkat urgensi untuk cek dinas tujuannya
              </h2>
              <p className="font-sans text-xs text-fg-muted">
                Setiap jenis kerusakan otomatis masuk ke instansi dan batas waktu berikut.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter tenggat laporan"
              className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-surface-2/60 p-1"
            >
              {TIER_TABS.map((tab) => {
                const active = tab.tier === activeTier;
                return (
                  <button
                    key={tab.tier}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTier(tab.tier)}
                    className={[
                      "rounded-lg py-2 px-2 text-center font-head text-xs font-semibold transition cursor-pointer",
                      active
                        ? "bg-surface text-fg border border-line shadow-card"
                        : "text-fg-muted hover:text-fg",
                    ].join(" ")}
                  >
                    {tab.label} · {tab.waktu}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-surface-2/60 px-3.5 py-2.5 flex items-center gap-2 text-xs text-fg">
              <Clock className="size-4 text-brand shrink-0" aria-hidden="true" />
              <span>{selectedTierInfo.ringkas}</span>
            </div>

            <ul className="divide-y divide-line border-t border-line">
              {filteredCategories.map((cat) => (
                <li
                  key={cat.code}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2
                      className="size-4 text-brand shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="font-head font-semibold text-sm text-fg">
                        {cat.label}
                      </p>
                      <p className="font-sans text-xs text-fg-muted">
                        Diteruskan otomatis ke {DINAS_BY_CATEGORY[cat.code] || "Instansi Mitra"} (Surabaya / Sidoarjo sesuai GPS)
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-fg-muted shrink-0">
                    {cat.slaHours >= 168 ? "7 hari" : `${cat.slaHours} jam`}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </main>

      <BottomNavbar activeTab="lapor" />
    </div>
  );
}

export default LaporPerluMasuk;

import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { activatePartner } from "../../services/api.js";
import { humanizeError } from "../../utils/humanize.js";
import { Button, Card, Input, useToast } from "../../components/ui/index.js";

export function AktivasiMitraPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, accountEmail, accessToken, isJuryMode, loading: authLoading, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const initialCode = new URLSearchParams(location.search).get("code")?.trim() || "";
  const [activationCode, setActivationCode] = useState(initialCode);
  const [aliasName, setAliasName] = useState("");
  const [email, setEmail] = useState(accountEmail || "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [activatedDept, setActivatedDept] = useState<string | null>(null);

  useEffect(() => {
    if (accountEmail) {
      setEmail(accountEmail);
    }
  }, [accountEmail]);

  useEffect(() => {
    const queryCode = new URLSearchParams(location.search).get("code")?.trim();
    if (queryCode) {
      setActivationCode(queryCode);
    }
  }, [location.search]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const code = activationCode.trim();
    const targetEmail = (accountEmail || email).trim();
    const trimmedAlias = aliasName.trim();

    if (code.length < 8) {
      setError("Kode undangan minimal 8 karakter.");
      return;
    }
    if (!targetEmail) {
      setError("Email dinas wajib diisi.");
      return;
    }
    if (trimmedAlias && trimmedAlias.length < 3) {
      setError("Nama petugas minimal 3 karakter atau kosongkan agar dibuat otomatis.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await activatePartner(
        {
          activationCode: code,
          email: targetEmail,
          ...(trimmedAlias ? { aliasName: trimmedAlias } : {}),
        },
        accessToken
      );
      await refreshProfile(accessToken || undefined).catch(() => {});
      const deptLabel = res?.departmentName || res?.departmentId || "Instansi Mitra";
      setActivatedDept(deptLabel);
      showToast({
        type: "success",
        title: "Akun mitra aktif",
        message: `Akun ${deptLabel} berhasil diaktifkan. Mengarahkan ke Meja Kerja Dinas.`,
      });
    } catch (err) {
      const msg = humanizeError(err);
      setError(msg);
      showToast({ type: "error", error: err });
    } finally {
      setSubmitting(false);
    }
  };

  const needsLogin = !authLoading && !user && !isJuryMode;
  const returnPath = `/aktivasi-mitra${location.search || ""}`;

  return (
    <div className="min-h-screen bg-[#FAF3E8] text-fg flex items-center justify-center p-4 md:p-6">
      <div className="w-full max-w-4xl flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-surface/90 px-3.5 py-2 text-xs font-head font-semibold text-fg hover:bg-surface transition w-fit"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
          <Link to="/" aria-label="Beranda LaporPAK!">
            <img
              src="/mascots/logo.webp"
              alt="LaporPAK!"
              className="h-8 w-auto object-contain"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          {/* Panel Kiri: Konteks undangan resmi & peran Bero */}
          <Card
            density="none"
            className="md:col-span-5 p-6 bg-[#F6EAD7] border-line/80 flex flex-col justify-between gap-5"
          >
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/mascots/bero.webp"
                  alt="Bero, maskot petugas dinas"
                  width={48}
                  height={48}
                  className="size-12 rounded-full border border-line bg-surface object-contain p-0.5 shrink-0 shadow-card"
                />
                <div>
                  <span className="inline-flex items-center gap-1 font-head text-[11px] font-semibold text-brand">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    <span>Tautan Undangan Resmi</span>
                  </span>
                  <h1 className="font-head font-bold text-lg text-fg leading-snug">
                    Aktivasi Petugas Instansi
                  </h1>
                </div>
              </div>

              <p className="font-sans text-xs leading-relaxed text-fg/80">
                Halaman ini hanya untuk petugas dinas yang menerima kode undangan
                sekali pakai dari pengelola daerah. Login harian tetap memakai
                email dan kata sandi akun masing-masing.
              </p>

              <ol className="space-y-2.5 pt-1 text-xs text-fg/85">
                <li className="flex items-start gap-2.5">
                  <span className="size-5 rounded-full bg-brand text-brand-fg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>Masuk dulu dengan email resmi dinas di halaman Masuk.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="size-5 rounded-full bg-brand text-brand-fg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>Tukarkan kode undangan 1x pakai untuk mengaktifkan hak akses dinas.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="size-5 rounded-full bg-brand text-brand-fg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>Kode otomatis hangus dan akun langsung terhubung ke Meja Kerja Dinas.</span>
                </li>
              </ol>
            </div>

            <p className="rounded-xl border border-line/80 bg-surface/80 px-3.5 py-2.5 font-sans text-[11px] leading-relaxed text-fg-muted">
              Warga umum tidak membutuhkan kode undangan. Cukup daftar langsung
              lewat{" "}
              <Link to="/login" className="font-semibold text-brand hover:underline">
                halaman Masuk
              </Link>
              .
            </p>
          </Card>

          {/* Panel Kanan: Aksi aktivasi */}
          <Card density="none" className="md:col-span-7 p-6 flex flex-col justify-center gap-5">
            <div className="flex items-center gap-3">
              <span className="size-10 rounded-xl bg-brand/15 text-brand flex items-center justify-center shrink-0">
                <KeyRound className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-head font-bold text-base text-fg">
                  Penukaran Kode Undangan Instansi
                </h2>
                <p className="font-sans text-xs text-fg-muted">
                  Tersedia untuk DPU, Dishub, DLH, dan Satpol PP Surabaya–Sidoarjo.
                </p>
              </div>
            </div>

            {isJuryMode && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 flex items-start gap-2.5 text-xs text-amber-950">
                <ShieldAlert className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  Mode Simulasi Juri aktif. Aktivasi mitra asli dikunci saat simulasi — gunakan tombol ganti peran di Panel Juri untuk mencoba Meja Kerja Dinas.
                </p>
              </div>
            )}

            {activatedDept ? (
              <div className="flex flex-col items-center text-center gap-3 py-2">
                <CheckCircle2 className="size-11 text-brand" aria-hidden="true" />
                <h3 className="font-head font-bold text-base text-fg">
                  Aktivasi {activatedDept} Berhasil
                </h3>
                <p className="font-sans text-xs text-fg-muted">
                  Kode undangan telah hangus dan hak akses dinas aktif pada akunmu.
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  className="w-full mt-1"
                  onClick={() => navigate("/dinas")}
                >
                  Buka Meja Kerja Dinas
                </Button>
              </div>
            ) : needsLogin ? (
              <div className="flex flex-col gap-3.5 rounded-xl border border-line bg-surface-2/70 p-4">
                <p className="font-head font-semibold text-sm text-fg">
                  Langkah 1: Masuk dengan Email Dinas
                </p>
                <p className="font-sans text-xs leading-relaxed text-fg-muted">
                  Demi keamanan kode undangan instansi, masuk atau daftarkan email dinasmu terlebih dahulu. Setelah masuk, kamu otomatis diarahkan kembali ke halaman ini.
                </p>
                <Link
                  to="/login"
                  state={{ from: returnPath }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand text-brand-fg min-h-11 px-4 text-sm font-head font-semibold hover:brightness-110 transition"
                >
                  <Lock className="size-4 shrink-0" aria-hidden="true" />
                  <span>Masuk / Daftar Email Dinas</span>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
                <Input
                  label="Kode Undangan Instansi"
                  placeholder="Contoh: MITRA-PU-2027"
                  value={activationCode}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setActivationCode(e.target.value)}
                  required
                  minLength={8}
                  disabled={submitting || isJuryMode}
                />
                <Input
                  label="Nama / Alias Petugas (opsional)"
                  placeholder="Contoh: Petugas Lapangan Dishub 01"
                  value={aliasName}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAliasName(e.target.value)}
                  disabled={submitting || isJuryMode}
                />
                <Input
                  label="Email Dinas"
                  type="email"
                  placeholder="petugas@dinas.go.id"
                  value={email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                  required
                  readOnly={Boolean(accountEmail)}
                  helperText={
                    accountEmail
                      ? "Harus sama dengan email akun yang sedang masuk."
                      : undefined
                  }
                  disabled={submitting || isJuryMode}
                />

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                  >
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  disabled={submitting || isJuryMode}
                  className="w-full mt-1"
                >
                  {submitting ? "Mengaktifkan Akun..." : "Aktifkan Akun Mitra"}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export default AktivasiMitraPage;

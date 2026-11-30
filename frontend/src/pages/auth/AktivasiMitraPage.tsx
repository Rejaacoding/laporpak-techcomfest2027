import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound, Lock, ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { activatePartner } from "../../services/api.js";
import { humanizeError } from "../../utils/humanize.js";
import { Button, Card, Input, useToast } from "../../components/ui/index.js";

export function AktivasiMitraPage() {
  const navigate = useNavigate();
  const { user, accountEmail, accessToken, isJuryMode, loading: authLoading, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [activationCode, setActivationCode] = useState("");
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

  return (
    <div className="min-h-screen bg-bg text-fg flex items-center justify-center p-4">
      <div className="w-full max-w-md flex flex-col gap-4">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-fg-muted hover:text-fg w-fit"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke halaman masuk
        </Link>

        <Card density="none" className="p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="size-11 rounded-xl bg-brand/15 text-brand flex items-center justify-center shrink-0">
              <KeyRound className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-head font-bold text-lg text-fg">
                Aktivasi Akun Petugas Dinas
              </h1>
              <p className="font-sans text-xs text-fg-muted">
                Gunakan kode undangan resmi sekali pakai dari pengelola daerah.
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
              <h2 className="font-head font-bold text-base text-fg">
                Aktivasi {activatedDept} Berhasil
              </h2>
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
            <div className="flex flex-col gap-3.5 rounded-xl border border-line bg-surface-2 p-4">
              <p className="font-head font-semibold text-sm text-fg">
                Langkah 1: Masuk dengan Email Dinas
              </p>
              <p className="font-sans text-xs leading-relaxed text-fg-muted">
                Demi keamanan kode undangan instansi, masuk atau daftarkan email dinasmu terlebih dahulu. Setelah masuk, kamu otomatis diarahkan kembali ke halaman ini.
              </p>
              <Link
                to="/login"
                state={{ from: "/aktivasi-mitra" }}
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
  );
}

export default AktivasiMitraPage;

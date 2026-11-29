import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound, ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { activatePartner } from "../../services/api.js";
import { humanizeError } from "../../utils/humanize.js";
import { Button, Card, Input, useToast } from "../../components/ui/index.js";

export function AktivasiMitraPage() {
  const navigate = useNavigate();
  const { isJuryMode } = useAuth();
  const { showToast } = useToast();

  const [inviteCode, setInviteCode] = useState("");
  const [aliasName, setAliasName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [activatedDept, setActivatedDept] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!inviteCode.trim() || !aliasName.trim() || !email.trim() || password.length < 8) {
      setError("Lengkapi kode undangan, nama petugas, email, dan sandi minimal 8 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await activatePartner({
        inviteCode: inviteCode.trim(),
        aliasName: aliasName.trim(),
        email: email.trim(),
        password,
      });
      const deptLabel = res?.departmentName || res?.departmentId || "Instansi Mitra";
      setActivatedDept(deptLabel);
      showToast({
        type: "success",
        title: "Akun mitra aktif",
        message: `Petugas ${deptLabel} berhasil didaftarkan. Silakan masuk.`,
      });
    } catch (err) {
      const msg = humanizeError(err);
      setError(msg);
      showToast({ type: "error", error: err });
    } finally {
      setSubmitting(false);
    }
  };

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
                Kode undangan telah terpakai. Masuk dengan email dan sandi yang baru dibuat untuk membuka Meja Kerja Dinas.
              </p>
              <Button
                type="button"
                variant="primary"
                size="md"
                className="w-full mt-1"
                onClick={() => navigate("/login")}
              >
                Masuk ke Meja Kerja Dinas
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              <Input
                label="Kode Undangan Instansi"
                placeholder="Contoh: INV-DISHUB-2027"
                value={inviteCode}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInviteCode(e.target.value)}
                required
                disabled={submitting || isJuryMode}
              />
              <Input
                label="Nama / Alias Petugas"
                placeholder="Contoh: Petugas Lapangan Dishub 01"
                value={aliasName}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAliasName(e.target.value)}
                required
                disabled={submitting || isJuryMode}
              />
              <Input
                label="Email Dinas"
                type="email"
                placeholder="petugas@dinas.go.id"
                value={email}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                required
                disabled={submitting || isJuryMode}
              />
              <Input
                label="Kata Sandi Baru (min. 8 karakter)"
                type="password"
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                required
                minLength={8}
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

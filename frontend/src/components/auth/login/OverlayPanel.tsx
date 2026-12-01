import { MascotBubble } from "./MascotBubble.tsx";

export type LoginViewMode = "masuk" | "daftar";

export interface OverlayPanelProps {
  mode: LoginViewMode;
  onToggleMode: (next: LoginViewMode) => void;
}

export function OverlayPanel({ mode, onToggleMode }: OverlayPanelProps) {
  const isMasuk = mode === "masuk";

  return (
    <div className={`lp-overlay${isMasuk ? "" : " lp-overlay--daftar"}`}>
      <div className="lp-overlay-copy">
        {isMasuk ? (
          <>
            <h2 className="lp-overlay-title">Warga baru?</h2>
            <p className="lp-overlay-text">
              Daftar dan laporkan jalan rusak, lampu mati, atau banjir di sekitarmu.
            </p>
            <button
              type="button"
              className="lp-overlay-btn"
              onClick={() => onToggleMode("daftar")}
            >
              Daftar warga
            </button>
          </>
        ) : (
          <>
            <h2 className="lp-overlay-title">Sudah punya akun?</h2>
            <p className="lp-overlay-text">
              Masuk untuk memantau laporanmu dan tanggapan dinas.
            </p>
            <button
              type="button"
              className="lp-overlay-btn"
              onClick={() => onToggleMode("masuk")}
            >
              Masuk
            </button>
          </>
        )}
      </div>
      <MascotBubble variant="desktop" />
    </div>
  );
}

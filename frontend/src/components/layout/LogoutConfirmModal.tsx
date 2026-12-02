import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { Button, Modal, useToast } from "../ui/index.js";

export const LOGOUT_CONFIRM_EVENT = "laporpak:confirm-logout";

export function requestLogoutConfirm() {
  window.dispatchEvent(new CustomEvent(LOGOUT_CONFIRM_EVENT));
}

export function LogoutConfirmModal() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleOpen = () => setOpen(true);
    window.addEventListener(LOGOUT_CONFIRM_EVENT, handleOpen);
    return () => window.removeEventListener(LOGOUT_CONFIRM_EVENT, handleOpen);
  }, []);

  if (!user) return null;

  const isDinas = user.role === "ADMIN_DINAS";
  const mascotPose = isDinas ? "bero-pose2" : "pipit-pose2";
  const displayName = isDinas
    ? user.departmentShortName || user.departmentName || "Akun Dinas"
    : user.aliasName;

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await signOut();
      setOpen(false);
      showToast({
        type: "info",
        mascot: isDinas ? "bero-pose1" : "pipit-pose2",
        title: "Sampai jumpa lagi!",
        message: `${displayName} sudah keluar. Masuk lagi kapan pun siap mengawal kota.`,
      });
      navigate("/", { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!submitting) setOpen(false);
      }}
      blocking={submitting}
      title="Keluar dari akun?"
      description={`Kamu akan keluar dari sesi ${displayName}. Draf laporan lokal di perangkat ini tetap aman.`}
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl border border-line bg-surface-2/70 p-3.5 flex items-center gap-3">
          <img
            src={`/mascots/${mascotPose}.webp`}
            alt={isDinas ? "Bero" : "Pipit"}
            width={56}
            height={56}
            className="size-14 rounded-full border border-line bg-surface object-contain p-0.5 shrink-0"
          />
          <p className="font-sans text-xs leading-relaxed text-fg-muted">
            {isDinas
              ? "Bero akan menyimpan antrean dinas tetap aman. Kamu perlu masuk ulang untuk menindak tiket."
              : "Pipit bakal kangen! Kamu perlu masuk lagi nanti untuk melapor, mendukung, atau cek uji publik."}
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2.5">
          <Button
            variant="secondary"
            size="md"
            disabled={submitting}
            onClick={() => setOpen(false)}
            className="flex-1 min-h-11"
          >
            Tetap Masuk
          </Button>
          <Button
            variant="danger"
            size="md"
            loading={submitting}
            leftIcon={<LogOut className="size-4" />}
            onClick={handleConfirm}
            className="flex-1 min-h-11"
          >
            Ya, Keluar
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export default LogoutConfirmModal;

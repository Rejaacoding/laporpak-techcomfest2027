import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, ChevronRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext.tsx";
import { getMyNotifications } from "../../services/api.js";
import { Skeleton } from "../ui/index.js";
import {
  countUnreadNotifications,
  formatRelativeWib,
  getLastReadNotificationsAt,
  markNotificationsReadNow,
  type UserNotificationItem,
} from "../../utils/notifications.ts";

export interface NotificationBellProps {
  compact?: boolean;
  className?: string;
}

export function NotificationBell({ compact = false, className = "" }: NotificationBellProps) {
  const navigate = useNavigate();
  const { user, accessToken, isJuryMode } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<UserNotificationItem[]>([]);
  const [lastReadMs, setLastReadMs] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const userKey = user?.aliasName ?? null;

  useEffect(() => {
    setLastReadMs(getLastReadNotificationsAt(userKey));
  }, [userKey]);

  const fetchNotifications = useCallback(async () => {
    if (!userKey || (!accessToken && !isJuryMode)) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const data = await getMyNotifications(accessToken);
      setItems(Array.isArray(data?.items) ? data.items : []);
    } catch {
      // Tetap tenang jika jaringan lambat; pengguna masih bisa buka halaman lain
    } finally {
      setLoading(false);
    }
  }, [userKey, accessToken, isJuryMode]);

  useEffect(() => {
    void fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!user) return null;

  const unreadCount = countUnreadNotifications(items, lastReadMs);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      void fetchNotifications();
      const newestMs = items[0]?.createdAt ? Date.parse(items[0].createdAt) : Date.now();
      const stamped = markNotificationsReadNow(userKey, Math.max(Date.now(), newestMs || 0));
      setLastReadMs(stamped);
    }
  };

  const handleSelectItem = (ticketId: string) => {
    setOpen(false);
    navigate(`/tiket/${ticketId}`);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `Notifikasi, ${unreadCount} kabar belum dibaca`
            : "Buka notifikasi laporan"
        }
        className={[
          "relative inline-flex items-center justify-center rounded-full border border-line bg-surface/85 backdrop-blur-md text-fg",
          "hover:bg-surface-2 hover:border-brand/50 active:scale-[0.95] transition duration-150 cursor-pointer",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          compact ? "size-9" : "size-10",
        ].join(" ")}
      >
        <Bell className={compact ? "size-4" : "size-[18px]"} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold leading-[18px] text-center shadow-sm"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Kabar laporanmu"
          className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-12 z-50 w-[calc(100vw-2rem)] sm:w-96 rounded-2xl border border-line bg-surface shadow-modal overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2 bg-surface-2/50">
            <div className="flex items-center gap-2">
              <img
                src="/mascots/pipit-pose1.webp"
                alt="Pipit"
                width={32}
                height={32}
                className="size-8 rounded-full border border-line bg-surface object-contain p-0.5 shrink-0"
              />
              <div>
                <p className="font-head font-bold text-sm text-fg leading-tight">
                  Kabar Laporanmu
                </p>
                <p className="font-sans text-[11px] text-fg-muted">
                  Tindak lanjut dinas &amp; status uji publik
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-sans text-fg-muted">
              <CheckCheck className="size-3.5 text-brand" aria-hidden="true" />
              Terbaca
            </span>
          </div>

          <div className="max-h-[60dvh] sm:max-h-96 overflow-y-auto divide-y divide-line">
            {loading && items.length === 0 ? (
              <div className="p-4 flex flex-col gap-3" aria-busy="true">
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            ) : items.length === 0 ? (
              <div className="px-5 py-7 text-center flex flex-col items-center gap-2.5">
                <img
                  src="/mascots/pipit-pose2.webp"
                  alt="Pipit menunggu kabar"
                  width={60}
                  height={60}
                  className="size-[60px] object-contain"
                />
                <p className="font-head font-semibold text-sm text-fg">
                  Belum ada kabar baru
                </p>
                <p className="font-sans text-xs text-fg-muted max-w-[260px] leading-relaxed">
                  Saat dinas menindak atau mengunggah foto perbaikan pada laporan yang kamu buat atau dukung, kabarnya langsung muncul di sini.
                </p>
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectItem(item.ticketId)}
                  className="w-full px-4 py-3 text-left hover:bg-surface-2/70 transition flex items-start gap-3 cursor-pointer focus-visible:outline-none focus-visible:bg-surface-2"
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-head font-semibold text-xs text-fg truncate">
                        {item.title}
                      </span>
                      <span className="font-sans text-[11px] text-fg-muted shrink-0">
                        {formatRelativeWib(item.createdAt)}
                      </span>
                    </div>
                    <p className="font-sans text-xs text-fg-muted leading-snug line-clamp-2">
                      {item.message}
                    </p>
                    <span className="font-sans text-[11px] font-medium text-brand truncate mt-0.5">
                      {item.ticketTitle}
                    </span>
                  </div>
                  <ChevronRight
                    className="size-4 text-fg-muted shrink-0 mt-1"
                    aria-hidden="true"
                  />
                </button>
              ))
            )}
          </div>

          <div className="border-t border-line bg-surface-2/40 px-4 py-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/profil");
              }}
              className="w-full text-center font-head font-semibold text-xs text-brand hover:underline cursor-pointer py-1"
            >
              Lihat seluruh riwayat di Profil
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;

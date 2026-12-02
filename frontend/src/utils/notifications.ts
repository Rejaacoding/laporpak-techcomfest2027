export interface UserNotificationItem {
  id: string;
  ticketId: string;
  ticketCode?: string;
  ticketTitle: string;
  relation: "reported" | "supported";
  action: string;
  toStatus: string | null;
  actorRole?: string | null;
  actorDisplayLabel?: string | null;
  title: string;
  message: string;
  createdAt: string;
}

const STORAGE_PREFIX = "laporpak:notif-read-at:";

export function getNotifStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

export function getLastReadNotificationsAt(
  userId?: string | null,
  storage?: Pick<Storage, "getItem"> | null
): number {
  if (!userId) return 0;
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return 0;
  try {
    const raw = store.getItem(getNotifStorageKey(userId));
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function markNotificationsReadNow(
  userId?: string | null,
  timestampMs = Date.now(),
  storage?: Pick<Storage, "setItem"> | null
): number {
  if (!userId) return timestampMs;
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store) return timestampMs;
  try {
    store.setItem(getNotifStorageKey(userId), String(timestampMs));
  } catch {
    // Abaikan jika storage dibatasi browser
  }
  return timestampMs;
}

export function countUnreadNotifications(
  items: Array<{ createdAt?: string | null }>,
  lastReadMs: number
): number {
  if (!Array.isArray(items) || items.length === 0) return 0;
  return items.reduce((acc, item) => {
    const ms = item?.createdAt ? Date.parse(item.createdAt) : NaN;
    if (!Number.isFinite(ms)) return acc;
    return ms > lastReadMs ? acc + 1 : acc;
  }, 0);
}

export function formatRelativeWib(iso?: string | null, nowMs = Date.now()): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const diffSec = Math.max(0, Math.floor((nowMs - ms) / 1000));
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return `${new Date(ms).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Jakarta",
  })}`;
}

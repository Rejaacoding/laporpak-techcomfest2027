import assert from "node:assert/strict";
import test from "node:test";
import {
  countUnreadNotifications,
  formatRelativeWib,
  getLastReadNotificationsAt,
  markNotificationsReadNow,
} from "../src/utils/notifications.ts";

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
  };
}

test("unread notification count tracks last-read watermark per user", () => {
  const storage = makeMemoryStorage();
  const items = [
    { createdAt: "2026-12-01T10:00:00.000Z" },
    { createdAt: "2026-12-01T11:30:00.000Z" },
    { createdAt: "2026-12-01T12:00:00.000Z" },
  ];

  assert.equal(getLastReadNotificationsAt("user-1", storage), 0);
  assert.equal(countUnreadNotifications(items, 0), 3);

  const readAt = Date.parse("2026-12-01T11:00:00.000Z");
  markNotificationsReadNow("user-1", readAt, storage);
  assert.equal(getLastReadNotificationsAt("user-1", storage), readAt);
  assert.equal(countUnreadNotifications(items, readAt), 2);

  // User lain tetap independen
  assert.equal(getLastReadNotificationsAt("user-2", storage), 0);
});

test("formatRelativeWib renders Indonesian relative timestamps", () => {
  const now = Date.parse("2026-12-01T12:00:00.000Z");
  assert.equal(formatRelativeWib("2026-12-01T11:59:40.000Z", now), "Baru saja");
  assert.equal(formatRelativeWib("2026-12-01T11:45:00.000Z", now), "15 menit lalu");
  assert.equal(formatRelativeWib("2026-12-01T09:00:00.000Z", now), "3 jam lalu");
  assert.equal(formatRelativeWib("2026-11-29T12:00:00.000Z", now), "2 hari lalu");
});

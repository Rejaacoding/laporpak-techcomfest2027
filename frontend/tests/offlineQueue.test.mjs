import test from "node:test";
import assert from "node:assert/strict";
import {
  enqueueOfflineReport,
  listOfflineReports,
  removeOfflineReport,
} from "../src/utils/offlineQueue.ts";

test("offlineQueue enqueues, lists, and removes reports cleanly in fallback mode", async () => {
  const key = "idem-offline-test-1";
  await enqueueOfflineReport({
    idempotencyKey: key,
    createdAt: "2026-11-28T00:00:00.000Z",
    payload: {
      title: "Jalan Berlubang Offline",
      description: "Disimpan saat sinyal terputus di lapangan.",
      category: "JALAN_BERLUBANG",
      lat: -7.265,
      lng: 112.742,
      gpsAccuracyMeters: 12,
      photoBase64: "data:image/webp;base64,AAAA",
      isLowQualityOverride: false,
      clientNsfwScore: 0,
    },
  });

  const queued = await listOfflineReports();
  assert.equal(queued.some((item) => item.idempotencyKey === key), true);

  await removeOfflineReport(key);
  const afterRemove = await listOfflineReports();
  assert.equal(afterRemove.some((item) => item.idempotencyKey === key), false);
});

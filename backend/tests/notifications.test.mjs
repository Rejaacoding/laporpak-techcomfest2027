import test from "node:test";
import assert from "node:assert/strict";
import { buildNotificationCopy } from "../src/services/me.service.js";

test("buildNotificationCopy handles DINAS_TRANSFER_TICKET action", () => {
  const copy = buildNotificationCopy(
    {
      action: "DINAS_TRANSFER_TICKET",
      toStatus: "OPEN",
      ticket: { departmentId: "DPU_SBY" },
    },
    "reported"
  );
  assert.equal(copy.title, "Laporan dialihkan ke dinas terkait");
  assert.match(copy.message, /Dinas PU Surabaya/);
});

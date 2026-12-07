import test from "node:test";
import assert from "node:assert/strict";
import {
  projectCoordToMapPercent,
  buildDinasTicketActions,
  computeDinasQueueCounts,
  formatSlaRemaining,
  mapRaporResponse,
} from "../src/utils/ticketMappers.ts";
import { buildToastPayload, humanizeError } from "../src/utils/humanize.js";

test("projectCoordToMapPercent clamps out-of-bounds and NaN safely", () => {
  const center = projectCoordToMapPercent(-7.349, 112.728);
  assert.ok(center.mapX > 20 && center.mapX < 80);
  assert.ok(center.mapY > 20 && center.mapY < 80);

  const extreme = projectCoordToMapPercent(-99, 999);
  assert.equal(extreme.mapX, 96);
  assert.equal(extreme.mapY, 96);

  const fallback = projectCoordToMapPercent(Number.NaN, Number.NaN);
  assert.equal(Number.isNaN(fallback.mapX), false);
  assert.equal(Number.isNaN(fallback.mapY), false);
});

test("buildDinasTicketActions enforces 12h Darurat window and 1x transfer", () => {
  const now = Date.parse("2026-11-27T12:00:00Z");
  const openRecent = {
    id: "t1",
    status: "OPEN",
    category: "JALAN_AMBLES",
    syncedAt: new Date(now - 2 * 3600 * 1000).toISOString(),
    transferCount: 0,
    appealUsed: false,
  };
  const actsRecent = buildDinasTicketActions(openRecent, now);
  assert.equal(actsRecent.find((a) => a.id === "transfer")?.disabled, false);
  assert.equal(actsRecent.find((a) => a.id === "reject-spam")?.disabled, false);

  const openExpired = { ...openRecent, syncedAt: new Date(now - 13 * 3600 * 1000).toISOString() };
  const actsExpired = buildDinasTicketActions(openExpired, now);
  assert.equal(actsExpired.find((a) => a.id === "transfer")?.disabled, true);
  assert.equal(actsExpired.find((a) => a.id === "reject-spam")?.disabled, true);
  assert.ok(actsExpired.find((a) => a.id === "transfer")?.disabledReason);

  const transferredOnce = { ...openRecent, transferCount: 1 };
  const actsTransferred = buildDinasTicketActions(transferredOnce, now);
  assert.equal(actsTransferred.find((a) => a.id === "transfer")?.disabled, true);
});

test("computeDinasQueueCounts aggregates queue filter counts", () => {
  const counts = computeDinasQueueCounts([
    { status: "OVERDUE" },
    { status: "OVERDUE" },
    { status: "DISPUTED" },
    { status: "ESCALATED" },
    { status: "PENDING_VALIDATION" },
    { status: "CLOSED" },
    { status: "AUTO_CLOSED" },
    { status: "OPEN" },
  ]);
  assert.deepEqual(counts, {
    ALL: 8,
    OVERDUE: 2,
    DISPUTED: 1,
    ESCALATED: 1,
    PENDING_VALIDATION: 1,
    CLOSED: 2,
  });
});

test("mapRaporResponse handles empty clusters and zero totals without NaN", () => {
  const mapped = mapRaporResponse({
    scoreExplanation: "Mulai 80",
    departments: [
      {
        id: "DPU",
        code: "DPU",
        name: "Dinas PU Bina Marga",
        shortName: "Dinas PU",
        integrityScore: 80,
        totalTickets: 0,
        totalResolved: 0,
        onTimeResolved: 0,
        slaOnTimeRatio: 1,
        overdueCount: 0,
        chronicOverdueCnt: 0,
        isChronicWarning: false,
        escalatedCount: 0,
        outOfScopeCount: 0,
        outOfScopeRatio: 0,
        outOfScopeWarning: false,
        rejectedSpamCount: 0,
        rejectedSpamRatio: 0,
        rejectedSpamWarning: false,
        disputedCount: 1,
        averageRating: 4.5,
        ratingCount: 2,
        recentRatings: [],
      },
    ],
    clusterPoints: [],
  });
  assert.equal(mapped.clusters.length, 0);
  assert.equal(mapped.departments[0].outOfScopePct, 0);
  assert.equal(mapped.departments[0].slaCompliance, "100.0%");
  assert.equal(mapped.departments[0].disputedCount, 1);
  assert.equal(mapped.departments[0].ratingAverage, 4.5);
  assert.equal(mapped.departments[0].ratingCount, 2);
});

test("buildToastPayload preserves title and sanitizes technical error", () => {
  const payload = buildToastPayload({
    type: "error",
    title: "Gagal Menyimpan",
    error: new Error("500 Prisma P2002"),
  });
  assert.equal(payload.title, "Gagal Menyimpan");
  assert.equal(/500|prisma/i.test(payload.message), false);
});

test("formatSlaRemaining formats multi-day remaining with hari unit and tracks validation/dispute timers", () => {
  const now = Date.parse("2026-12-07T12:00:00Z");
  const multiDay = formatSlaRemaining(
    { status: "IN_PROGRESS", slaDeadline: new Date(now + (49 * 3600 + 5 * 60) * 1000).toISOString() },
    now
  );
  assert.equal(multiDay.text, "Sisa 2h 01:05:00");

  const pending = formatSlaRemaining(
    { status: "PENDING_VALIDATION", validationStartedAt: new Date(now - 7 * 3600 * 1000).toISOString() },
    now
  );
  assert.equal(pending.text, "Uji Publik 7j / 48j");

  const disputed = formatSlaRemaining(
    { status: "DISPUTED", disputedAt: new Date(now - 4 * 3600 * 1000).toISOString() },
    now
  );
  assert.equal(disputed.text, "Jeda 20:00:00");
});

test("humanizeError keeps specific backend Indonesian messages while blocking leaks", () => {
  const specific = humanizeError({
    status: 409,
    code: "VERSION_CONFLICT",
    data: { error: { code: "VERSION_CONFLICT", message: "Kamu sudah mendukung prioritas laporan ini." } },
  });
  assert.equal(specific, "Kamu sudah mendukung prioritas laporan ini.");

  const leaked = humanizeError({
    status: 500,
    code: "INTERNAL_ERROR",
    data: { error: { code: "INTERNAL_ERROR", message: "Prisma P2002 unique constraint" } },
  });
  assert.equal(/prisma|p2002/i.test(leaked), false);
});

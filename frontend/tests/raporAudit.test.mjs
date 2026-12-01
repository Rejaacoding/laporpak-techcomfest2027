import test from "node:test";
import assert from "node:assert/strict";
import {
  buildRaporLedgerSummary,
  computeSimulatedScore,
  formatDepartmentOnTimeRate,
  formatScoreDeltaFromInitial,
} from "../src/utils/raporAudit.ts";

test("buildRaporLedgerSummary reconciles totals honestly and avoids fake 100% when zero resolved", () => {
  const summary = buildRaporLedgerSummary(
    [
      {
        id: "DPU",
        name: "Dinas PU",
        mobileName: "Dinas PU",
        fullName: "Dinas PU Bina Marga",
        scope: "Jalan",
        score: 77,
        slaCompliance: "100.0%",
        overdueEscalated: "2 / 0",
        chronicCount: 0,
        disputedCount: 0,
        isChronicOverdue: false,
        outOfScopePct: 0,
        rejectedSpamPct: 0,
        totalTickets: 10,
        totalResolved: 0,
        onTimeResolved: 0,
        overdueCount: 2,
        escalatedCount: 0,
        outOfScopeWarning: false,
        rejectedSpamWarning: false,
        ratingAverage: 5,
        ratingCount: 1,
        recentRatings: [],
      },
      {
        id: "DLH",
        name: "DLH",
        mobileName: "DLH",
        fullName: "Dinas Lingkungan Hidup",
        scope: "Sampah",
        score: 77,
        slaCompliance: "100.0%",
        overdueEscalated: "2 / 1",
        chronicCount: 0,
        disputedCount: 0,
        isChronicOverdue: false,
        outOfScopePct: 0,
        rejectedSpamPct: 0,
        totalTickets: 5,
        totalResolved: 0,
        onTimeResolved: 0,
        overdueCount: 2,
        escalatedCount: 1,
        outOfScopeWarning: false,
        rejectedSpamWarning: false,
        ratingAverage: null,
        ratingCount: 0,
        recentRatings: [],
      },
    ],
    11,
    2
  );

  assert.equal(summary.totalTickets, 15);
  assert.equal(summary.overdueCount, 4);
  assert.equal(summary.escalatedCount, 1);
  assert.equal(summary.onTimeRateLabel, "-");
  assert.equal(formatDepartmentOnTimeRate({ totalResolved: 0, slaCompliance: "100.0%" }), "-");
  assert.equal(formatDepartmentOnTimeRate({ totalResolved: 3, slaCompliance: "66.7%" }), "66.7%");
});

test("computeSimulatedScore applies exact two-way score rules and clamps to 0..100", () => {
  assert.equal(computeSimulatedScore([]), 80);
  assert.equal(computeSimulatedScore(["on_time", "auto_close", "overdue"]), 79);
  assert.equal(computeSimulatedScore(["overdue_high", "escalated"]), 69);
  assert.equal(computeSimulatedScore(Array(15).fill("on_time")), 100);
  assert.equal(computeSimulatedScore(Array(20).fill("overdue_high")), 0);

  const neg = formatScoreDeltaFromInitial(77);
  assert.equal(neg.delta, -3);
  assert.equal(neg.tone, "negative");
});

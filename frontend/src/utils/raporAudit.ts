import type { RaporDinasCardView } from "./ticketMappers.ts";

export const RAPOR_INITIAL_SCORE = 80;

export interface ScoreScenario {
  id: "on_time" | "auto_close" | "overdue" | "overdue_high" | "escalated";
  label: string;
  delta: number;
  actor: "Warga + Dinas" | "Sistem" | "Dinas" | "Dukungan Warga";
  explanation: string;
}

/**
 * Exact two-way scoring rules matching backend/src/shared/constants.js (SCORE_RULES).
 */
export const RAPOR_SCORE_SCENARIOS: ScoreScenario[] = [
  {
    id: "on_time",
    label: "Selesai tepat waktu dan dikonfirmasi warga",
    delta: 2,
    actor: "Warga + Dinas",
    explanation: "Bonus +2 hanya cair setelah warga di sekitar lokasi ikut mengonfirmasi perbaikan.",
  },
  {
    id: "auto_close",
    label: "Ditutup otomatis 72 jam tanpa cek warga",
    delta: 0,
    actor: "Sistem",
    explanation: "Laporan tetap tutup, tetapi dinas tidak mendapat tambahan poin karena tanpa verifikasi warga.",
  },
  {
    id: "overdue",
    label: "Melewati batas waktu penanganan",
    delta: -3,
    actor: "Dinas",
    explanation: "Nilai langsung dipotong 3 poin begitu hitung mundur tenggat habis.",
  },
  {
    id: "overdue_high",
    label: "Terlambat padahal >= 10 warga mendukung",
    delta: -6,
    actor: "Dukungan Warga",
    explanation: "Dukungan prioritas dari 10 warga atau lebih menggandakan potongan menjadi -6 poin.",
  },
  {
    id: "escalated",
    label: "Dibantah warga lalu naik ke pengawasan",
    delta: -5,
    actor: "Warga + Dinas",
    explanation: "Klaim selesai yang dibantah warga dan gagal dituntaskan memotong 5 poin.",
  },
];

export interface RaporLedgerSummary {
  totalTickets: number;
  totalResolved: number;
  onTimeResolved: number;
  overdueCount: number;
  escalatedCount: number;
  onTimeRateLabel: string;
  findingHeadline: string;
}

export function buildRaporLedgerSummary(
  departments: RaporDinasCardView[],
  activeCount: number,
  pendingValidationCount: number
): RaporLedgerSummary {
  const totalTickets = departments.reduce((sum, d) => sum + d.totalTickets, 0);
  const totalResolved = departments.reduce((sum, d) => sum + d.totalResolved, 0);
  const onTimeResolved = departments.reduce((sum, d) => sum + d.onTimeResolved, 0);
  const overdueCount = departments.reduce((sum, d) => sum + d.overdueCount, 0);
  const escalatedCount = departments.reduce((sum, d) => sum + d.escalatedCount, 0);

  const onTimeRateLabel =
    totalResolved > 0 ? `${((onTimeResolved / totalResolved) * 100).toFixed(1)}%` : "-";

  let findingHeadline: string;
  if (totalTickets === 0) {
    findingHeadline = "Belum ada laporan tercatat pada wilayah Surabaya dan Sidoarjo.";
  } else if (overdueCount > 0 && pendingValidationCount > 0) {
    findingHeadline = `${overdueCount} laporan melewati tenggat dan ${pendingValidationCount} hasil perbaikan menunggu cek warga di lapangan.`;
  } else if (overdueCount > 0) {
    findingHeadline = `${overdueCount} dari ${totalTickets} laporan sedang melewati tenggat. ${activeCount} laporan masih dalam penanganan aktif.`;
  } else if (pendingValidationCount > 0) {
    findingHeadline = `Tidak ada laporan terlambat. ${pendingValidationCount} perbaikan selesai menunggu konfirmasi warga sekitar.`;
  } else {
    findingHeadline = `${totalResolved} dari ${totalTickets} laporan sudah tuntas, ${activeCount} masih dipantau sesuai tenggat.`;
  }

  return {
    totalTickets,
    totalResolved,
    onTimeResolved,
    overdueCount,
    escalatedCount,
    onTimeRateLabel,
    findingHeadline,
  };
}

export function formatDepartmentOnTimeRate(dinas: Pick<RaporDinasCardView, "totalResolved" | "slaCompliance">): string {
  return dinas.totalResolved > 0 ? dinas.slaCompliance : "-";
}

export function formatScoreDeltaFromInitial(score: number): {
  delta: number;
  label: string;
  tone: "positive" | "negative" | "neutral";
} {
  const delta = Math.round(score - RAPOR_INITIAL_SCORE);
  if (delta > 0) {
    return { delta, label: `+${delta} dari awal ${RAPOR_INITIAL_SCORE}`, tone: "positive" };
  }
  if (delta < 0) {
    return { delta, label: `${delta} dari awal ${RAPOR_INITIAL_SCORE}`, tone: "negative" };
  }
  return { delta: 0, label: `masih di modal awal ${RAPOR_INITIAL_SCORE}`, tone: "neutral" };
}

export function computeSimulatedScore(scenarioIds: Array<ScoreScenario["id"]>): number {
  const byId = new Map(RAPOR_SCORE_SCENARIOS.map((item) => [item.id, item.delta]));
  const total = scenarioIds.reduce(
    (score, id) => score + (byId.get(id) ?? 0),
    RAPOR_INITIAL_SCORE
  );
  return Math.max(0, Math.min(100, total));
}

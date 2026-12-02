import { prisma } from "../lib/prisma.js";
import { getJurySecret, safeEqual, signJurySession } from "../lib/crypto.js";
import { invalidatePublicCaches } from "../lib/redis.js";
import { AppError } from "../lib/errors.js";
import { JURY_ROLE_USER_MAP } from "../middlewares/auth.middleware.js";
import { evaluateTicketLazy } from "./lazy-eval.service.js";
import { seedDemoData } from "../../../prisma/seed-core.js";

const VISIBLE_JURY_ROLES = [
  "WARGA_PELAPOR",
  "WARGA_VALIDATOR",
  "WARGA_VALIDATOR_2",
  "WARGA_BARU",
  "ADMIN_DISHUB_SBY",
  "ADMIN_DPU_SBY",
  "ADMIN_DLH_SBY",
  "ADMIN_SATPOLPP_SBY",
  "ADMIN_DISHUB_SDA",
  "ADMIN_DPU_SDA",
  "ADMIN_DLH_SDA",
  "ADMIN_SATPOLPP_SDA",
];

export function createJurySession(juryToken) {
  const expected = getJurySecret();
  if (!safeEqual(juryToken, expected)) {
    throw new AppError(401, "UNAUTHORIZED", "Token simulasi juri tidak valid.");
  }
  const session = signJurySession("WARGA_PELAPOR");
  return {
    ...session,
    availableRoles: VISIBLE_JURY_ROLES.filter((role) => Boolean(JURY_ROLE_USER_MAP[role])),
  };
}

export async function simulateTicketTimeShift({ ticketId, shiftHours }) {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new AppError(404, "NOT_FOUND");
  if (!ticket.isDemoData) {
    throw new AppError(403, "JURY_REAL_DATA_BLOCKED");
  }

  const deltaMs = shiftHours * 3600 * 1000;
  const shiftBack = (dt) => (dt ? new Date(new Date(dt).getTime() - deltaMs) : null);

  await prisma.ticket.update({
    where: { id: ticket.id },
    data: {
      syncedAt: shiftBack(ticket.syncedAt),
      slaDeadline: shiftBack(ticket.slaDeadline),
      validationStartedAt: shiftBack(ticket.validationStartedAt),
      disputedAt: shiftBack(ticket.disputedAt),
      version: { increment: 1 },
    },
  });

  const updated = await evaluateTicketLazy(ticket.id);
  await invalidatePublicCaches();

  return {
    id: updated.id,
    ticketId: updated.id,
    code: updated.code,
    status: updated.status,
    previousStatus: ticket.status,
    currentStatus: updated.status,
    slaDeadline: updated.slaDeadline,
    validationStartedAt: updated.validationStartedAt,
    disputedAt: updated.disputedAt,
    isChronicOverdue: updated.isChronicOverdue,
    shiftedHours: shiftHours,
    lazyEvaluated: true,
  };
}

export async function resetDemoData() {
  const summary = await seedDemoData(prisma, { resetOnlyDemo: true });
  await invalidatePublicCaches();
  return {
    ...summary,
    reset: true,
    departmentsReset: summary.departmentsSeeded,
    cacheCleared: true,
  };
}

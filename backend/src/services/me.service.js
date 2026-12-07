import { prisma } from "../lib/prisma.js";
import { DEPARTMENTS } from "../shared/constants.js";
import { getPublicCacheVersion, redis } from "../lib/redis.js";

function deptLabel(departmentId) {
  return DEPARTMENTS[departmentId]?.shortName || DEPARTMENTS[departmentId]?.name || departmentId || "Dinas";
}

export function buildNotificationCopy(log, relation) {
  const relText = relation === "reported" ? "Laporanmu" : "Laporan yang kamu dukung";
  const dept = deptLabel(log.ticket?.departmentId);

  if (log.action === "DINAS_TRANSFER_TICKET" || log.action === "TRANSFER") {
    return {
      title: "Laporan dialihkan ke dinas terkait",
      message: `${relText} diteruskan ke ${dept}.`,
    };
  }

  switch (log.toStatus) {
    case "IN_PROGRESS":
      return {
        title: `${dept} mulai menindak`,
        message: `${relText} sedang dikerjakan petugas di lapangan.`,
      };
    case "PENDING_VALIDATION":
      return {
        title: "Foto perbaikan siap diuji publik!",
        message: `${dept} mengunggah bukti selesai. Cek hasilnya di halaman tiket.`,
      };
    case "CLOSED":
    case "AUTO_CLOSED":
      return {
        title: "Laporan dinyatakan tuntas",
        message: `${relText} telah selesai dan ditutup.`,
      };
    case "DISPUTED":
      return {
        title: "Ada bantahan pada foto perbaikan",
        message: `${relText} dibantah warga dan dikembalikan ke ${dept}.`,
      };
    case "OUT_OF_SCOPE":
      return {
        title: "Di luar wewenang dinas",
        message: log.note || `${relText} ditandai di luar cakupan wewenang ${dept}.`,
      };
    case "REJECTED_SPAM":
      return {
        title: "Laporan ditolak dinas",
        message: log.note || `${relText} tidak dapat diproses.`,
      };
    case "ESCALATED":
      return {
        title: "Laporan dieskalasi pengawasan",
        message: `${relText} masuk pengawasan eskalasi karena melewati batas penyelesaian.`,
      };
    case "OVERDUE":
      return {
        title: "Tenggat dinas terlampaui",
        message: `${dept} melewati batas waktu penanganan pada ${relText.toLowerCase()}.`,
      };
    default:
      return {
        title: "Pembaruan status laporan",
        message: log.note || `${relText} diperbarui oleh ${log.actorDisplayLabel || dept}.`,
      };
  }
}

export async function getMyActivity(user) {
  const [reportedRows, supportRows, validationRows] = await Promise.all([
    prisma.ticket.findMany({
      where: { reporterId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        code: true,
        title: true,
        category: true,
        status: true,
        departmentId: true,
        supportCount: true,
        slaDeadline: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.ticketSupport.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        ticket: {
          select: {
            id: true,
            code: true,
            title: true,
            category: true,
            status: true,
            departmentId: true,
            supportCount: true,
            slaDeadline: true,
            updatedAt: true,
          },
        },
      },
    }),
    prisma.ticketValidation.findMany({
      where: { validatorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        ticket: {
          select: {
            id: true,
            code: true,
            title: true,
            category: true,
            status: true,
            departmentId: true,
            updatedAt: true,
          },
        },
      },
    }),
  ]);

  const reported = reportedRows.map((t) => ({
    ...t,
    departmentLabel: deptLabel(t.departmentId),
  }));

  const supported = supportRows
    .filter((row) => Boolean(row.ticket))
    .map((row) => ({
      id: row.id,
      supportedAt: row.createdAt,
      ticket: {
        ...row.ticket,
        departmentLabel: deptLabel(row.ticket.departmentId),
      },
    }));

  const validations = validationRows
    .filter((row) => Boolean(row.ticket))
    .map((row) => ({
      id: row.id,
      type: row.type,
      validationRound: row.validationRound,
      createdAt: row.createdAt,
      ticket: {
        ...row.ticket,
        departmentLabel: deptLabel(row.ticket.departmentId),
      },
    }));

  return {
    reported,
    supported,
    validations,
    counts: {
      reported: reported.length,
      supported: supported.length,
      validations: validations.length,
    },
  };
}

function buildDinasNotificationCopy(log) {
  const actor = log.actorDisplayLabel || "Warga";
  if (log.action === "TICKET_CREATED" || log.action === "CREATE_TICKET") {
    return {
      title: "Laporan baru masuk antrean",
      message: `${actor} mengirim laporan baru ke wilayah tugas instansimu.`,
    };
  }
  if (log.action === "DINAS_TRANSFER_TICKET" || log.action === "TRANSFER") {
    return {
      title: "Tiket dialihkan ke instansimu",
      message: log.note || "Ada laporan lintas instansi yang diteruskan untuk ditindak.",
    };
  }
  switch (log.toStatus) {
    case "DISPUTED":
      return {
        title: "Warga membantah foto perbaikan!",
        message: `${actor} mengunggah bukti bantahan. Wajib respons maksimal 24 jam.`,
      };
    case "ESCALATED":
      return {
        title: "Tiket masuk eskalasi pengawasan",
        message: "Laporan memerlukan penyelesaian disertai Berita Acara resmi.",
      };
    case "OVERDUE":
      return {
        title: "Tenggat SLA terlampaui",
        message: "Segera proses dan selesaikan laporan untuk mencegah penalti lanjutan.",
      };
    case "CLOSED":
      return {
        title: "Perbaikan diverifikasi tuntas warga",
        message: "Kuorum uji publik terpenuhi dan poin kinerja instansi diperbarui.",
      };
    default:
      return {
        title: "Aktivitas tiket instansi",
        message: log.note || `Status tiket diperbarui oleh ${actor}.`,
      };
  }
}

export async function getMyNotifications(user) {
  if (user.role === "ADMIN_DINAS" && user.departmentId) {
    const logs = await prisma.auditLog.findMany({
      where: {
        ticket: { departmentId: user.departmentId },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        ticket: {
          select: {
            id: true,
            code: true,
            title: true,
            status: true,
            departmentId: true,
          },
        },
      },
    });

    const items = logs
      .filter((log) => Boolean(log.ticket))
      .map((log) => {
        const copy = buildDinasNotificationCopy(log);
        return {
          id: log.id,
          ticketId: log.ticket.id,
          ticketCode: log.ticket.code,
          ticketTitle: log.ticket.title,
          toStatus: log.toStatus,
          action: log.action,
          actorRole: log.actorRole,
          actorDisplayLabel: log.actorDisplayLabel,
          relation: "reported",
          title: copy.title,
          message: copy.message,
          createdAt: log.createdAt,
        };
      });

    return { items, total: items.length };
  }

  const relatedTickets = await prisma.ticket.findMany({
    where: {
      OR: [
        { reporterId: user.id },
        { supports: { some: { userId: user.id } } },
      ],
    },
    select: { id: true, reporterId: true },
    take: 60,
  });

  if (relatedTickets.length === 0) {
    return { items: [], total: 0 };
  }

  const relationByTicketId = new Map(
    relatedTickets.map((t) => [t.id, t.reporterId === user.id ? "reported" : "supported"])
  );
  const ticketIds = relatedTickets.map((t) => t.id);

  const logs = await prisma.auditLog.findMany({
    where: {
      ticketId: { in: ticketIds },
      action: { notIn: ["CREATE_TICKET", "TICKET_CREATED"] },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
    include: {
      ticket: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
          departmentId: true,
        },
      },
    },
  });

  const items = logs
    .filter((log) => Boolean(log.ticket))
    .map((log) => {
      const relation = relationByTicketId.get(log.ticketId) || "supported";
      const copy = buildNotificationCopy(log, relation);
      return {
        id: log.id,
        ticketId: log.ticket.id,
        ticketCode: log.ticket.code,
        ticketTitle: log.ticket.title,
        toStatus: log.toStatus,
        action: log.action,
        actorRole: log.actorRole,
        actorDisplayLabel: log.actorDisplayLabel,
        relation,
        title: copy.title,
        message: copy.message,
        createdAt: log.createdAt,
      };
    });

  return { items, total: items.length };
}

export async function getRecentPublicActivity(limit = 6) {
  const safeLimit = Math.max(1, Math.min(12, Number(limit) || 6));
  const ver = await getPublicCacheVersion();
  const cacheKey = `cache:v${ver}:activity:recent:${safeLimit}`;
  const cached = await redis.safeGetJson(cacheKey);
  if (cached) return cached;

  const logs = await prisma.auditLog.findMany({
    where: {
      ticket: { status: { not: "REJECTED_SPAM" } },
    },
    orderBy: { createdAt: "desc" },
    take: safeLimit * 2,
    include: {
      ticket: {
        select: {
          id: true,
          code: true,
          title: true,
          status: true,
          departmentId: true,
        },
      },
    },
  });

  // Deduplikasi per tiket agar feed bervariasi lintas kejadian
  const seenTickets = new Set();
  const items = [];
  for (const log of logs) {
    if (!log.ticket || seenTickets.has(log.ticket.id)) continue;
    seenTickets.add(log.ticket.id);
    const dept = DEPARTMENTS[log.ticket.departmentId];
    items.push({
      id: log.id,
      ticketId: log.ticket.id,
      ticketCode: log.ticket.code,
      ticketTitle: log.ticket.title,
      status: log.toStatus || log.ticket.status,
      departmentLabel: dept?.shortName || log.ticket.departmentId,
      regionLabel: dept?.regionLabel || (log.ticket.departmentId.endsWith("_SDA") ? "Kab. Sidoarjo" : "Kota Surabaya"),
      actorRole: log.actorRole,
      actorDisplayLabel: log.actorDisplayLabel,
      summary: log.note || `${log.actorDisplayLabel} memperbarui status laporan.`,
      createdAt: log.createdAt,
    });
    if (items.length >= safeLimit) break;
  }

  const payload = { items, total: items.length };
  await redis.safeSetJson(cacheKey, payload, 20);
  return payload;
}

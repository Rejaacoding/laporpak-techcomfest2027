import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import {
  CATEGORIES,
  DEPARTMENTS,
  resolveDepartmentForTicket,
  roundPublicCoord,
} from "../backend/src/shared/constants.js";
import { computeActorPublicRef, computeAuditHash } from "../backend/src/lib/crypto.js";

const LEGACY_DEPARTMENT_IDS = ["DISHUB", "DPU", "DLH", "SATPOLPP"];
const LEGACY_DEMO_ADMIN_IDS = [
  "demo-admin-dishub",
  "demo-admin-dpu",
  "demo-admin-dlh",
  "demo-admin-satpolpp",
];

const DEMO_USERS = [
  { id: "demo-admin-dishub-sby", email: "dishub.sby@laporpak.id", aliasName: "Admin-Dishub-SBY", role: "ADMIN_DINAS", departmentId: "DISHUB_SBY", isVerifiedPartner: true, trustScore: 1.0, hasGraduatedToOne: false },
  { id: "demo-admin-dpu-sby", email: "dpu.sby@laporpak.id", aliasName: "Admin-DPU-SBY", role: "ADMIN_DINAS", departmentId: "DPU_SBY", isVerifiedPartner: true, trustScore: 1.0, hasGraduatedToOne: false },
  { id: "demo-admin-dlh-sby", email: "dlh.sby@laporpak.id", aliasName: "Admin-DLH-SBY", role: "ADMIN_DINAS", departmentId: "DLH_SBY", isVerifiedPartner: true, trustScore: 1.0, hasGraduatedToOne: false },
  { id: "demo-admin-satpolpp-sby", email: "satpolpp.sby@laporpak.id", aliasName: "Admin-SatpolPP-SBY", role: "ADMIN_DINAS", departmentId: "SATPOLPP_SBY", isVerifiedPartner: true, trustScore: 1.0, hasGraduatedToOne: false },
  { id: "demo-admin-dishub-sda", email: "dishub.sda@laporpak.id", aliasName: "Admin-Dishub-SDA", role: "ADMIN_DINAS", departmentId: "DISHUB_SDA", isVerifiedPartner: true, trustScore: 1.0, hasGraduatedToOne: false },
  { id: "demo-admin-dpu-sda", email: "dpu.sda@laporpak.id", aliasName: "Admin-DPU-SDA", role: "ADMIN_DINAS", departmentId: "DPU_SDA", isVerifiedPartner: true, trustScore: 1.0, hasGraduatedToOne: false },
  { id: "demo-admin-dlh-sda", email: "dlh.sda@laporpak.id", aliasName: "Admin-DLH-SDA", role: "ADMIN_DINAS", departmentId: "DLH_SDA", isVerifiedPartner: true, trustScore: 1.0, hasGraduatedToOne: false },
  { id: "demo-admin-satpolpp-sda", email: "satpolpp.sda@laporpak.id", aliasName: "Admin-SatpolPP-SDA", role: "ADMIN_DINAS", departmentId: "SATPOLPP_SDA", isVerifiedPartner: true, trustScore: 1.0, hasGraduatedToOne: false },
  { id: "demo-warga-pelapor", email: "warga.pelapor@laporpak.id", aliasName: "Warga-Delta-402", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.2, hasGraduatedToOne: true },
  { id: "demo-warga-validator", email: "warga.validator@laporpak.id", aliasName: "Warga-Surya-108", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.1, hasGraduatedToOne: true },
  { id: "demo-warga-baru", email: "warga.baru@laporpak.id", aliasName: "Warga-Waru-501", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 0.5, hasGraduatedToOne: false },
  { id: "demo-warga-2", email: "warga.2@laporpak.id", aliasName: "Warga-Brantas-201", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.3, hasGraduatedToOne: true },
  { id: "demo-warga-3", email: "warga.3@laporpak.id", aliasName: "Warga-Tunjungan-202", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.0, hasGraduatedToOne: true },
  { id: "demo-warga-4", email: "warga.4@laporpak.id", aliasName: "Warga-Kencana-203", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.4, hasGraduatedToOne: true },
  { id: "demo-warga-5", email: "warga.5@laporpak.id", aliasName: "Warga-Kenjeran-304", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.2, hasGraduatedToOne: true },
  { id: "demo-warga-6", email: "warga.6@laporpak.id", aliasName: "Warga-Rungkut-305", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.1, hasGraduatedToOne: true },
  { id: "demo-warga-7", email: "warga.7@laporpak.id", aliasName: "Warga-Sedati-306", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.0, hasGraduatedToOne: true },
  { id: "demo-warga-8", email: "warga.8@laporpak.id", aliasName: "Warga-Buduran-307", role: "WARGA", departmentId: null, isVerifiedPartner: false, trustScore: 1.2, hasGraduatedToOne: true },
];

// 34 tiket nyata wilayah Surabaya & Sidoarjo mencakup seluruh 10 status & 8 instansi wilayah (semua punya tuntas + ulasan).
// PRD v3.4 #28: demo-warga-pelapor HANYA memegang 2 tiket aktif (seed-tkt-01 & seed-tkt-02 jam ke-50).
const SEED_TICKETS = [
  { id: "seed-tkt-01", code: "LPK-2026-1001", title: "Jalan Berlubang Depan Alun-Alun Sidoarjo", category: "JALAN_BERLUBANG", status: "OPEN", reporterId: "demo-warga-pelapor", lat: -7.4468, lng: 112.7183, ageHours: 2 },
  { id: "seed-tkt-02", code: "LPK-2026-1002", title: "Lampu PJU Mati Bundaran Waru (Jam ke-50 Uji Publik)", category: "PJU_MATI", status: "PENDING_VALIDATION", reporterId: "demo-warga-pelapor", lat: -7.3502, lng: 112.7289, ageHours: 60, validationElapsedHours: 50, repairDistanceMeters: 18 },
  { id: "seed-tkt-03", code: "LPK-2026-1003", title: "Jalan Ambles Parah Jl. Ahmad Yani Surabaya", category: "JALAN_AMBLES", status: "OPEN", reporterId: "demo-warga-2", lat: -7.3167, lng: 112.7351, ageHours: 3 },
  { id: "seed-tkt-04", code: "LPK-2026-1004", title: "Kabel Menjuntai Rendah Jl. Raya Darmo", category: "KABEL_MENJUNTAI", status: "OPEN", reporterId: "demo-warga-2", lat: -7.2892, lng: 112.7398, ageHours: 1 },
  { id: "seed-tkt-05", code: "LPK-2026-1005", title: "Pohon Tumbang Halang Jalur Rungkut Industri", category: "POHON_TUMBANG", status: "IN_PROGRESS", reporterId: "demo-warga-3", lat: -7.3285, lng: 112.7615, ageHours: 5 },
  { id: "seed-tkt-06", code: "LPK-2026-1006", title: "Tumpukan Sampah Liar Pasar Larangan Sidoarjo", category: "SAMPAH_LIAR", status: "IN_PROGRESS", reporterId: "demo-warga-3", lat: -7.4601, lng: 112.7142, ageHours: 12 },
  { id: "seed-tkt-07", code: "LPK-2026-1007", title: "Saluran Drainase Tersumbat Jl. Mayjen Sungkono", category: "SALURAN_TERSUMBAT", status: "IN_PROGRESS", reporterId: "demo-warga-4", lat: -7.2889, lng: 112.7072, ageHours: 10 },
  { id: "seed-tkt-08", code: "LPK-2026-1008", title: "Reklame Liar Miring Jl. Basuki Rahmat", category: "REKLAME_LIAR", status: "OPEN", reporterId: "demo-warga-4", lat: -7.2662, lng: 112.7421, ageHours: 4 },
  { id: "seed-tkt-09", code: "LPK-2026-1009", title: "Aspal Berlubang Dalam Jl. Raya Gedangan", category: "JALAN_BERLUBANG", status: "OVERDUE", reporterId: "demo-warga-2", lat: -7.3924, lng: 112.7258, ageHours: 190, overduePenalized: true },
  { id: "seed-tkt-10", code: "LPK-2026-1010", title: "Lampu PJU Padam Total Jl. Diponegoro", category: "PJU_MATI", status: "OVERDUE", reporterId: "demo-warga-3", lat: -7.2815, lng: 112.7322, ageHours: 160, overduePenalized: true, isChronicOverdue: true },
  { id: "seed-tkt-11", code: "LPK-2026-1011", title: "Perbaikan Saluran Air Jl. Merr Soekarno", category: "SALURAN_TERSUMBAT", status: "PENDING_VALIDATION", reporterId: "demo-warga-2", lat: -7.3112, lng: 112.7805, ageHours: 30, validationElapsedHours: 10, repairDistanceMeters: 14 },
  { id: "seed-tkt-12", code: "LPK-2026-1012", title: "Pembersihan Sampah Liar Wonokromo", category: "SAMPAH_LIAR", status: "PENDING_VALIDATION", reporterId: "demo-warga-3", lat: -7.3025, lng: 112.7379, ageHours: 24, validationElapsedHours: 6, repairDistanceMeters: 22 },
  { id: "seed-tkt-13", code: "LPK-2026-1013", title: "Tambalan Aspal Mengelupas Jl. Raya Buduran", category: "JALAN_BERLUBANG", status: "DISPUTED", reporterId: "demo-warga-2", lat: -7.4235, lng: 112.7224, ageHours: 48, disputeCount: 1, disputedElapsedHours: 4, repairDistanceMeters: 25 },
  { id: "seed-tkt-14", code: "LPK-2026-1014", title: "Penertiban Reklame Tidak Tuntas Jl. Tunjungan", category: "REKLAME_LIAR", status: "ESCALATED", reporterId: "demo-warga-4", lat: -7.2588, lng: 112.7377, ageHours: 80, disputeCount: 2, repairDistanceMeters: 30 },
  { id: "seed-tkt-15", code: "LPK-2026-1015", title: "Perbaikan PJU Tuntas Taman Bungkul", category: "PJU_MATI", status: "CLOSED", reporterId: "demo-warga-2", lat: -7.2914, lng: 112.7393, ageHours: 40, repairDistanceMeters: 11 },
  { id: "seed-tkt-16", code: "LPK-2026-1016", title: "Evakuasi Pohon Tumbang Sukolilo", category: "POHON_TUMBANG", status: "CLOSED", reporterId: "demo-warga-3", lat: -7.2901, lng: 112.7965, ageHours: 18, repairDistanceMeters: 9 },
  { id: "seed-tkt-17", code: "LPK-2026-1017", title: "Normalisasi Drainase Candi Sidoarjo", category: "SALURAN_TERSUMBAT", status: "CLOSED", reporterId: "demo-warga-4", lat: -7.4795, lng: 112.7155, ageHours: 50, repairDistanceMeters: 16 },
  { id: "seed-tkt-18", code: "LPK-2026-1018", title: "Tambal Lubang Jl. Raya Krian Timur", category: "JALAN_BERLUBANG", status: "AUTO_CLOSED", reporterId: "demo-warga-2", lat: -7.4095, lng: 112.5872, ageHours: 110, repairDistanceMeters: 21 },
  { id: "seed-tkt-19", code: "LPK-2026-1019", title: "Kabel Tegangan Menengah Milik PLN Jl. Jemursari", category: "KABEL_MENJUNTAI", status: "OUT_OF_SCOPE", reporterId: "demo-warga-3", lat: -7.3218, lng: 112.7495, ageHours: 14, outOfScopeAgency: "PLN", outOfScopeReason: "Aset jaringan listrik tegangan menengah merupakan kewenangan PT PLN UP3 Surabaya Selatan." },
  { id: "seed-tkt-20", code: "LPK-2026-1020", title: "Pipa Induk Air Bocor Milik PDAM Jl. Gubeng", category: "SALURAN_TERSUMBAT", status: "OUT_OF_SCOPE", reporterId: "demo-warga-4", lat: -7.2722, lng: 112.7521, ageHours: 16, outOfScopeAgency: "PDAM", outOfScopeReason: "Kebocoran berasal dari pipa transmisi air bersih PDAM Surya Sembada, bukan drainase jalan." },
  { id: "seed-tkt-21", code: "LPK-2026-1021", title: "Foto Tidak Relevan (Swafoto Dalam Ruangan)", category: "JALAN_BERLUBANG", status: "REJECTED_SPAM", reporterId: "demo-warga-4", lat: -7.3355, lng: 112.7211, ageHours: 8, rejectedSpamReason: "Foto yang diunggah bukan fasilitas umum melainkan ruangan pribadi." },
  { id: "seed-tkt-22", code: "LPK-2026-1022", title: "Sampah Liar Pinggir Kali Mas Surabaya", category: "SAMPAH_LIAR", status: "OPEN", reporterId: "demo-warga-3", lat: -7.2465, lng: 112.7392, ageHours: 6 },
  { id: "seed-tkt-23", code: "LPK-2026-1023", title: "Reklame Roboh Simpang Margorejo", category: "REKLAME_LIAR", status: "OPEN", reporterId: "demo-warga-2", lat: -7.3189, lng: 112.7386, ageHours: 7 },
  { id: "seed-tkt-24", code: "LPK-2026-1024", title: "Lubang Jalan Raya Sepanjang Taman", category: "JALAN_BERLUBANG", status: "OPEN", reporterId: "demo-warga-4", lat: -7.3471, lng: 112.6975, ageHours: 9 },
  { id: "seed-tkt-25", code: "LPK-2026-1025", title: "Lampu PJU Kedip Jl. Raya Juanda Sedati", category: "PJU_MATI", status: "IN_PROGRESS", reporterId: "demo-warga-2", lat: -7.3762, lng: 112.7654, ageHours: 11 },
  { id: "seed-tkt-26", code: "LPK-2026-1026", title: "Saluran Mampet Kawasan Ketintang", category: "SALURAN_TERSUMBAT", status: "OPEN", reporterId: "demo-warga-3", lat: -7.3119, lng: 112.7291, ageHours: 5 },
  { id: "seed-tkt-27", code: "LPK-2026-1027", title: "Jalan Ambles Jalur Lingkar Timur Sidoarjo", category: "JALAN_AMBLES", status: "IN_PROGRESS", reporterId: "demo-warga-4", lat: -7.4544, lng: 112.7425, ageHours: 4 },
  { id: "seed-tkt-28", code: "LPK-2026-1028", title: "Kabel Tiang Miring Kawasan Wiyung", category: "KABEL_MENJUNTAI", status: "CLOSED", reporterId: "demo-warga-3", lat: -7.3114, lng: 112.6912, ageHours: 20, repairDistanceMeters: 12 },
  { id: "seed-tkt-29", code: "LPK-2026-1029", title: "Reklame Liar Tutupi Rambu Simpang Waru Sidoarjo", category: "REKLAME_LIAR", status: "OPEN", reporterId: "demo-warga-3", lat: -7.3585, lng: 112.7282, ageHours: 5 },
  { id: "seed-tkt-30", code: "LPK-2026-1030", title: "Tambal Jalan Berlubang Jl. Raya Kertajaya Surabaya", category: "JALAN_BERLUBANG", status: "CLOSED", reporterId: "demo-warga-5", lat: -7.2795, lng: 112.7618, ageHours: 28, repairDistanceMeters: 13 },
  { id: "seed-tkt-31", code: "LPK-2026-1031", title: "Perbaikan Lampu PJU Jl. Raya Porong Sidoarjo", category: "PJU_MATI", status: "CLOSED", reporterId: "demo-warga-7", lat: -7.529, lng: 112.7124, ageHours: 34, repairDistanceMeters: 15 },
  { id: "seed-tkt-32", code: "LPK-2026-1032", title: "Angkut Sampah Liar Dekat Pasar Krian Sidoarjo", category: "SAMPAH_LIAR", status: "CLOSED", reporterId: "demo-warga-8", lat: -7.4071, lng: 112.5825, ageHours: 22, repairDistanceMeters: 17 },
  { id: "seed-tkt-33", code: "LPK-2026-1033", title: "Penertiban Reklame Liar Simpang Darmo Surabaya", category: "REKLAME_LIAR", status: "CLOSED", reporterId: "demo-warga-6", lat: -7.2896, lng: 112.7392, ageHours: 36, repairDistanceMeters: 10 },
  { id: "seed-tkt-34", code: "LPK-2026-1034", title: "Penertiban Reklame Liar Jl. Gajah Mada Sidoarjo", category: "REKLAME_LIAR", status: "CLOSED", reporterId: "demo-warga-7", lat: -7.4508, lng: 112.7176, ageHours: 32, repairDistanceMeters: 14 },
];

// Dukungan warga riil per tiket -> supportCount & baris TicketSupport selalu 100% sinkron.
const SEED_SUPPORTS_BY_TICKET = {
  "seed-tkt-01": ["demo-warga-2", "demo-warga-3", "demo-warga-4", "demo-warga-7", "demo-warga-8"],
  "seed-tkt-02": ["demo-warga-validator", "demo-warga-2", "demo-warga-5", "demo-warga-7"],
  "seed-tkt-03": ["demo-warga-pelapor", "demo-warga-validator", "demo-warga-3", "demo-warga-4", "demo-warga-5", "demo-warga-6", "demo-warga-7", "demo-warga-8"],
  "seed-tkt-04": ["demo-warga-pelapor", "demo-warga-3", "demo-warga-5", "demo-warga-6"],
  "seed-tkt-05": ["demo-warga-2", "demo-warga-4", "demo-warga-6"],
  "seed-tkt-06": ["demo-warga-pelapor", "demo-warga-2", "demo-warga-7", "demo-warga-8"],
  "seed-tkt-07": ["demo-warga-2", "demo-warga-3", "demo-warga-5", "demo-warga-6"],
  "seed-tkt-08": ["demo-warga-2", "demo-warga-5"],
  "seed-tkt-09": ["demo-warga-pelapor", "demo-warga-validator", "demo-warga-3", "demo-warga-4", "demo-warga-7", "demo-warga-8"],
  "seed-tkt-10": ["demo-warga-validator", "demo-warga-2", "demo-warga-4", "demo-warga-5", "demo-warga-6"],
  "seed-tkt-11": ["demo-warga-3", "demo-warga-5", "demo-warga-6"],
  "seed-tkt-12": ["demo-warga-2", "demo-warga-5"],
  "seed-tkt-13": ["demo-warga-pelapor", "demo-warga-4", "demo-warga-7", "demo-warga-8"],
  "seed-tkt-14": ["demo-warga-2", "demo-warga-3", "demo-warga-5"],
  "seed-tkt-15": ["demo-warga-validator", "demo-warga-3", "demo-warga-5", "demo-warga-6"],
  "seed-tkt-22": ["demo-warga-4", "demo-warga-5"],
  "seed-tkt-25": ["demo-warga-7", "demo-warga-8", "demo-warga-3"],
  "seed-tkt-27": ["demo-warga-2", "demo-warga-7", "demo-warga-8"],
  "seed-tkt-29": ["demo-warga-7", "demo-warga-8"],
};

const SEED_VALIDATIONS = [
  { id: "seed-val-01", ticketId: "seed-tkt-15", validatorId: "demo-warga-pelapor", validationRound: 1, type: "CONFIRM_RESOLVED", weightAtVote: 1.2, distanceMeters: 24, ageHours: 14 },
  { id: "seed-val-02", ticketId: "seed-tkt-15", validatorId: "demo-warga-validator", validationRound: 1, type: "CONFIRM_RESOLVED", weightAtVote: 1.1, distanceMeters: 19, ageHours: 13 },
  { id: "seed-val-03", ticketId: "seed-tkt-16", validatorId: "demo-warga-validator", validationRound: 1, type: "CONFIRM_RESOLVED", weightAtVote: 1.1, distanceMeters: 31, ageHours: 10 },
  { id: "seed-val-04", ticketId: "seed-tkt-16", validatorId: "demo-warga-6", validationRound: 1, type: "CONFIRM_RESOLVED", weightAtVote: 1.1, distanceMeters: 22, ageHours: 9 },
  { id: "seed-val-05", ticketId: "seed-tkt-17", validatorId: "demo-warga-7", validationRound: 1, type: "CONFIRM_RESOLVED", weightAtVote: 1.0, distanceMeters: 27, ageHours: 18 },
  { id: "seed-val-06", ticketId: "seed-tkt-17", validatorId: "demo-warga-8", validationRound: 1, type: "CONFIRM_RESOLVED", weightAtVote: 1.2, distanceMeters: 35, ageHours: 17 },
  { id: "seed-val-07", ticketId: "seed-tkt-13", validatorId: "demo-warga-pelapor", validationRound: 1, type: "DISPUTE_FALSE", weightAtVote: 1.2, distanceMeters: 18, ageHours: 4, evidencePhotoUrl: "/samples/jalan_berlubang.webp" },
  { id: "seed-val-08", ticketId: "seed-tkt-14", validatorId: "demo-warga-validator", validationRound: 1, type: "DISPUTE_FALSE", weightAtVote: 1.1, distanceMeters: 26, ageHours: 12, evidencePhotoUrl: "/samples/reklame_liar.webp" },
  { id: "seed-val-09", ticketId: "seed-tkt-30", validatorId: "demo-warga-6", validationRound: 1, type: "CONFIRM_RESOLVED", weightAtVote: 1.1, distanceMeters: 16, ageHours: 8 },
  { id: "seed-val-10", ticketId: "seed-tkt-31", validatorId: "demo-warga-8", validationRound: 1, type: "CONFIRM_RESOLVED", weightAtVote: 1.2, distanceMeters: 21, ageHours: 11 },
];

function buildHumanSeedTransitionNote(item, deptShort) {
  switch (item.status) {
    case "IN_PROGRESS":
      return `${deptShort} mulai menurunkan tim lapangan untuk menangani laporan ini.`;
    case "PENDING_VALIDATION":
      return `${deptShort} mengunggah foto hasil perbaikan — dibuka untuk Uji Publik warga sekitar.`;
    case "DISPUTED":
      return `Warga mengirim bukti foto bantahan karena hasil perbaikan di lapangan belum tuntas.`;
    case "ESCALATED":
      return `Bantahan berulang naik ke status Eskalasi Pengawasan; ${deptShort} wajib menyertakan Berita Acara.`;
    case "OVERDUE":
      return `Batas waktu tenggat SLA ${deptShort} telah terlampaui dan tercatat di papan kinerja publik.`;
    case "CLOSED":
      return `Kuorum warga sekitar mengonfirmasi perbaikan oleh ${deptShort} benar-benar tuntas.`;
    case "AUTO_CLOSED":
      return `Masa tayang Uji Publik 72 jam berakhir tanpa bantahan; laporan ditutup otomatis.`;
    case "OUT_OF_SCOPE":
      return item.outOfScopeReason || `${deptShort} merujuk laporan ke instansi berwenang terkait.`;
    case "REJECTED_SPAM":
      return item.rejectedSpamReason || `Laporan ditolak karena tidak sesuai objek fasilitas publik.`;
    default:
      return `Status laporan diperbarui oleh ${deptShort}.`;
  }
}

// Atomic batch transaction: < 1 detik di Supabase Cloud & kebal timeout P2028!
export async function seedDemoData(db, { resetOnlyDemo = false } = {}) {
  const now = new Date();
  const nowMs = now.getTime();
  const userMap = new Map(DEMO_USERS.map((u) => [u.id, u]));

  const deptStats = new Map(
    Object.values(DEPARTMENTS).map((d) => [
      d.id,
      {
        integrityScore: d.initialScore,
        totalResolved: 0,
        onTimeResolved: 0,
        overdueCount: 0,
        chronicOverdueCnt: 0,
        escalatedCount: 0,
        outOfScopeCount: 0,
        rejectedSpamCount: 0,
      },
    ])
  );

  const routedTickets = SEED_TICKETS.map((item) => {
    const departmentId = resolveDepartmentForTicket(item.category, item.lat, item.lng);
    const supportUsers = SEED_SUPPORTS_BY_TICKET[item.id] || [];
    const stat = deptStats.get(departmentId);
    if (stat) {
      if (item.status === "CLOSED") {
        stat.totalResolved += 1;
        stat.onTimeResolved += 1;
        stat.integrityScore = Math.min(100, stat.integrityScore + 2);
      } else if (item.status === "AUTO_CLOSED") {
        stat.totalResolved += 1;
      } else if (item.status === "OVERDUE") {
        stat.overdueCount += 1;
        if (item.isChronicOverdue) stat.chronicOverdueCnt += 1;
        stat.integrityScore = Math.max(0, stat.integrityScore - 3);
      } else if (item.status === "ESCALATED") {
        stat.escalatedCount += 1;
        stat.integrityScore = Math.max(0, stat.integrityScore - 5);
      } else if (item.status === "OUT_OF_SCOPE") {
        stat.outOfScopeCount += 1;
      } else if (item.status === "REJECTED_SPAM") {
        stat.rejectedSpamCount += 1;
      }
    }
    return { ...item, departmentId, supportCount: supportUsers.length };
  });

  const deptTuples = Object.values(DEPARTMENTS).map((d) => {
    const stat = deptStats.get(d.id);
    return Prisma.sql`(${d.id}, ${d.code}, ${d.name}, ${d.shortName}, ${d.jurisdiction}, ${stat.integrityScore}, ${stat.totalResolved}, ${stat.onTimeResolved}, ${stat.overdueCount}, ${stat.chronicOverdueCnt}, ${stat.escalatedCount}, ${stat.outOfScopeCount}, ${stat.rejectedSpamCount}, ${now}, ${now})`;
  });

  const userTuples = DEMO_USERS.map(
    (u) =>
      Prisma.sql`(${u.id}, ${u.email}, ${u.aliasName}, ${u.role}::"Role", ${u.departmentId}, ${u.isVerifiedPartner}, true, ${u.trustScore}, ${u.hasGraduatedToOne}, 0, '[]'::jsonb, NULL, NULL, NULL, NULL, NULL, NULL, ${now}, ${now})`
  );

  const auditRows = [];
  const ticketTuples = routedTickets.map((item) => {
    const cat = CATEGORIES[item.category];
    const deptShort = DEPARTMENTS[item.departmentId]?.shortName || item.departmentId;
    const syncedAt = new Date(nowMs - item.ageHours * 3600 * 1000);
    const slaDeadline = new Date(syncedAt.getTime() + cat.slaHours * 3600 * 1000);
    const reporter = userMap.get(item.reporterId);

    let validationStartedAt = null;
    let repairCapturedAt = null;
    let repairDistanceMeters = null;
    let afterPhotoUrl = null;
    let afterPhotoKey = null;
    let remainingSlaMs = null;
    let disputedAt = null;

    if (item.validationElapsedHours != null) {
      validationStartedAt = new Date(nowMs - item.validationElapsedHours * 3600 * 1000);
      repairCapturedAt = validationStartedAt;
      repairDistanceMeters = item.repairDistanceMeters ?? 15;
      afterPhotoUrl = `/samples/${item.category.toLowerCase()}-fixed.webp`;
      afterPhotoKey = `samples/${item.id}-after.webp`;
      remainingSlaMs = 12 * 3600 * 1000;
    }
    if (item.disputeCount) {
      validationStartedAt = new Date(nowMs - (item.disputedElapsedHours ?? 4) * 3600 * 1000 - 3600 * 1000);
      remainingSlaMs = 10 * 3600 * 1000;
      repairDistanceMeters = item.repairDistanceMeters ?? 20;
      afterPhotoUrl = `/samples/${item.category.toLowerCase()}-fixed.webp`;
      afterPhotoKey = `samples/${item.id}-after.webp`;
      if (item.disputedElapsedHours != null) {
        disputedAt = new Date(nowMs - item.disputedElapsedHours * 3600 * 1000);
      }
    }
    if (item.status === "CLOSED" || item.status === "AUTO_CLOSED") {
      repairCapturedAt = new Date(nowMs - Math.max(2, Math.floor(item.ageHours / 3)) * 3600 * 1000);
      repairDistanceMeters = item.repairDistanceMeters ?? 14;
      afterPhotoUrl = `/samples/${item.category.toLowerCase()}-fixed.webp`;
      afterPhotoKey = `samples/${item.id}-after.webp`;
    }

    const ts1 = BigInt(syncedAt.getTime());
    const ref1 = computeActorPublicRef(reporter.id);
    const hash1 = computeAuditHash({
      ticketId: item.id,
      actorPublicRef: ref1,
      action: "TICKET_CREATED",
      timestampMs: ts1,
      prevHash: "GENESIS",
    });
    auditRows.push({
      id: `aud_${crypto.randomBytes(8).toString("hex")}`,
      ticketId: item.id,
      actorPublicRef: ref1,
      actorRole: "WARGA",
      actorDisplayLabel: reporter.aliasName,
      action: "TICKET_CREATED",
      fromStatus: null,
      toStatus: "OPEN",
      note: `Laporan ${cat.label} dikirim dan otomatis diarahkan ke ${deptShort}.`,
      timestampMs: ts1,
      prevHash: "GENESIS",
      currentHash: hash1,
      createdAt: syncedAt,
    });

    if (item.status !== "OPEN") {
      const transitionDate =
        item.status === "DISPUTED" && disputedAt
          ? disputedAt
          : item.status === "PENDING_VALIDATION" && validationStartedAt
            ? validationStartedAt
            : item.status === "CLOSED" && repairCapturedAt
              ? new Date(repairCapturedAt.getTime() + 1800 * 1000)
              : new Date(syncedAt.getTime() + 2 * 3600 * 1000);
      const safeTransitionMs = Math.min(nowMs - 60000, Math.max(syncedAt.getTime() + 60000, transitionDate.getTime()));
      const ts2 = BigInt(safeTransitionMs);
      const isOfficerAction = ["IN_PROGRESS", "PENDING_VALIDATION", "OUT_OF_SCOPE", "REJECTED_SPAM"].includes(item.status);
      const isCitizenAction = ["DISPUTED", "CLOSED"].includes(item.status);
      const actorRole = isOfficerAction ? "ADMIN_DINAS" : isCitizenAction ? "WARGA" : "SYSTEM";
      const actorDisplayLabel = isOfficerAction
        ? deptShort
        : isCitizenAction
          ? "Kuorum Warga Sekitar"
          : "Sistem LaporPAK!";
      const ref2 = computeActorPublicRef(isOfficerAction ? item.departmentId : "SYSTEM_LAPORPAK");
      const action2 = `STATUS_${item.status}`;
      const hash2 = computeAuditHash({
        ticketId: item.id,
        actorPublicRef: ref2,
        action: action2,
        timestampMs: ts2,
        prevHash: hash1,
      });
      auditRows.push({
        id: `aud_${crypto.randomBytes(8).toString("hex")}`,
        ticketId: item.id,
        actorPublicRef: ref2,
        actorRole,
        actorDisplayLabel,
        action: action2,
        fromStatus: "OPEN",
        toStatus: item.status,
        note: buildHumanSeedTransitionNote(item, deptShort),
        timestampMs: ts2,
        prevHash: hash1,
        currentHash: hash2,
        createdAt: new Date(safeTransitionMs),
      });
    }

    return Prisma.sql`(
      ${item.id}, ${item.code}, ${item.title},
      ${`Laporan lapangan ${cat.label} di sekitar koordinat ${roundPublicCoord(item.lat)}, ${roundPublicCoord(item.lng)}.`},
      ${item.category}::"TicketCategory", ${item.status}::"TicketStatus",
      ${item.departmentId}, ${item.reporterId}, true,
      ${roundPublicCoord(item.lat)}, ${roundPublicCoord(item.lng)}, 12,
      ST_SetSRID(ST_MakePoint(${item.lng}, ${item.lat}), 4326)::geography,
      ${item.status === "REJECTED_SPAM" ? "" : `/samples/${item.category.toLowerCase()}.webp`},
      ${`samples/${item.id}-before.webp`},
      ${afterPhotoUrl}, ${afterPhotoKey}, ${repairCapturedAt}, ${repairDistanceMeters},
      ${syncedAt}, ${cat.slaHours}, ${slaDeadline},
      ${remainingSlaMs}, ${validationStartedAt}, ${disputedAt},
      ${item.disputeCount || 0}, ${Boolean(item.overduePenalized)},
      ${Boolean(item.isChronicOverdue)}, ${Boolean(item.overduePenalized)},
      ${Boolean(item.disputeCount)}, ${Boolean((item.disputeCount || 0) >= 2)},
      ${item.outOfScopeAgency || null}::"OutOfScopeAgency",
      ${item.outOfScopeReason || null}, ${item.rejectedSpamReason || null},
      ${item.supportCount},
      1, ${syncedAt}, ${syncedAt}
    )`;
  });

  const supportRows = [];
  for (const [ticketId, userIds] of Object.entries(SEED_SUPPORTS_BY_TICKET)) {
    userIds.forEach((userId, idx) => {
      supportRows.push({
        id: `seed-sup-${ticketId}-${idx + 1}`,
        ticketId,
        userId,
        createdAt: new Date(nowMs - (idx + 1) * 45 * 60 * 1000),
      });
    });
  }

  const validationRows = SEED_VALIDATIONS.map((v) => ({
    id: v.id,
    ticketId: v.ticketId,
    validatorId: v.validatorId,
    validationRound: v.validationRound,
    type: v.type,
    weightAtVote: v.weightAtVote,
    effectiveWeight: v.weightAtVote,
    deviceFingerprint: `seed-fp-${v.validatorId}-${v.ticketId}`,
    gpsAccuracyMeters: 12,
    distanceMeters: v.distanceMeters,
    evidencePhotoUrl: v.evidencePhotoUrl || null,
    createdAt: new Date(nowMs - v.ageHours * 3600 * 1000),
  }));

  await db.$transaction([
    db.$executeRaw(Prisma.sql`
      INSERT INTO "Department" (
        id, code, name, "shortName", jurisdiction, "integrityScore",
        "totalResolved", "onTimeResolved", "overdueCount", "chronicOverdueCnt",
        "escalatedCount", "outOfScopeCount", "rejectedSpamCount", "createdAt", "updatedAt"
      ) VALUES ${Prisma.join(deptTuples)}
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        "shortName" = EXCLUDED."shortName",
        jurisdiction = EXCLUDED.jurisdiction,
        "integrityScore" = EXCLUDED."integrityScore",
        "totalResolved" = EXCLUDED."totalResolved",
        "onTimeResolved" = EXCLUDED."onTimeResolved",
        "overdueCount" = EXCLUDED."overdueCount",
        "chronicOverdueCnt" = EXCLUDED."chronicOverdueCnt",
        "escalatedCount" = EXCLUDED."escalatedCount",
        "outOfScopeCount" = EXCLUDED."outOfScopeCount",
        "rejectedSpamCount" = EXCLUDED."rejectedSpamCount",
        "updatedAt" = EXCLUDED."updatedAt"
    `),
    resetOnlyDemo
      ? db.ticket.deleteMany({ where: { isDemoData: true } })
      : db.ticket.deleteMany({ where: { id: { in: SEED_TICKETS.map((t) => t.id) } } }),
    db.user.deleteMany({ where: { id: { in: LEGACY_DEMO_ADMIN_IDS }, isDemoData: true } }),
    db.$executeRaw(Prisma.sql`
      INSERT INTO "User" (
        id, email, "aliasName", role, "departmentId", "isVerifiedPartner", "isDemoData",
        "trustScore", "hasGraduatedToOne", "violationCount", "violationWindow",
        "cooldownUntil", "frozenUntil", "lastGpsLat", "lastGpsLng", "lastGpsAccuracy", "lastGpsAt",
        "createdAt", "updatedAt"
      ) VALUES ${Prisma.join(userTuples)}
      ON CONFLICT (id) DO UPDATE SET
        "departmentId" = EXCLUDED."departmentId",
        "trustScore" = EXCLUDED."trustScore",
        "hasGraduatedToOne" = EXCLUDED."hasGraduatedToOne",
        "violationCount" = 0,
        "violationWindow" = '[]'::jsonb,
        "cooldownUntil" = NULL,
        "frozenUntil" = NULL,
        "lastGpsLat" = NULL,
        "lastGpsLng" = NULL,
        "lastGpsAccuracy" = NULL,
        "lastGpsAt" = NULL,
        "updatedAt" = EXCLUDED."updatedAt"
    `),
    db.$executeRaw(Prisma.sql`
      INSERT INTO "Ticket" (
        id, code, title, description, category, status,
        "departmentId", "reporterId", "isDemoData",
        "publicLat", "publicLng", "gpsAccuracyMeters", location,
        "beforePhotoUrl", "beforePhotoKey",
        "afterPhotoUrl", "afterPhotoKey", "repairCapturedAt", "repairDistanceMeters",
        "syncedAt", "slaInitialHours", "slaDeadline",
        "remainingSlaMs", "validationStartedAt", "disputedAt",
        "disputeCount", "overduePenalized",
        "isChronicOverdue", "everOverdue",
        "everDisputed", "everEscalated",
        "outOfScopeAgency", "outOfScopeReason", "rejectedSpamReason",
        "supportCount",
        version, "createdAt", "updatedAt"
      ) VALUES ${Prisma.join(ticketTuples)}
    `),
    db.ticketSupport.createMany({ data: supportRows, skipDuplicates: true }),
    db.ticketValidation.createMany({ data: validationRows, skipDuplicates: true }),
    db.auditLog.createMany({ data: auditRows }),
    db.departmentRating.createMany({
      data: [
        {
          id: "seed-rate-01",
          ticketId: "seed-tkt-15",
          departmentId: "DISHUB_SBY",
          userId: "demo-warga-2",
          stars: 5,
          comment: "Lampu Taman Bungkul langsung menyala terang di malam yang sama.",
          isDemoData: true,
        },
        {
          id: "seed-rate-02",
          ticketId: "seed-tkt-16",
          departmentId: "DLH_SBY",
          userId: "demo-warga-3",
          stars: 4,
          comment: "Evakuasi pohon tumbang cepat, sisa ranting juga dibersihkan rapi.",
          isDemoData: true,
        },
        {
          id: "seed-rate-03",
          ticketId: "seed-tkt-17",
          departmentId: "DPU_SDA",
          userId: "demo-warga-4",
          stars: 5,
          comment: "Saluran air Candi tidak lagi menggenang saat hujan deras.",
          isDemoData: true,
        },
        {
          id: "seed-rate-04",
          ticketId: "seed-tkt-28",
          departmentId: "DISHUB_SBY",
          userId: "demo-warga-validator",
          stars: 4,
          comment: "Kabel miring Wiyung sudah dirapikan petugas di hari yang sama.",
          isDemoData: true,
        },
        {
          id: "seed-rate-05",
          ticketId: "seed-tkt-30",
          departmentId: "DPU_SBY",
          userId: "demo-warga-5",
          stars: 5,
          comment: "Tambalan aspal Jl. Kertajaya rata dan mulus, tidak membahayakan pemotor lagi.",
          isDemoData: true,
        },
        {
          id: "seed-rate-06",
          ticketId: "seed-tkt-31",
          departmentId: "DISHUB_SDA",
          userId: "demo-warga-7",
          stars: 5,
          comment: "Lampu jalan Porong cepat diperbaiki sebelum akhir pekan, perjalanan malam lebih aman.",
          isDemoData: true,
        },
        {
          id: "seed-rate-07",
          ticketId: "seed-tkt-32",
          departmentId: "DLH_SDA",
          userId: "demo-warga-8",
          stars: 4,
          comment: "Tumpukan sampah dekat Pasar Krian langsung diangkut bersih dan area disapu.",
          isDemoData: true,
        },
        {
          id: "seed-rate-08",
          ticketId: "seed-tkt-33",
          departmentId: "SATPOLPP_SBY",
          userId: "demo-warga-6",
          stars: 4,
          comment: "Reklame miring di Simpang Darmo diturunkan tertib tanpa mengganggu lalu lintas.",
          isDemoData: true,
        },
        {
          id: "seed-rate-09",
          ticketId: "seed-tkt-34",
          departmentId: "SATPOLPP_SDA",
          userId: "demo-warga-7",
          stars: 5,
          comment: "Spanduk liar yang menutupi rambu Jl. Gajah Mada langsung dibersihkan petugas.",
          isDemoData: true,
        },
      ],
      skipDuplicates: true,
    }),
    db.$executeRaw(Prisma.sql`
      DELETE FROM "Department" d
      WHERE d.id IN (${Prisma.join(LEGACY_DEPARTMENT_IDS)})
        AND NOT EXISTS (SELECT 1 FROM "Ticket" t WHERE t."departmentId" = d.id)
        AND NOT EXISTS (SELECT 1 FROM "User" u WHERE u."departmentId" = d.id)
        AND NOT EXISTS (SELECT 1 FROM "DepartmentRating" r WHERE r."departmentId" = d.id)
    `),
  ]);

  return {
    departmentsSeeded: Object.keys(DEPARTMENTS).length,
    demoUsersSeeded: DEMO_USERS.length,
    demoTicketsSeeded: SEED_TICKETS.length,
    demoSupportsSeeded: supportRows.length,
    demoValidationsSeeded: validationRows.length,
    wargaPelaporActiveTickets: 2,
  };
}

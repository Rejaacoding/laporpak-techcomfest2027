# LaporPAK! v3.5 — API Contract (*Single Source of Truth*)

> **Acuan:** `docs/PRD.md` (v3.5), `docs/flow.md`, `backend/src/routes/api.routes.js`, `backend/src/shared/schemas.js`, `frontend/src/services/api.js`.
> **Base URL:** `/api` (JSON UTF-8).

---

## 1. Konvensi Header & Envelope

### Header Standar
| Header | Wajib Pada | Keterangan |
| :--- | :--- | :--- |
| `Authorization` | Endpoint auth (`Bearer <supabase_jwt>`) | Token sesi Supabase Auth (`WARGA` / `ADMIN_DINAS`). |
| `X-Device-Fingerprint` | `POST /capture-nonce`, `POST /tickets`, `POST /tickets/:id/validate` | `SHA-256(clientInstallId + userAgent + screenSize + hardwareConcurrency)`. |
| `Idempotency-Key` | `POST /tickets` | UUID unik per percobaan kirim; mencegah tiket kembar saat retry jaringan. |
| `X-Jury-Token` | Opsional (Sesi Juri) | Signed session token (TTL `4 jam`) dari `POST /api/jury/session`. |
| `X-Jury-Role` | Opsional (Sesi Juri) | Peran simulasi (`WARGA_PELAPOR`, `WARGA_VALIDATOR`, `WARGA_VALIDATOR_2`, `WARGA_BARU`, `ADMIN_DPU`, `ADMIN_DISHUB`, `ADMIN_DLH`, `ADMIN_SATPOLPP`). |
| `X-Jury-Gps-Bypass` | Opsional (Sesi Juri) | `"true"` untuk melewati blokir geofencing & *Impossible Travel* saat *GPS Simulator* aktif. |

### Envelope Respons
- **Sukses (`200` / `201`):**
  ```json
  { "ok": true, "data": {}, "meta": {} }
  ```
- **Error (`4xx` / `5xx`):**
  ```json
  { "ok": false, "error": { "code": "ERROR_CODE", "message": "Pesan ramah bahasa Indonesia", "details": {} } }
  ```

### Pemetaan Error Ramah Warga (Wajib di Frontend — Dilarang Tampilkan Kode HTTP Mentah)
| HTTP | Kode Error | Terjemahan UI Ramah Warga |
| :--- | :--- | :--- |
| `401` | `UNAUTHORIZED` / `NONCE_INVALID` | Sesi atau token foto sudah kedaluwarsa. Silakan ambil foto ulang atau masuk kembali. |
| `403` | `FORBIDDEN` / `JURY_REAL_DATA_BLOCKED` | Aksi tidak diizinkan untuk peran/sesi saat ini. |
| `409` | `SPATIAL_QUOTA_FULL` | Titik sekitar sudah memiliki laporan aktif serupa. Yuk Dukung Prioritas agar penanganannya lebih cepat. |
| `409` | `VERSION_CONFLICT` / `DUPLICATE_VOTE` | Data baru saja diperbarui pengguna atau petugas lain. Tampilan sudah disegarkan ke kondisi terbaru. |
| `422` | `OUTSIDE_SERVICE_AREA` / `VALIDATION_ERROR` | Lokasi pin di luar wilayah layanan Surabaya & Sidoarjo atau isian belum sesuai ketentuan. |
| `429` | `RATE_LIMITED` / `USER_COOLDOWN` | Akun sedang dalam masa jeda atau mencapai batas laporan aktif. Coba lagi setelah hitung mundur selesai. |
| `5xx` | `INTERNAL_ERROR` | Server sedang sibuk atau koneksi terputus. Isian dan fotomu tetap aman — tekan Coba Lagi. |

---

## 2. Master Enum Baku

- **`TicketStatus` (10):** `OPEN`, `OUT_OF_SCOPE`, `REJECTED_SPAM`, `IN_PROGRESS`, `OVERDUE`, `PENDING_VALIDATION`, `DISPUTED`, `ESCALATED`, `CLOSED`, `AUTO_CLOSED`.
- **`TicketCategory` (8) -> Default Department -> SLA -> Night `Y >= 12` (`18.00–05.30 WIB`):**
  - `JALAN_AMBLES` -> `DPU` -> `24j` -> Ya
  - `KABEL_MENJUNTAI` -> `DISHUB` -> `24j` -> Ya
  - `POHON_TUMBANG` -> `DLH` -> `24j` -> Ya
  - `PJU_MATI` -> `DISHUB` -> `72j` -> Ya
  - `SAMPAH_LIAR` -> `DLH` -> `72j` -> Tidak (`Y >= 35`)
  - `SALURAN_TERSUMBAT` -> `DPU` -> `72j` -> Ya
  - `REKLAME_LIAR` -> `SATPOLPP` -> `72j` -> Tidak (`Y >= 35`)
  - `JALAN_BERLUBANG` -> `DPU` -> `168j` -> Tidak (`Y >= 35`)
- **`DepartmentId` (4):** `DISHUB`, `DPU`, `DLH`, `SATPOLPP`.
- **`OutOfScopeAgency` (6):** `PLN`, `PDAM`, `BPJN_NASIONAL`, `BBWS`, `TELKOM_FIBER`, `LAINNYA`.
- **`ValidationType` (2):** `CONFIRM_RESOLVED`, `DISPUTE_FALSE`.

---

## 3. Kontrak 20 Endpoint API

### A. Kesehatan, Autentikasi, Juri & Aktivasi Mitra (7 Endpoint)

1. **`GET /api/health`** *(Publik)*
   - Response `200`: `{ ok: true, data: { status: "ok", db: "up", redis: "up"|"memory-fallback", timestamp } }`

2. **`GET /api/auth/me`** *(Auth: `WARGA` | `ADMIN_DINAS` | `X-Jury-Token`)*
   - Response `200`: `{ aliasName, role, departmentId, departmentName, isVerifiedPartner, trustScore, violationCount, cooldownUntil, frozenUntil, activeTicketCount, isDemoData }`
   - Invarian: tidak membocorkan `email` atau `deviceFingerprint` ke endpoint publik lain.

3. **`POST /api/jury/session`** *(Publik, rate-limited)*
   - Body: `{ juryToken: string (min 4) }`
   - Response `200`: `{ sessionToken, expiresAt, ttlSeconds: 14400, roles: [...] }`

4. **`POST /api/jury/tickets/:id/simulate-time`** *(Auth: `X-Jury-Token`)*
   - Body: `{ shiftHours: 25 | 49 }`
   - Guard: tolak `403` jika tiket `isDemoData: false`.
   - Response `200`: `{ ticketId, shiftedHours, previousStatus, currentStatus, lazyEvaluated: true }`

5. **`POST /api/jury/reset`** *(Auth: `X-Jury-Token`)*
   - Efek: reset seluruh `isDemoData: true` + skor 4 dinas ke `80.0` + `DEL` seluruh cache Redis; akun warga asli (`isDemoData: false`) utuh.
   - Response `200`: `{ reset: true, departmentsReset: 4, cacheCleared: true }`

6. **`POST /api/aktivasi-mitra`** *(Publik, diblokir `403` jika sesi juri aktif)*
   - Body: `{ email: string (email), activationCode: string (8..40), aliasName?: string (3..50) }`
   - Response `200` / `201`: `{ activated: true, role: "ADMIN_DINAS", departmentId, departmentName }`

7. **`GET /api/cron/sla`** *(Cron Secret / rate-limited)*
   - Efek: menjalankan *Lazy Evaluation* massal pada tiket aktif (`OVERDUE`, `isChronicOverdue`, auto-rework `DISPUTED > 24j`, `AUTO_CLOSED > 72j`, cooling `6j`).

---

### B. Akses Publik: Peta, Pra-Kamera, Detail, Media, Audit & Catatan Kerja (6 Endpoint)

8. **`GET /api/tickets`** *(Publik, Redis TTL `45s`)*
   - Query: `?category=&status=&departmentId=`
   - Response `200`: Array tiket (exclude `REJECTED_SPAM`). Wajib memakai `publicLat`/`publicLng` (4 desimal), **tanpa** `location`, `email`, `userId`, `deviceFingerprint`.

9. **`GET /api/tickets/check-radius`** *(Publik, rate-limited)*
   - Query: `?lat=<num>&lng=<num>&category=<optional>`
   - Response `200`: `{ insideServiceArea, canOpenCamera, sameCategoryCount50m, sameCategoryLimit: 3, globalCount30m, globalLimit: 6, blockedReason?, nearbyTickets: [{ id, title, category, status, distanceMeters, supportCount, slaDeadline }] }`

10. **`GET /api/tickets/:id`** *(Publik / Opsional Auth)*
    - Query: `?lat=<num>&lng=<num>&accuracy=<num>`
    - Response `200`: Detail tiket (`publicLat`, `publicLng`, `photoBeforeUrl`, `photoAfterUrl`, `repairDistanceMeters`, `repairCapturedAt`, `isFastResolveAnomaly`, `isNsfwPendingReview`, `isLowQualityOverride`, `validationRound`, `disputeCount`, `isAppealRound`, `supportCount`, `quorum: { currentWeight, targetWeight, distinctValidators, coolingHold, coolingEndsAt, hasEarlySupporter }`, `auditLogs`, `ratings`, `userHasRated`, `actions` dengan `disabledReason`).

11. **`GET /api/tickets/:id/media-signed-url`** *(Publik, rate-limited)*
    - Query: `?type=before|after`
    - Response `200`: `{ url, expiresInSeconds: 60 }` (untuk foto `isNsfwPendingReview: true` di private bucket).

12. **`GET /api/tickets/:id/audit-verify`** *(Publik)*
    - Response `200`: `{ ticketId, verifiedChain: boolean, totalEntries: number, tamperedAtIndex?: number, summaryText: string, entries: [{ id, action, actorRole, actorDisplayLabel, actorPublicRef, timestamp, currentHash }] }`

13. **`GET /api/rapor`** *(Publik, Redis TTL `180s`)*
    - Query: `?category=<optional>`
    - Response `200`: `{ departments: [{ id, name, integrityScore, totalTickets, closedOnTime, overdueCount, chronicOverdueCount, outOfScopeRatio, outOfScopeWarning, rejectedSpamRatio, rejectedSpamWarning, averageRating, ratingCount, recentRatings }], hotspotPoints: [...] }`

---

### C. Kamera & Aksi Warga (5 Endpoint)

14. **`POST /api/capture-nonce`** *(Auth: `WARGA` | `ADMIN_DINAS`, butuh `X-Device-Fingerprint`)*
    - Body: `{ actionType: "CREATE_TICKET"|"RESOLVE_TICKET"|"DISPUTE_TICKET"|"APPEAL_TICKET"|"RESOLVE_ESCALATED", ticketId?: string }`
    - Response `200`: `{ captureNonce, expiresAt, ttlSeconds: 900 }`

15. **`POST /api/tickets`** *(Auth: `WARGA`, butuh `X-Device-Fingerprint` & `Idempotency-Key`)*
    - Body: `{ title (5..120), description (10..1000), category, lat, lng, gpsAccuracyMeters (<=50), captureNonce, photoBase64, isLowQualityOverride?, clientNsfwScore? }`
    - Urutan wajib `#29`: cek `Idempotency-Key` -> validasi Zod/geofencing/kuota/NSFW -> `SETNX nonce:jti` -> validasi magic bytes (`JPEG`/`WebP` `<= 450 KB`) & upload -> commit DB (rollback `DEL nonce` + hapus objek yatim jika `5xx`).
    - Response `201`: `{ id, status: "OPEN", departmentId, slaDeadline, publicLat, publicLng, ... }`

16. **`POST /api/tickets/:id/support`** *(Auth: `WARGA` non-pelapor)*
    - Syarat: status `OPEN` / `IN_PROGRESS`, 1x per akun/tiket.
    - Efek: kelipatan `10` potong sisa SLA `15%` (hanya bila `> 6j`, floor `6j`) + kunci flag penalti `OVERDUE -6`.
    - Response `200`: `{ ticketId, supportCount, slaDeadline, slaTrimmed }`

17. **`POST /api/tickets/:id/validate`** *(Auth: `WARGA`, butuh `X-Device-Fingerprint`)*
    - Body: `{ type: "CONFIRM_RESOLVED"|"DISPUTE_FALSE", lat?, lng?, gpsAccuracyMeters?, captureNonce?, photoBase64?, clientNsfwScore?, note? }`
    - Aturan: `SELECT FOR UPDATE`, kuorum ganda + 3 Benteng Anti-Buzzer (`#33` cooling 6j bypass juri, `#34` saksi awal / kuorum `3.0`, `#35` shadow-zeroed `effectiveWeight = 0.0`), jendela pelapor `48–72j` bebas GPS (`disputeCount == 0`), *Klaim Palsu* (`<= 100m`, foto live, `trustScore >= 1.0`), larangan pembantah putaran 1 di `isAppealRound`.
    - Response `200`: `{ ticketId, status, validationRound, effectiveWeight, isCollusionSuspect, quorum }`

18. **`POST /api/tickets/:id/rate`** *(Auth: `WARGA`)*
    - Body: `{ stars: 1..5, comment: string (5..200) }`
    - Syarat: tiket `CLOSED`, `UNIQUE(ticketId, userId)`.
    - Response `201`: `{ id, ticketId, departmentId, stars, comment, createdAt }`

---

### D. Meja Kerja Instansi `ADMIN_DINAS` (2 Rute Grup: Antrean + 8 Aksi)

19. **`GET /api/dinas/tickets`** *(Auth: `ADMIN_DINAS`)*
    - Query: `?status=&category=`
    - Guard: isolasi ketat `departmentId: req.user.departmentId`, urut `OVERDUE` & `slaDeadline ASC`.

20. **`POST /api/tickets/:id/:action`** *(Auth: `ADMIN_DINAS`, isolasi `departmentId`, optimistic lock `version`, `DEL` Redis)*
    - `process`: body `{}` -> `OPEN -> IN_PROGRESS`
    - `transfer`: body `{ targetDepartmentId, reason (>=15) }` -> `OPEN`, batas `min(24j, 50% SLA)` dari `syncedAt`, maks `1x`, buffer `>= 12j`
    - `out-of-scope`: body `{ agency, reason (>=20) }` -> `OUT_OF_SCOPE`
    - `reject-spam`: body `{ reason (>=15), isNsfwContent? }` -> `REJECTED_SPAM` (`OPEN`, batas `min(24j, 50% SLA)` dari `syncedAt`, karantina `7 hari` / hard-delete NSFW, pelapor `-0.5` lantai `0.1` + `24j`)
    - `resolve`: body `{ lat, lng, gpsAccuracyMeters (<=50), captureNonce, photoBase64, clientNsfwScore?, note? }` -> `<= 75m`, simpan `remainingSlaMs`, `repairDistanceMeters`, `isFastResolveAnomaly (<10m)`, `PENDING_VALIDATION`
    - `reprocess-disputed`: body `{}` -> `DISPUTED -> IN_PROGRESS` (`isAppealRound = false`, `max(0, remainingSlaMs) + 24j`)
    - `counter-dispute`: body sama seperti `resolve` -> `DISPUTED -> PENDING_VALIDATION` (maks `1x`, `isAppealRound = true`)
    - `resolve-escalated`: body `resolve` + `{ beritaAcaraBase64 (PDF/JPG/PNG <= 5MB), beritaAcaraFilename? }` -> `ESCALATED -> CLOSED`

---

## 4. Invarian Privasi & Keamanan Wajib
1. Endpoint publik (`/tickets`, `/tickets/:id`, `/tickets/:id/audit-verify`, `/rapor`) **DILARANG** mengembalikan `email`, `userId` (UUID), `deviceFingerprint`, `ipSubnetHash`, atau kolom PostGIS `location`.
2. Seluruh mutasi wajib memanggil invalidasi cache Redis (`DEL`) dan menulis baris berantai ke `AuditLog`.
3. Sesi `X-Jury-Token` **DILARANG** memutasi baris `isDemoData: false` (`403`) dan **DILARANG** mengakses `POST /api/aktivasi-mitra` (`403`).

# LaporPAK! v3.5 — Roadmap & Milestones Pengembangan

> **Acuan:** `docs/PRD.md` (v3.5), `docs/flow.md`, `docs/design.md`, `prisma/schema.prisma`, serta kondisi aktual codebase `backend/src/` & `frontend/src/` per **28 November 2026**.
> **Target:** Feature Freeze MVP **12 Desember 2026** · Pengumpulan Akhir **18 Desember 2026, 23.59 WIB**.
> **Catatan Domain:** Roadmap disusun berdasarkan domain aktual repo (**LaporPAK! v3.5** — Pelaporan & Audit Infrastruktur Publik Berbasis Peta).

---

## Ringkasan Progres & Urutan Dependensi

| Milestone | Fokus Utama | Dependensi | Status Saat Ini |
| :--- | :--- | :--- | :--- |
| **M1** | Fondasi DB/PostGIS, Auth Multi-Role, Design System & Panel Juri | — | `PARTIAL (~90%)` |
| **M2** | Peta Publik, Geofencing GPS & Pelaporan Kamera Live (`/`, `/peta`, `/lapor`) | M1 | `PARTIAL (~90%)` |
| **M3** | Meja Kerja Pemerintah & State Machine 10 Status (`/dinas`, `/dinas/peta`) | M1, M2 | `DONE (butuh regresi check)` |
| **M4** | Uji Publik, Sengketa, Anti-Buzzer v3.5 & Segel Audit (`/tiket/:id`) | M2, M3 | `DONE (butuh E2E ekstrem)` |
| **M5** | Catatan Kerja Dinas, Rating Warga & Fitur Bonus (`/catatan`, `/aktivasi-mitra`) | M3, M4 | `PARTIAL (inti selesai, bonus TODO)` |
| **M6** | Stabilisasi, QA End-to-End, Performa `< 2s` & Demo Juri `< 3 menit` | M1–M5 | `TODO` |

```mermaid
flowchart LR
    M1["M1: Fondasi, Auth & Design System"] --> M2["M2: Peta & Pelaporan Live"]
    M1 --> M3["M3: Meja Kerja Dinas"]
    M2 --> M3
    M2 --> M4["M4: Uji Publik & Anti-Buzzer"]
    M3 --> M4
    M3 --> M5["M5: Catatan Kerja & Bonus"]
    M4 --> M5
    M5 --> M6["M6: QA, Performa & Demo Juri"]
```

---

## Milestone 1 — Fondasi Data, Autentikasi Multi-Role, Design System & Panel Juri

**Status:** `PARTIAL (~90%)`

### Tujuan & Scope Utama
Menyediakan fondasi database PostGIS, autentikasi satu pintu (`WARGA`, `ADMIN_DINAS`, sesi `X-Jury-Token`), rantai audit `HMAC-SHA256`, sistem tema token semantik (`warm`, `blueprint`, `slate`), serta infrastruktur simulasi juri agar seluruh modul fitur dapat dikerjakan paralel.

### Tugas `[BACKEND]`
- [x] **Skema Prisma & PostGIS (`prisma/schema.prisma`)**: 7 model (`Department`, `User`, `Ticket`, `TicketSupport`, `TicketValidation`, `AuditLog`, `DepartmentRating`), 10 `TicketStatus`, 8 `TicketCategory`, kolom internal `location` (`geography(Point, 4326)`) terpisah dari `publicLat`/`publicLng` (4 desimal).
- [x] **Seeding (`prisma/seed-core.js`)**: 4 dinas (`integrityScore = 80`), 28 tiket contoh, akun warga demo (maks 2 tiket aktif untuk pelapor utama), 4 akun `ADMIN_DINAS`, 4 rating contoh.
- [x] **Auth & Guard (`backend/src/middlewares/auth.middleware.js`, `guard.middleware.js`, `security.middleware.js`)**: Verifikasi JWT Supabase + fallback email dinas, `GET /api/health`, `GET /api/auth/me`, `POST /api/jury/session`, `POST /api/jury/reset`, isolasi `isDemoData: true` (tolak `403` untuk data riil), rate limit juri `30/10 menit`, `X-Device-Fingerprint`.
- [x] **Audit & Infrastruktur (`backend/src/lib/crypto.js`, `redis.js`, `repositories/audit.repository.js`)**: Rantai hash `HMAC-SHA256` dengan `actorPublicRef`, `actorRole`, `actorDisplayLabel` tanpa bocor UUID.
- [ ] **Sinkronisasi `_prisma_migrations`**: Catat migrasi DDL v3.5 ke riwayat migrasi Prisma (sebelumnya diterapkan via pooler) agar deploy ulang konsisten.
- [ ] **Uji Login Dinas Supabase Nyata**: Verifikasi kredensial asli akun `ADMIN_DINAS` terhadap Supabase Auth (saat ini baru teruji lewat mock JWT).

### Tugas `[FRONTEND]`
- [x] **Design System (`frontend/src/index.css`, `tailwind.config.js`, `components/ui/*`)**: Token semantik `warm`, `blueprint`, `slate`; komponen `Button`, `Input`, `Card`, `Badge` (10 status + ikon Lucide), `Modal`, `Toast`, `Skeleton`.
- [x] **Auth & Routing (`frontend/src/context/AuthContext.tsx`, `pages/auth/LoginPage.tsx`, `components/auth/*`)**: Login email/password + Google OAuth, kartu jaminan privasi alias acak, guard `RequireAuth` & `CitizenOnly`.
- [x] **Layout & Panel (`components/layout/*`, `components/jury/JuryPanel.jsx`)**: `TopNavbar`, `BottomNavbar`, `DinasSidebar`, `ProfileDrawer` (alias, `trustScore`, cooldown/freeze, riwayat, draf lokal), dan `JuryPanel` 5 alat (termasuk `WARGA_VALIDATOR_2` & `WARGA_BARU`).
- [ ] **Aset Maskot Orisinal (`public/mascots/`)**: Tambahkan ilustrasi pose utama **Cak Pantau** (Warga) dan **Mas Sigap** (Petugas) untuk hero `/` dan empty state.

### Definition of Done (DoD)
- `GET /api/health` mengembalikan status sehat untuk DB & Redis; `npx prisma migrate status` sinkron tanpa drift.
- Login warga & admin dinas nyata mengembalikan profil ter-sanitasi (`GET /api/auth/me`) tanpa membocorkan UUID/email ke endpoint publik; redirect role (`/dinas` vs `/`) berjalan akurat.
- Panel Juri (`?jury_token=...`) aktif lintas rute, dapat switch semua peran, dan `Reset Demo` mengembalikan 4 dinas ke skor `80` serta menghapus cache Redis.
- Aset maskot tampil bersih di desktop & mobile tanpa broken image.

---

## Milestone 2 — Peta Publik, Geofencing GPS & Pelaporan Kamera Live (`/`, `/peta`, `/lapor`)

**Status:** `PARTIAL (~90%)`

### Tujuan & Scope Utama
Membangun jalur masuk publik tanpa dinding login (peta interaktif Surabaya–Sidoarjo) dan alur pembuatan laporan anti-hoaks: cek geofencing + kuota titik sebelum kamera dibuka, kamera WebRTC murni, filter kualitas piksel + NSFW 2-zona, serta pengiriman aman sinyal putus (`Idempotency-Key`).

### Tugas `[BACKEND]`
- [x] **Daftar Peta & Cek Radius (`GET /api/tickets`, `GET /api/tickets/check-radius`)**: Cache Redis `45s`, exclude `REJECTED_SPAM`, cek poligon Surabaya–Sidoarjo (`+500m`), kuota `3/3` kategori sama radius `50m` & `6/6` global radius `30m` via `ST_DWithin` pada `Ticket.location`.
- [x] **Capture Nonce & Buat Tiket Atomik (`POST /api/capture-nonce`, `POST /api/tickets`)**: Urutan wajib `Idempotency-Key` -> validasi Zod/geofencing/kuota/NSFW -> `SETNX nonce:jti` -> validasi magic bytes (`JPEG`/`WebP`, `<= 450 KB`) & upload Storage -> commit DB (dengan kompensasi rollback `DEL nonce:jti` + hapus objek yatim saat `5xx`).
- [x] **Dukung Prioritas (`POST /api/tickets/:id/support`)**: Hanya `WARGA` non-pelapor pada status `OPEN`/`IN_PROGRESS`; kelipatan `10` dukungan potong sisa SLA `15%` (hanya jika `> 6 jam`, lantai `6 jam`) & kunci flag penalti `OVERDUE` `-6 poin`.
- [x] **Anti-Fake GPS**: Validasi `gpsAccuracy <= 50m` dan deteksi *Impossible Travel* (`> 120 km/jam` antar aksi berakurasi `<= 50m`, bypass khusus sesi juri).

### Tugas `[FRONTEND]`
- [x] **Beranda & Peta Publik (`pages/warga/BerandaPage.tsx`, `PetaPage.tsx`, `components/map/CivicLeafletMap.tsx`)**: Hero ringkas `< 5 detik`, peta Leaflet cluster + 10 pin status, filter kategori/status, tombol *Reset Filter*, skeleton & retry.
- [x] **Alur Pelaporan (`pages/warga/LaporPage.tsx`, `utils/laporDraft.ts`)**: 8 kategori + chip SLA (`24j`/`72j`/`168j`), kunci GPS `<= 50m` + panduan pemulihan izin browser, cek radius pra-kamera + fallback tombol *Dukung Prioritas*, auto-save draf lokal & retry dengan `Idempotency-Key` sama.
- [x] **Kamera Live (`components/camera/LiveCameraCapture.jsx`, `webrtc-capture.js`, `nsfw-guard.js`)**: Blokir galeri & kamera virtual (`OBS`/`ManyCam`), kompresi Canvas `<= 450 KB` (0% EXIF) + watermark WIB & koordinat 4 desimal, cek kecerahan BT.601 (`Y >= 35` normal; `Y >= 12` malam `18.00–05.30 WIB` untuk 3 Darurat + PJU + Saluran), Laplacian (`< 45`, override ke-3 `isLowQualityOverride`), filter NSFW 2-zona (`0.55–0.84` ulang, `>= 0.85` blokir, timeout `> 4s` -> `isNsfwPendingReview`).
- [ ] **Code-Splitting `nsfwjs` / `@tensorflow/tfjs`**: Pastikan dynamic `import()` terpisah ke chunk async pasca-jepret agar bundle awal bebas warning `> 500 kB` dan halaman awal tetap `< 2 detik`.
- [ ] **Integrasi Maskot di `/` & Empty State**: Pasang ilustrasi **Cak Pantau** & **Mas Sigap** pada hero `/` dan kondisi filter kosong.

### Definition of Done (DoD)
- Pengunjung tanpa login dapat membuka `/` dan `/peta`, memfilter status/kategori, dan melihat timer SLA tanpa error konsol.
- Di `/lapor`, titik di luar poligon ditolak dengan pesan ramah; titik penuh (`3/3` di `50m` atau `6/6` di `30m`) mengunci kamera dan menampilkan tombol *Dukung Prioritas* sebelum warga memotret.
- Retry kirim laporan saat simulasi offline/error memakai `Idempotency-Key` yang sama dan tidak menciptakan tiket ganda.
- `npm run build` menghasilkan chunk awal ringan (model `nsfwjs` hanya diunduh saat kamera dipakai).

---

## Milestone 3 — Meja Kerja Pemerintah & State Machine 10 Status (`/dinas`, `/dinas/peta`)

**Status:** `DONE (butuh verifikasi regresi pasca-restrukturisasi backend)`

### Tujuan & Scope Utama
Menyediakan dashboard operasional terisolasi per instansi (`Dishub`, `DPU Bina Marga`, `DLH`, `Satpol PP`) beserta seluruh transisi status resmi, aturan anti-cuci-tangan mepet SLA, *Lazy Evaluation* otomatis, serta bukti perbaikan berbasis GPS `<= 75m`.

### Tugas `[BACKEND]`
- [x] **Antrean Dinas (`GET /api/dinas/tickets`)**: Isolasi ketat `where: { departmentId: req.user.departmentId }`, urut prioritas `OVERDUE` & sisa SLA tersingkat.
- [x] **8 Aksi Dinas (`POST /api/tickets/:id/:action`, `backend/src/services/dinas.service.js`)**:
  - `process` (`OPEN -> IN_PROGRESS`),
  - `transfer` (`OPEN`, batas `min(24j, 50% SLA)` dari `syncedAt`, maks `1x`, alasan `>= 15` char, buffer `max(sisa, 12j)`),
  - `out-of-scope` (instansi rujukan baku + catatan `>= 20` char),
  - `reject-spam` (`OPEN`, batas `min(24j, 50% SLA)` dari `syncedAt`, alasan `>= 15` char, karantina privat `7 hari` non-NSFW / hard-delete NSFW, penalti pelapor `-0.5` lantai `0.1` + cooldown `24j`),
  - `resolve` (`<= 75m`, simpan `remainingSlaMs`, `repairDistanceMeters`, `isFastResolveAnomaly < 10 menit`),
  - `reprocess-disputed` (Jalur A, `isAppealRound = false`, SLA `max(0, remainingSlaMs) + 24j`),
  - `counter-dispute` (Jalur B, maks `1x`, `isAppealRound = true`),
  - `resolve-escalated` (Berita Acara `PDF/JPG/PNG <= 5 MB` + Foto Live `<= 75m`).
- [x] **Lazy Evaluation & Cron (`backend/src/services/lazy-eval.service.js`, `GET /api/cron/sla`)**: Transisi atomik (`version` lock) untuk `OVERDUE` (penalti `-3`/`-6` maks `1x`), sticky `isChronicOverdue`, auto-rework `DISPUTED` (`> 24j` deterministik), `AUTO_CLOSED` (`> 72j`), dan auto-close pasca-cooling `6 jam`.
- [ ] **Verifikasi Regresi Path `backend/src/`**: Jalankan ulang `npm run check` (`scripts/self-check.mjs`) penuh setelah perpindahan folder ke `backend/src/`.

### Tugas `[FRONTEND]`
- [x] **Dashboard & Peta Dinas (`pages/dinas/DashboardPage.tsx`, `pages/dinas/PetaPage.tsx`, `components/dinas/*`)**: `StatOverview`, `AlertBanners`, `TicketTable`, `DinasActionModal` untuk seluruh 8 aksi, counter huruf `n/15` & `n/20`, kunci otomatis tombol `Oper`/`Tolak` saat lewat batas, hitung mundur `24 jam` pada `DISPUTED`, `LiveCameraCapture` (`<= 75m`), serta unggah Berita Acara pada `ESCALATED`.

### Definition of Done (DoD)
- Petugas satu dinas menerima `403`/`404` bila mencoba memutasi tiket dinas lain; warga yang mengakses `/dinas` diarahkan ke `/`.
- Seluruh 8 aksi dinas menginvalidasi cache Redis (`DEL`), menulis `AuditLog`, dan menolak konflik konkurensi dengan pesan ramah (tanpa kode HTTP mentah).
- `npm run check` lulus `17/17` pada struktur `backend/src/` terbaru.

---

## Milestone 4 — Uji Publik, Sengketa, Anti-Buzzer v3.5 & Segel Audit (`/tiket/:id`)

**Status:** `DONE (butuh verifikasi E2E skenario ekstrem)`

### Tujuan & Scope Utama
Menyelesaikan sisi audit dua arah oleh warga: perbandingan foto *Before–After*, validasi kuorum ganda anti-race-condition, 3 Benteng Anti-Buzzer (`#33`–`#35`), solusi pelapor luar kota (`48–72 jam` bebas GPS), putaran sengketa (`DISPUTED`/`ESCALATED`), serta verifikasi publik segel `HMAC-SHA256`.

### Tugas `[BACKEND]`
- [x] **Detail, Media Privat & Audit (`GET /api/tickets/:id`, `/media-signed-url`, `/audit-verify`)**: Menyertakan `repairDistanceMeters`, `repairCapturedAt`, `isFastResolveAnomaly`, `isNsfwPendingReview` (Signed URL `TTL 60s`), `isLowQualityOverride`, progres kuorum + `coolingHold`, UI action flags (`disabledReason`), dan verifikasi rantai hash publik.
- [x] **Validasi & Anti-Buzzer v3.5 (`POST /api/tickets/:id/validate`, `backend/src/services/validation.service.js`)**:
  - Transaksi `SELECT FOR UPDATE` + `version` + unique `(ticketId, validatorId, validationRound)` & `(ticketId, deviceFingerprint, validationRound)`.
  - Kuorum ganda `>= 2.0` & `>= 2` akun/HP (naik ke `>= 3.0` & `>= 3` HP bila tanpa Saksi Awal di Fase 1 `#34`), masa tunggu publik `6 jam` (`#33`, bypass sesi juri), *Shadow-Zeroed* deteksi kolusi subnet/akun ternakan (`#35`).
  - Jendela pelapor `48–72 jam` bebas GPS khusus `disputeCount == 0` (`#36`); *Klaim Palsu* (`<= 100m`, foto live, `trustScore >= 1.0`); larangan pembantah putaran 1 di `isAppealRound` + penalti `-0.5` hanya jika banding berakhir `CLOSED`.

### Tugas `[FRONTEND]`
- [x] **Halaman Detail Tiket (`pages/warga/TiketDetailPage.tsx`)**:
  - Slider *Before–After* + bukti `repairDistanceMeters` & jam WIB + lencana kuning `isFastResolveAnomaly` + overlay blur & tombol *"Tampilkan Gambar"* (`isNsfwPendingReview`).
  - Bar kuorum dinamis (`currentWeight / targetWeight`), banner masa tunggu `6 jam`, tombol *Sudah Beres* & *Klaim Palsu* (terhubung `LiveCameraCapture`) dengan teks alasan terkunci langsung di bawah tombol (ramah mobile).
  - Banner pelapor luar kota jam `48–72` + peringatan cek keaslian foto; panel **Segel Anti-Rekayasa** dengan 1 kalimat bahasa awam + tombol verifikasi; kotak **Rating Bintang 1–5** saat status `CLOSED`.
- [ ] **Verifikasi E2E Kamera Simulasi pada *Klaim Palsu***: Pastikan tombol *Simulasi Jepret Kamera* di Panel Juri berfungsi penuh saat melakukan *Klaim Palsu* di `/tiket/:id` tanpa webcam.

### Definition of Done (DoD)
- Skenario 1 HP ganti akun ditolak (pesan ramah); 2 validator beda perangkat memenuhi kuorum; masa tunggu `6 jam` menahan status non-juri dan langsung batal bila ada `1` *Klaim Palsu* sah.
- Skenario Jalur A (kerja ulang -> pembantah 1 tidak dihukum) vs Jalur B (banding disetujui 2 warga lain -> pembantah 1 kena `-0.5` + cooldown) dan bantahan ke-2 (`ESCALATED` `-5 poin`) berjalan sesuai `docs/flow.md`.
- Tombol *Verifikasi Segel Digital* menampilkan status terverifikasi dengan `actorDisplayLabel` (`Warga-...` / nama dinas / `Sistem LaporPAK!`) tanpa UUID.

---

## Milestone 5 — Catatan Kerja Dinas, Rating Warga & Fitur Bonus v3.5 (`/catatan`, `/aktivasi-mitra`)

**Status:** `PARTIAL (fitur inti Catatan Kerja + Rating selesai; item Bonus Minggu 4 belum)`

### Tujuan & Scope Utama
Menyajikan papan akuntabilitas publik berbahasa manusia (**Catatan Kerja Dinas**) yang memadukan skor otomatis objektif (`0–100`) dengan rating bintang warga (`1–5`), plus fitur bonus pasca-MVP bila waktu sebelum Feature Freeze mencukupi.

### Tugas `[BACKEND]`
- [x] **Catatan Kerja & Rating (`GET /api/rapor`, `POST /api/tickets/:id/rate`, `backend/src/services/rapor.service.js`)**: Cache Redis `180s`, `integrityScore`, rasio tepat waktu, `isChronicOverdue`, rasio `OUT_OF_SCOPE` (`> 25%`) & `REJECTED_SPAM` (`> 20%`), agregasi `averageRating`/`ratingCount`/`recentRatings`, constraint `UNIQUE(ticketId, userId)` hanya untuk `WARGA` pada tiket `CLOSED`.
- [x] **API Aktivasi Mitra (`POST /api/aktivasi-mitra`)**: Kode aktivasi sekali pakai untuk instansi baru (diblokir `403` untuk sesi juri).
- [ ] *(Bonus)* **2 Token Capture Nonce Offline (`24 jam`)**: Perluasan `POST /api/capture-nonce` untuk mode antrean offline penuh.

### Tugas `[FRONTEND]`
- [x] **Catatan Kerja Warga & Dinas (`pages/warga/CatatanPage.tsx`, `pages/dinas/CatatanPage.tsx`)**: Rename label `/rapor` -> **Catatan Kerja Dinas** (route `/rapor` & `/dinas/rapor` redirect mulus), kartu 4 dinas bebas jargon, lencana peringatan rasio lempar/tolak, rata-rata bintang + ulasan warga, filter kategori + empty state.
- [ ] *(Bonus)* **Halaman `/aktivasi-mitra`**: Form aktivasi mitra instansi baru (email resmi, password, kode aktivasi sekali pakai).
- [ ] *(Bonus)* **Offline Queue `IndexedDB` + Sinkronisasi Otomatis**: Sinkronisasi antrean draf + foto saat sinyal kembali pulih, terhubung tombol *"Sinkronkan Sekarang"* di `ProfileDrawer`.
- [ ] *(Bonus)* **Heatmap Gradien & 5 Pose Ekspresi Maskot**: Peta panas kerawanan di `/catatan` dan variasi pose dinamis Cak Pantau & Mas Sigap.

### Definition of Done (DoD)
- Rating baru pada tiket `CLOSED` langsung menginvalidasi cache Redis dan memperbarui rata-rata bintang + ulasan di `/catatan`.
- Akun `ADMIN_DINAS` dan pengunjung belum login tidak bisa mengisi rating (hanya baca).
- Item bonus diimplementasikan bertahap tanpa mengganggu stabilitas jalur MVP.

---

## Milestone 6 — Stabilisasi, QA End-to-End, Performa & Kesiapan Demo Juri

**Status:** `TODO`

### Tujuan & Scope Utama
Memastikan seluruh sistem lolos seluruh 37 penguncian `PRD v3.5`, cepat (`< 2 detik`), bebas regresi setelah restrukturisasi folder, serta siap diuji dewan juri dalam `< 3 menit` dari perangkat tanpa webcam.

### Tugas `[BACKEND]`
- [ ] **Full Self-Check & Commit Hygiene**: Jalankan `npm run check` (`17/17` suite) pasca-restrukturisasi `backend/src/` dan rapikan commit working tree per kelompok fitur.
- [ ] **Load Test Ringan & Audit Privasi**: Uji beban ringan `GET /api/tickets`, `GET /api/rapor`, `GET /api/tickets/:id`; pastikan 0 kebocoran `userId`, `email`, `deviceFingerprint`, atau koordinat presisi `Ticket.location`.
- [ ] **Uji Produksi Vercel `sin1`**: Verifikasi cron `/api/cron/sla`, Redis invalidation, Supabase Storage private Signed URL, dan `POST /api/jury/reset`.

### Tugas `[FRONTEND]`
- [ ] **Audit Build, Typecheck & Aksesibilitas**: Pastikan `npm run typecheck`, `npm run build`, dan unit test frontend lulus 100% tanpa chunk warning berlebih; verifikasi 0 console error & 0 horizontal overflow di desktop (`1280px`) dan mobile (`375px`).
- [ ] **Dry-Run Demo Juri `< 3 Menit`**: Uji alur `Flowchart 8` lengkap (`WARGA_PELAPOR` -> `ADMIN_DPU` -> `WARGA_VALIDATOR` -> `WARGA_VALIDATOR_2` -> Verifikasi Segel -> `/catatan` -> Reset Demo) tanpa webcam, termasuk `Percepat Waktu` (`+25j` / `+49j`).
- [ ] **Dokumentasi & Materi Penjurian**: Pastikan tautan produksi beserta `?jury_token=...` berada di baris teratas `README.md`, siapkan Video Demo `< 3 menit` (Google Drive *viewer*), dan siapkan ringkasan Q&A Anti-Buzzer & Screen Spoofing.

### Definition of Done (DoD)
- `npm run check`, `npm run typecheck`, `npm run build`, dan unit test frontend semuanya lulus hijau.
- Seluruh halaman publik termuat `< 2 detik` di Vercel publik (*Vercel Authentication* nonaktif).
- Demo juri end-to-end tuntas `< 3 menit` dan `Reset Demo` mengembalikan state bersih secara atomik.

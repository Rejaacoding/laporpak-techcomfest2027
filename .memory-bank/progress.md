# Progress — Status Fitur & Backlog LaporPAK!

## Selesai & Terverifikasi (`[x]`)
- [x] **Database & Security Lockdown (`US-001`):** Skema Prisma + PostGIS + index GIST, RLS lockdown di 7 tabel (`401` untuk public anon key), seed 4 instansi & 28 tiket demo + 4 rating awal.
- [x] **Core Backend Workflows (`US-003`, `US-004`, `US-005`, `US-006`, `US-007`):**
  - Pre-camera radius check (`50 m` / `30 m`), pembuatan tiket atomik idempoten (`Idempotency-Key` + `CAPTURE_NONCE`), dukungan prioritas (`10` dukungan pangkas 15% sisa SLA).
  - 8 aksi Dinas di `/dinas` (`process`, `transfer`, `out-of-scope`, `reject-spam`, `resolve`, `reprocess-disputed`, `counter-dispute`, `resolve-escalated` PDF).
  - Kuorum warga sekitar berbasis trust weight + `X-Device-Fingerprint`, *Lazy Evaluation*, segel `HMAC-SHA256`, `17/17` suite E2E `scripts/self-check.mjs` lulus.
- [x] **Penguatan Anti-Buzzer v3.5 (`#33`–`#37`):** Cooling window `6 jam`, jangkar saksi awal (`2.0` vs `3.0` poin), shadow-zero anti-kolusi, penanda *fast resolve anomaly* `< 10 menit`, `DepartmentRating` + API rating.
- [x] **Kamera & Panel Simulasi Juri (`US-009`, `US-010`):** `LiveCameraCapture.jsx` (blokir virtual camera, watermark koordinat, kecerahan BT.601 siang `35` / malam `12`, NSFWJS client + server guard) & `JuryPanel.jsx` `5` alat + 16 foto `.webp` kalibrasi + PDF sample.
- [x] **Seluruh 9 Halaman Frontend Live (`US-008`, `US-011`, `US-013`, `US-014`, `US-015`):** `/`, `/peta`, `/lapor`, `/tiket/:id`, `/catatan`, `/login`, `/dinas`, `/dinas/peta`, `/dinas/catatan`, ditambah `ProfileDrawer` global dan 7/7 unit test frontend + `tsc --noEmit` 0 error.
- [x] **Peta Nyata, Live Sync, Upstash Redis & Hardening (`ff6e639`..terkini):** 6 halaman peta pakai `CivicLeafletMap` (Esri + OSM fallback), `useLiveSync`, cache versioning O(1) & Redis pipeline, code-splitting entry JS (`85.39 kB`), CSP/security headers di `vercel.json`, `/api/cron/sla` fail-closed, rate limiter mutasi non-juri, scrub `?jury_token=`, dan audit endpoint live (`17/17` self-check).

- [x] **Maskot, Halaman Tamu, Audit UX & Optimisasi Aset (`df94ec3`..`e014e11`):** Maskot Pipit/Bero (outline seragam & baseline sejajar) + favicon terkompresi, halaman tamu awal (`BerandaTamu`, `LaporPerluMasuk`, `ProfilPage`), `AktivasiMitraPage` sinkron kontrak backend + auth, `offlineQueue.ts` + `8/8` unit test, chunk kamera NSFW dipisah per model (`~3.5 MB`), `vercel.json` rewrites lengkap, dan `17/17` self-check lolos.
- [x] **Upgrade UI/UX Navigasi & Alur Beranda (`3cf15c8`..terkini):** `TopNavbar` kapsul *sticky-hover*, hero panoramic skyline Surabaya–Sidoarjo (`skyline-sby-sda.svg`) melebur ke alur 1 jalur `#F6EAD7`, slider interaktif Sebelum/Sesudah instan terhubung ke 8 pasang foto kasus nyata `/samples/*`, blok privasi *full-bleed* `#0B3B37`, footer 3-kolom menempel dasar (`pb-16 md:pb-0`), perapihan `BerandaPage`, `ProfilPage`, `LaporPerluMasuk` (`min-h-dvh`, `/login?mode=register`), `tasteskill lint` `0 FAIL`, `tsc --noEmit` 0 error, `8/8` unit test & build live di Vercel.

## Belum Selesai / Remaining Gaps (`[ ]`)
- [ ] **Konfigurasi & Verifikasi Produksi (Reza):**
  - Konfirmasi Realtime Replication aktif di Supabase untuk `Ticket` & `DepartmentRating` (`CRON_SECRET` sudah terpasang & `401`/`200` terverifikasi).
- [ ] **QA Browser Menyeluruh & Deliverable Lomba:**
  - Uji klik end-to-end di browser produksi pasca-CSP (OAuth Google, WebRTC `/lapor`, Klaim Palsu `/tiket/:id`, alur juri `< 3 menit`).
  - Rekam Video Demo `< 3 menit` + finalisasi materi Q&A Juri.
- [ ] **Opsional / Hygiene:** Catat riwayat migrasi v3.5 ke `_prisma_migrations` via koneksi direct non-pooler; rotasi secret `.env` pasca lomba.

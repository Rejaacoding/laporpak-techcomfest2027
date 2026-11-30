# Active Context — Kondisi Terkini & Fokus Selanjutnya

**Snapshot Repo:** Branch `arya` dan `main` sinkron pasca PR #4 (`df94ec3`) + patch UX/bundle/aset · Live di `https://laporpak-techcomfest2027.vercel.app/`

## Apa yang Baru Dikerjakan (27–29 Nov 2026)
- **Peta Jalanan Nyata (`ff6e639`, `3e91488`):** Seluruh 6 peta SVG statis (`/`, `/peta`, `/lapor`, `/catatan`, `/dinas/peta`, `/dinas/catatan`) diganti `CivicLeafletMap.tsx` memakai tile Esri World Topo Map (+ fallback OSM), poligon Surabaya–Sidoarjo, pin 10 status, klaster panas, radius GPS `50 m`, dan `flyTo`.
- **Real-Time & Polish UI (`ff6e639`):** Tambah `useLiveSync.ts` (Supabase Realtime `postgres_changes` + polling tab aktif 25s + refresh focus 8s + tick `nowMs` 30s untuk countdown SLA & WIB stamp), perbaiki hierarki hero Beranda + micro-animasi `prefers-reduced-motion` (`index.css`, `Modal.jsx`, `ProfileDrawer.tsx`).
- **Optimisasi Upstash Redis, Keamanan & Bundle (`86c6ce9`, `e014e11`):**
  - Upgrade Redis `/pipeline` atomik & cache versioning O(1) (`cv:public`); cache JWT Supabase, profil + UUID alias `ADMIN_DINAS`, `/api/tickets`, `/api/rapor`, `/api/dinas/tickets`, `/api/tickets/:id`, `/api/tickets/check-radius`, dan signed URL (menurunkan latensi warm endpoint dari ~1–1.8 detik ke ~60–85 ms).
  - Tutup celah audit keamanan: `/api/cron/sla` butuh bearer/cron guard (`401`), `/api/aktivasi-mitra` dikunci di produksi (`403`), foto karantina spam dibatasi `ADMIN_DINAS`, IP rate limit pakai trusted Vercel header, CSP + security header aktif di `vercel.json`, dan redirect backslash diblokir di `LoginPage.tsx`.
  - Code-splitting route (`React.lazy`) + `manualChunks` memangkas entry JS awal dari `801.53 kB` ke `85.39 kB`, ditambah deduplikasi `GET` in-flight di `api.js`.
- **Hardening Keamanan Lanjutan (`72441a2`):** `/api/cron/sla` kini *fail-closed* di produksi (wajib bearer `CRON_SECRET`/`SERVER_SECRET`, tanpa bypass `User-Agent` atau token juri), rate limiter mutasi non-juri (`30 req/menit/aktor`) terpasang di seluruh aksi warga & dinas, `?jury_token=` otomatis dibersihkan dari URL (`history.replaceState`) di `JuryPanel.jsx`, dan potensi bentrok ID pada `aktivasiMitraController` ditutup.
- **Integrasi PR #4 Fatih + Audit Fullstack UX & Bundle (29–30 Nov 2026):**
  - Merge halaman tamu `BerandaTamu.tsx`, `LaporPerluMasuk.tsx`, `ProfilPage.tsx`, `AktivasiMitraPage.tsx`, tema `warm`, antrean offline IndexedDB (`offlineQueue.ts`), maskot Pipit & Bero, dan fix angka `0` di `TiketDetailPage.tsx`.
  - Tambal temuan audit: perbaiki kontrak `AktivasiMitraPage.tsx` (`activationCode` + wajib login `accessToken` + `refreshProfile`), hapus `vendor-nsfw` manual chunk (memangkas chunk kamera dari `39.5 MB` ke `~3.5 MB`), kompres aset maskot/favicon (`~5.0 MB` ke `58 KB` WebP/PNG), tambah link `/peta` untuk guest desktop di `TopNavbar.tsx`, dan daftarkan `/profil` + `/aktivasi-mitra` di `vercel.json` `rewrites`.
  - Redesign Hero & Alur Beranda `BerandaTamu.tsx` + Halaman Tamu (`56bce6c`, `f8648be`, `0 FAIL` lint): skyline Surabaya & Sidoarjo (`public/mascots/skyline-sby-sda.svg`) mengalir ke alur 1 jalur `#F6EAD7`, slider Sebelum/Sesudah interaktif terhubung ke 8 kasus nyata `public/samples/*`, blok deep-teal `#0B3B37`, footer penutup bersih, `TopNavbar` kapsul *sticky-hover*, serta perapihan `ProfilPage.tsx` & `LaporPerluMasuk.tsx` (`min-h-dvh`, CTA `/login?mode=register`).

## Branch & Status Tim
- `main` / `origin/main` / `arya` / `origin/arya`: sinkron di commit hardening + audit UX terbaru.
- `origin/reza`: `6d35db9` (sudah pasang `CRON_SECRET` di Vercel Production & verifikasi QA browser CSP).
- `origin/fatih`: `ad76926` (PR #4 sudah di-merge ke `main`).

## Langkah Berikutnya (Prioritas)
1. **Reza & Tim:** Uji klik end-to-end terbaru di produksi (terutama `/aktivasi-mitra`, `/profil`, tamu `/peta`, kamera `/lapor`), verifikasi Supabase Realtime Replication (`Ticket` & `DepartmentRating`), dan rekam Video Demo `< 3 menit`.
2. **Arya:** Siaga patch jika ditemukan kendala saat perekaman demo; rotasi secret `.env` pasca periode lomba.

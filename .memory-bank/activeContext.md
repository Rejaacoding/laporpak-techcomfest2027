# Active Context — Kondisi Terkini & Fokus Selanjutnya

**Snapshot Repo:** `2026-12-07` · Branch `arya`, `main`, `origin/main`, dan `origin/arya` sinkron di `5495e26` (`Vercel=success`) · Live di `https://laporpak-techcomfest2027.vercel.app/`

## Apa yang Baru Dikerjakan

### Sesi Terkini (7 Des 2026 — `20e7976`..`5495e26`)
- **Konsistensi Navigasi Mobile Berbasis Role (`20e7976`):**
  - Buat SSOT `frontend/src/utils/mobileNav.ts` untuk memisahkan navigasi mobile secara tegas per peran:
    - **Tamu (`!user`):** Tanpa `BottomNavbar`; memakai top `Header`/`TopNavbar` + tombol burger `≡` di semua halaman.
    - **`WARGA`:** `BottomNavbar` 5 tab (`Beranda`, `Peta`, FAB `Lapor`, `Kinerja`, `Profil`) tanpa tombol burger.
    - **`ADMIN_DINAS`:** `BottomNavbar` 4 tab (`Antrean` `/dinas`, `Peta` `/dinas/peta`, `Kinerja` `/dinas/catatan`, `Profil` `/profil`) tanpa tombol burger; klik logo mengarah ke `/dinas`.
  - Pasang `BottomNavbar` + `pb-24 md:pb-0` di `frontend/src/pages/dinas/{DashboardPage,PetaPage,CatatanPage}.tsx` serta padding bawah kondisional pada halaman publik/warga agar tamu tidak punya ruang kosong di bawah layar.
- **Audit & Perbaikan Bug Frontend + Backend (`20e7976`):**
  - `frontend/src/components/ui/Modal.jsx`: pindahkan `onClose` & `blocking` ke ref (`useEffect(..., [open])`) agar mengetik di `DinasActionModal` tidak memindahkan fokus kembali ke tombol `X`.
  - `frontend/src/components/map/CivicLeafletMap.tsx`: tutup popup Leaflet saat `selectedPinId === null` (`map.closePopup()` + reset `openPopupPinIdRef`), dan ganti atribut inline `onerror="..."` yang melanggar CSP dengan listener JS `error` di `popupopen` (menurunkan error konsol DevTools dari `11` ke `2`).
  - `frontend/src/utils/humanize.js`: prioritaskan `data.error.message` dari backend sebelum fallback generik `HUMAN_ERRORS[code]`.
  - `frontend/src/utils/ticketMappers.ts`: perbaiki satuan `formatDuration` multi-hari dari `2j` ke `2h` (hari) dan lengkapi tipe `validationStartedAt`, `disputedAt`, `slaInitialHours`.
  - `backend/src/services/ticket.service.js` & `backend/src/services/dinas.service.js`: sertakan `validationStartedAt`, `disputedAt`, `slaInitialHours` pada payload list.
  - `backend/src/services/me.service.js`: tangani aksi `DINAS_TRANSFER_TICKET` pada penyusun pesan notifikasi.
  - `backend/src/services/lazy-eval.service.js`: hapus batas atas `<= 72h` pada langkah `3b` agar tiket terverifikasi kuorum yang melewati cooling window 6 jam tetap berstatus `CLOSED`, bukan jatuh ke `AUTO_CLOSED`.
  - `frontend/src/pages/warga/ProfilPage.tsx` & `frontend/src/components/layout/NotificationBell.tsx`: perbaiki guard Jury Mode (`!accessToken && !isJuryMode`) dan lengkapi metadata status `AUTO_CLOSED`.
  - `frontend/src/pages/dinas/PetaPage.tsx`: kunci dependensi fetch detail pada `selectedPin?.id` agar tidak flash skeleton tiap 30 detik.
  - `frontend/src/constants/designTokens.js` & `frontend/index.html`: hapus duplikat kunci `JURY_REAL_DATA_BLOCKED` dan preload global `skyline-sby-sda.webp`.
  - Tambah unit test `frontend/tests/mobileNav.test.mjs`, `frontend/tests/ticketMappers.test.mjs`, dan `backend/tests/notifications.test.mjs` (seluruh `28/28` unit test lulus).
- **Sinkronisasi Popup Foto Peta & Bottom Sheet (`5e5112f`):**
  - Kembalikan `showPhotoPins` di `frontend/src/pages/warga/PetaPage.tsx` dan `frontend/src/pages/dinas/PetaPage.tsx` agar popup foto tetap muncul di atas pin peta.
  - Hapus duplikasi foto di dalam Bottom Sheet, kirim `selectedPinId={sheetClosing ? null : (selectedPin?.id ?? null)}` agar tap `X` langsung menutup popup Leaflet tanpa jeda (`0 ms`), sembunyikan legenda mobile saat pin aktif, dan set `openPopupPinIdRef.current = pin.id` di `CivicLeafletMap.tsx` saat klik marker.
- **Perbaikan Tombol Modal Dinas di Mobile 360px (`5495e26`):**
  - `frontend/src/components/dinas/DinasActionModal.tsx`: ubah footer dari `flex items-center justify-end gap-2.5 pt-2` ke `flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2`, tombol `Batal` memakai `w-full sm:w-auto shrink-0`, dan tombol konfirmasi utama memakai `w-full sm:w-auto !whitespace-normal text-center` agar `Batal` tidak terpotong ke kiri pada layar sempit.

### Ringkasan Milestone Sebelumnya (1–6 Des 2026 — `c5c5f12`..`de6321e`)
- **Auto-Routing 8 Instansi & Rapor (`8f9c41b`, `a7ef258`, `7d9880b`):** Auto-routing GPS ke 8 dinas (4 Kota Surabaya + 4 Kab. Sidoarjo), upgrade leaderboard + detail modal `/catatan`, feed `/api/activity/recent`, dan profil/notifikasi `ADMIN_DINAS`.
- **Redesign Tiket Detail, Peta & Beranda Warga (`ec36460`, `4b0379a`, `c1032ef`, `c3ab695`):** Layout 2-kolom desktop + mobile-first `/tiket/:id` lengkap dengan segel rantai `SHA-256` & kartu bukti Canvas PNG; Apple Maps peek/expand sheet di `/peta`; z-index stack global standar; dan perbaikan visual login + maskot Pipit & Bero (`ea711be`, `4a1af27`).
- **Performa Web, Motion & 404 (`ea7a1eb`, `aa0cad0`, `fc43756`, `0ad027e`, `6e267ab`, `de6321e`):** Lazy-load Supabase SDK & peta beranda, kompresi aset + cache 1 tahun, halaman 404 interaktif Pipit & Bero, animasi GPU-only mobile, metadata OG/PWA, serta pemulihan layout landing tamu `0ad027e`.

## Branch, Status Tim & Batasan Kerja
- `main` / `origin/main` / `arya` / `origin/arya`: sinkron penuh di `5495e26` (Vercel live terverifikasi `assets/index-Cxi7316i.js`, `assets/index-DmB2GuO9.css`).
- `origin/reza`: `5e1dd59`.
- `origin/fatih`: `3593dd4`.
- **Batasan Tim:** Jangan ubah file milik Reza (`LaporPage.tsx`, `login.css`, `laporpak-bg-kota.svg`, `backend/src/lib/redis.js`) kecuali ada bug nyata; jaga `main` selalu bersih untuk perekaman video demo Fatih.

## Langkah Berikutnya (Prioritas)
1. **Inspeksi 2 Error Konsol Tersisa:** Cek detail 2 error terakhir di Firefox DevTools (turun dari `11` setelah hapus inline `onerror`) bila masih muncul di produksi, lalu patch bila berasal dari kode aplikasi.
2. **Verifikasi Visual Mobile Pasca-Deploy (`5495e26`):** Hard refresh `/dinas`, `/peta`, dan `/dinas/peta` di mobile 360px untuk memastikan tombol modal `DinasActionModal`, popup foto peta, dan bottom nav peran sudah sesuai ekspektasi.
3. **Finalisasi Lomba (Menjelang Feature Freeze 12 Des 2026):** Konfirmasi Realtime Replication Supabase (`Ticket`, `DepartmentRating`), rekam Video Demo `< 3 menit` bersama Fatih/Reza, dan rotasi secret `.env` pasca periode lomba.

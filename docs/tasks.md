# LaporPAK! v3.5 — Daftar Tugas Paralel Modul Inti

> **Acuan Kontrak:** `docs/api-contract.md`, `docs/PRD.md`, `docs/flow.md`, `docs/milestones.md`.
> **Tujuan Fase Ini:** Menyinkronkan & mengeraskan modul inti (**Auth Multi-Role**, **Pelaporan + GPS Geofencing**, **Meja Kerja Dinas**, **Uji Publik + Anti-Buzzer v3.5**, **Catatan Kerja Dinas**) antara Backend & Frontend sesuai `docs/api-contract.md`.

---

## Pembagian Kepemilikan File (Zero Overlap)

| Track | Subagent | Area File Eksklusif | Larangan |
| :--- | :--- | :--- | :--- |
| **`[BACKEND]`** | `BackendEngineer` | `backend/**`, `scripts/**` | Dilarang mengedit `frontend/**`, `public/**`, `docs/**` |
| **`[FRONTEND]`** | `FrontendEngineer` | `frontend/**`, `public/mascots/**` | Dilarang mengedit `backend/**`, `prisma/**`, `scripts/**`, `docs/**` |

---

## Track `[BACKEND]` — `BackendEngineer`

- [ ] **`BE-01` Audit & Sinkronisasi Kontrak API (`backend/src/**`)**
  - Cocokkan seluruh 20 endpoint di `backend/src/routes/api.routes.js`, `controllers/api.controller.js`, dan `services/*.service.js` dengan `docs/api-contract.md`.
  - Pastikan tidak ada kebocoran field sensitif (`email`, `userId`, `deviceFingerprint`, `ipSubnetHash`, `location`) pada response publik (`GET /api/tickets`, `GET /api/tickets/:id`, `GET /api/tickets/:id/audit-verify`, `GET /api/rapor`).
  - Pastikan seluruh pesan error `4xx`/`5xx` ramah berbahasa Indonesia dan selaras kontrak (tidak membocorkan stack trace / error Prisma mentah).

- [ ] **`BE-02` Audit Regresi & Kelengkapan `scripts/self-check.mjs`**
  - Periksa seluruh import path di `scripts/self-check.mjs` pasca-perpindahan `src/` -> `backend/src/`.
  - Pastikan `scripts/self-check.mjs` mencakup pengujian kontrak privasi publik (0 bocor `email`/`deviceFingerprint`/`ipSubnetHash`) serta modul inti v3.5 (`#33` cooling window, `#34` saksi awal, `#35` deteksi kolusi, `#36` fast-resolve anomaly, `#37` rating bintang + `GET /api/rapor`). Tambah assert bila ada celah yang belum teruji.

- [ ] **`BE-03` Ringkasan Perubahan & Daftar Risiko**
  - Laporkan daftar file yang disentuh, temuan ketidaksesuaian kontrak yang diperbaiki, dan risiko terbuka (mis. `_prisma_migrations` atau env). *Jangan jalankan test/build di dalam subagent; verifikasi dijalankan sekali oleh integrator setelah kedua track selesai.*

---

## Track `[FRONTEND]` — `FrontendEngineer`

- [ ] **`FE-01` Audit & Sinkronisasi Kontrak UI <-> API (`frontend/src/**`)**
  - Cocokkan `frontend/src/services/api.js` serta halaman inti (`BerandaPage.tsx`, `PetaPage.tsx`, `LaporPage.tsx`, `TiketDetailPage.tsx`, `CatatanPage.tsx`, `dinas/DashboardPage.tsx`, `dinas/PetaPage.tsx`, `dinas/CatatanPage.tsx`, `LoginPage.tsx`) dengan `docs/api-contract.md`.
  - Pastikan pesan error di UI selalu diterjemahkan ramah warga (tidak menampilkan status HTTP mentah seperti `409`/`422`/`500` ke layar).
  - Pastikan alur *Simulasi Jepret Kamera* dari `JuryPanel` terhubung mulus saat *Klaim Palsu* di `TiketDetailPage.tsx` (selain di `LaporPage.tsx` dan `DinasActionModal.tsx`).

- [ ] **`FE-02` Optimasi Code-Splitting `nsfwjs` & `@tensorflow/tfjs`**
  - Periksa `frontend/vite.config.js` dan `frontend/src/components/camera/nsfw-guard.js` agar `nsfwjs` & `@tensorflow/tfjs` benar-benar terpisah pada chunk async yang hanya dimuat saat kamera dipakai, mengurangi ukuran bundle awal (`> 500 kB` chunk warning).

- [ ] **`FE-03` Aset Maskot Orisinal SVG (`public/mascots/`) & Integrasi Hero**
  - Buat 2 aset SVG orisinal ringan, bersih, dan sesuai palet **Civic Tactical** (`#0F766E` Teal, `#F59E0B` Amber, `#0F172A` Slate):
    - `public/mascots/cak-pantau.svg` (Warga pelapor ramah dengan helm/topi civic + ikon kamera/pin)
    - `public/mascots/mas-sigap.svg` (Petugas sigap dengan rompi safety + peralatan perbaikan)
  - Integrasikan keduanya secara halus dan responsif di hero `frontend/src/pages/warga/BerandaPage.tsx` (dengan fallback `alt` yang jelas, tidak mengganggu LCP atau layout mobile).

- [ ] **`FE-04` Ringkasan Perubahan**
  - Laporkan daftar file yang disentuh & temuan kontrak yang diperbaiki. *Jangan jalankan build/typecheck di dalam subagent; verifikasi dijalankan sekali oleh integrator setelah kedua track selesai.*

---

## Track Integrasi & Review (Parent)

- [ ] Review diff kedua subagent terhadap `docs/api-contract.md`.
- [ ] Jalankan verifikasi satu kali: `npm run typecheck`, `npm run build`, unit test frontend (`node --test frontend/tests/*.test.mjs`), dan `npm run check`.
- [ ] Pastikan seluruh check hijau sebelum menyerahkan laporan final.

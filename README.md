# LaporPAK! v3.5 — Sistem Audit & Pelaporan Infrastruktur Publik Dua Arah Berbasis Peta

> **URL Live Produksi:** `https://laporpak-techcomfest2027.vercel.app/`  
> **Tautan Simulasi Dewan Juri (Techcomfest 2027):**  
> `https://laporpak-techcomfest2027.vercel.app/?jury_token=<JURY_SECRET_TOKEN>`

## Panduan Demo Dewan Juri (< 3 Menit)
1. **Buka Tautan Juri (`?jury_token=...`)** — Panel Juri melayang otomatis aktif di pojok layar (isolasi 100% dari data warga asli).
2. **Lapor Warga & Kamera Live (`/lapor`)** — Pilih kategori darurat/reguler -> tekan **Ambil Foto Langsung** -> klik **Simulasi Jepret Kamera** di Panel Juri -> kirim laporan (timer SLA otomatis berjalan).
3. **Meja Kerja Dinas (`/dinas`)** — Ganti peran ke **Petugas Dinas** di Panel Juri -> klik **Proses Sekarang** -> klik **Kirim Bukti Selesai** + **Simulasi Jepret Kamera** (status pindah ke `PENDING_VALIDATION`).
4. **Uji Publik, Anti-Buzzer & Audit Trail (`/tiket/:id`)** — Ganti peran ke **Warga Validator** -> uji **Klaim Palsu** atau **Konfirmasi Selesai** (perlindungan *Cooling Period 6 jam*, *Kuorum 3.0*, *Anti-Subnet Buzzer*, dan *Fast-Resolve Anomaly* aktif) -> klik **Verifikasi Rantai Audit SHA-256**.
5. **Catatan Kerja Dinas & Rating Warga (`/catatan`)** — Lihat skor integritas dinas, peta klaster rawan Sidoarjo–Surabaya, dan ulasan bintang warga (`#37`). Tekan **Reset Data Simulasi** di Panel Juri kapan saja.

## Struktur Pembagian Kerja Tim
- **Arya (Backend & Integrasi):** `prisma/`, `backend/src/`, `api/`
- **Fatih (Frontend UI/UX & Maskot):** `frontend/src/pages/`, `frontend/src/components/`, `public/mascots/`
- **Reza (Fullstack, Infra, Kamera & Demo):** `backend/src/middlewares/`, `frontend/src/components/camera/`, `frontend/src/components/jury/`

## Menjalankan di Lokal (Node >= 20)
1. Simpan `.env` di **root folder repo** (lihat contoh di `.env.example`).
2. Install dependency:
   ```bash
   npm install
   npm --prefix frontend install --include=dev
   ```
3. Jalankan backend + frontend di 2 terminal dari root repo:
   ```bash
   # Terminal 1 (Backend API :5050)
   npm run dev

   # Terminal 2 (Frontend Vite :5173)
   npm --prefix frontend run dev
   ```
4. Buka `http://localhost:5173` di browser (Vite otomatis mem-proxy `/api`, `/samples`, dan `/geo` ke `:5050`).

## Verifikasi
```bash
npm run check              # 17 suite E2E backend, privasi & keamanan v3.5
npm --prefix frontend run typecheck && npm --prefix frontend run build
```

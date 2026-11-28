# LaporPAK! v3.5 — Sistem Audit & Pelaporan Infrastruktur Publik Dua Arah Berbasis Peta

> **Tautan Simulasi Dewan Juri (Techcomfest 2027):**  
> `https://[URL-VERCEL-TIM].vercel.app/?jury_token=<JURY_SECRET_TOKEN>`

## Panduan Demo Dewan Juri (< 3 Menit)
1. **Buka Tautan Juri (`?jury_token=...`)** — Panel Juri melayang otomatis aktif di pojok layar (isolasi 100% dari data warga asli).
2. **Lapor Warga & Kamera Live (`/lapor`)** — Pilih kategori darurat/reguler -> tekan **Ambil Foto Langsung** -> klik **Simulasi Jepret Kamera** di Panel Juri -> kirim laporan (timer SLA otomatis berjalan).
3. **Meja Kerja Dinas (`/dinas`)** — Ganti peran ke **Petugas Dinas** di Panel Juri -> klik **Proses Sekarang** -> klik **Kirim Bukti Selesai** + **Simulasi Jepret Kamera** (status pindah ke `PENDING_VALIDATION`).
4. **Uji Publik, Anti-Buzzer & Audit Trail (`/tiket/:id`)** — Ganti peran ke **Warga Validator** -> uji **Klaim Palsu** atau **Konfirmasi Selesai** (perlindungan *Cooling Period 6 jam*, *Kuorum 3.0*, *Anti-Subnet Buzzer*, dan *Fast-Resolve Anomaly* aktif) -> klik **Verifikasi Rantai Audit SHA-256**.
5. **Catatan Kerja Dinas & Rating Warga (`/catatan`)** — Lihat skor integritas dinas, peta klaster rawan Sidoarjo–Surabaya, dan ulasan bintang warga (`#37`). Tekan **Reset Data Simulasi** di Panel Juri kapan saja.

## Menjalankan Lokal & Verifikasi
```bash
npm install
npm run dev                # Jalankan API Express (:5050) + Vite Frontend (:5173)
npm run check              # 17 suite E2E backend, privasi & keamanan v3.5
npm --prefix frontend run typecheck && npm --prefix frontend run build
```

## Struktur Pembagian Kerja Tim
- **Arya (Backend):** `prisma/`, `backend/src/`, `api/`
- **Fatih (Frontend UI/UX):** `frontend/src/pages/`, `frontend/src/components/`, `public/mascots/`
- **Reza (Fullstack, Infra & Demo):** `backend/src/middlewares/`, `frontend/src/components/camera/`, `frontend/src/components/jury/`

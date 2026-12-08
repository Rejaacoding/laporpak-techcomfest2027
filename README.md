<p align="center">
  <img src="public/mascots/og-cover.jpg" alt="LaporPAK! — Sistem Audit & Pelaporan Infrastruktur Publik Dua Arah" width="100%" />
</p>

# LaporPAK! — Sistem Audit & Pelaporan Infrastruktur Publik Dua Arah

**Web Application Competition — Techcomfest 2027 (UKM PCC Politeknik Negeri Semarang)**  
**Sub-Tema 1:** Smart Governance & Public Service (**SDG 16:** *Peace, Justice, and Strong Institutions*)  
**Wilayah Layanan:** Kota Surabaya & Kabupaten Sidoarjo

- **Live Aplikasi:** [https://laporpak-techcomfest2027.vercel.app](https://laporpak-techcomfest2027.vercel.app)
- **Akses Pengujian (Hybrid):**
  1. **Mode Simulasi Dewan Juri *(Disarankan)*:** Gunakan tautan web ber-parameter `?jury_token=...` pada **portal pengumpulan Techcomfest 2027** (atau tautan/QR di akhir video demo). Mode ini mengaktifkan **Panel Simulasi Juri** (terisolasi 100% pada `isDemoData: true`) lengkap dengan pergantian 12 peran (`Warga` & `8 Dinas`), *Simulasi Jepret Kamera*, dan *time-shift* SLA sehingga juri di luar wilayah Surabaya–Sidoarjo tetap bisa menguji seluruh alur dari laptop. *(Token asli tidak dicantumkan di repositori publik untuk menjaga keamanan dan integritas data demo.)*
  2. **Akses Pengguna Reguler (`/login`):** Pengunjung umum dapat mendaftar/masuk sebagai **Warga** (Email atau Google OAuth) maupun menjelajah halaman publik (`/peta`, `/tiket/:id`, `/catatan`). *Catatan:* Tanpa token juri, aksi pelaporan (`/lapor`), validasi, dan penyelesaian dinas menerapkan validasi penuh **GPS di dalam poligon Surabaya–Sidoarjo (`<= 50 m`)** serta **kamera WebRTC langsung** sesuai desain keamanan aplikasi.

---

## Latar Belakang & Solusi

Pelaporan fasilitas umum sering berhenti secara sepihak: laporan ditandai selesai tanpa verifikasi warga, rentan foto lama/manipulasi AI, rawan suara *buzzer*, dan minim transparansi tenggat waktu pengerjaan dinas.

**LaporPAK!** menghadirkan mekanisme **pelaporan dan audit publik dua arah berbasis peta** yang memaksa akuntabilitas di kedua sisi:
- Warga melapor langsung dari lokasi menggunakan **kamera WebRTC + verifikasi GPS** (tanpa unggah galeri).
- Dinas terkait menangani antrean tiket dengan **tenggat SLA otomatis** yang tidak dapat diubah secara manual.
- Penyelesaian dari dinas wajib melewati **uji publik warga di sekitar lokasi** sebelum tiket benar-benar ditutup, dengan setiap perubahan status terkunci dalam **rantai audit SHA-256**.

---

## Fitur Utama

1. **Kamera Live Anti-Galeri & Geofencing GPS (`/lapor`)**  
   Pengambilan bukti foto wajib melalui kamera langsung (WebRTC) dalam radius lokasi (`<= 50 m`) di poligon wilayah Surabaya–Sidoarjo, dilengkapi penyaringan konten NSFW di sisi klien (`nsfwjs` / TensorFlow.js).
2. **Privasi Pelapor & Pengaburan Koordinat Publik**  
   Identitas pelapor selalu disamarkan menjadi alias (`Warga-<Kata>-<Angka>`), sedangkan koordinat publik dibulatkan ke 4 desimal (`±11 m`) untuk melindungi privasi pelapor.
3. **Meja Kerja 8 Dinas Daerah (`/dinas`)**  
   Mendukung 8 dinas aktif (4 Kota Surabaya + 4 Kab. Sidoarjo: `DISHUB`, `DPU`, `DLH`, `SATPOLPP`) dengan alur lengkap: proses tiket, rujukan lintas instansi, penolakan spam, kirim bukti selesai ber-GPS (`<= 75 m`), hingga penyelesaian eskalasi dengan Berita Acara PDF.
4. **Uji Publik Dua Arah & Perlindungan Anti-Buzzer (`/tiket/:id`)**  
   Warga validator di sekitar lokasi (`<= 100 m`) dapat mengonfirmasi (*Sudah Beres*) atau menyanggah (*Klaim Palsu*) dengan perlindungan *Cooling Period 6 jam*, *Kuorum 3.0*, *Anti-Subnet Buzzer*, dan deteksi *Fast-Resolve Anomaly*.
5. **Rantai Audit Kriptografi SHA-256**  
   Setiap transisi status tiket direkam ke dalam rantai hash SHA-256 yang dapat diverifikasi langsung oleh publik pada halaman detail tiket.
6. **Catatan Kinerja Dinas & Peta Rawan (`/catatan`, `/peta`)**  
   Menampilkan skor integritas masing-masing dinas secara transparan, peta klaster kerusakan infrastruktur Surabaya–Sidoarjo, serta rating bintang kepuasan warga.

---

## Panduan Demo Dewan Juri (< 3 Menit)

1. **Buka Tautan Simulasi Juri (`?jury_token=...`)**  
   Panel Simulasi Juri melayang otomatis aktif di pojok layar dan terisolasi penuh pada data demo (`isDemoData: true`).
2. **Buat Laporan Warga (`/lapor`)**  
   Pilih kategori darurat/reguler -> tekan **Ambil Foto Langsung** -> klik **Simulasi Jepret Kamera** di Panel Juri -> kirim laporan (timer SLA otomatis berjalan).
3. **Tangani di Meja Kerja Dinas (`/dinas`)**  
   Ganti peran ke **Petugas Dinas** melalui Panel Juri -> klik **Proses Sekarang** -> klik **Kirim Bukti Selesai** + **Simulasi Jepret Kamera** (status berpindah ke `PENDING_VALIDATION`).
4. **Uji Publik, Anti-Buzzer & Verifikasi Audit (`/tiket/:id`)**  
   Ganti peran ke **Warga Validator** -> uji **Klaim Palsu** atau **Konfirmasi Selesai** -> tekan **Verifikasi Rantai Audit SHA-256** untuk memeriksa integritas log.
5. **Cek Catatan Kinerja Dinas (`/catatan`)**  
   Lihat peringkat integritas dinas, peta klaster rawan, dan ulasan warga. Gunakan tombol **Reset Data Simulasi** di Panel Juri kapan saja untuk mengembalikan kondisi awal.

---

## Arsitektur & Teknologi (Monorepo)

| Lapisan | Teknologi |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router, Leaflet, TensorFlow.js (`nsfwjs`), PWA |
| **Backend API** | Express.js (Node.js >= 20), Prisma ORM, Zod, Helmet, Vercel Serverless (`api/index.js`) |
| **Database & Auth** | Supabase (PostgreSQL, Auth, Public/Private Storage) |
| **Cache & Rate Limit** | Upstash Redis |

```text
laporpak-techcomfest2027/
├── api/          # Entrypoint Vercel Serverless Function
├── backend/      # Express routes, controllers, services, middlewares, tests
├── frontend/     # React + TypeScript + Vite SPA
├── prisma/       # Schema PostgreSQL, migrations, dan seeder demo
├── public/       # Aset maskot, GeoJSON Surabaya-Sidoarjo, sampel Berita Acara PDF
├── scripts/      # Self-check E2E backend, privasi, dan keamanan
└── docs/         # PRD, diagram alur sistem, kontrak API, dan panduan desain
```

---

## Menjalankan di Lokal (Node >= 20)

1. Salin `.env.example` menjadi `.env` di **root folder repositori** dan isi variabel lingkungan yang diperlukan.
2. Instal dependensi root dan frontend:
   ```bash
   npm install
   npm --prefix frontend install --include=dev
   ```
3. Jalankan backend dan frontend di dua terminal terpisah dari root repositori:
   ```bash
   # Terminal 1 — Backend API (:5050)
   npm run dev

   # Terminal 2 — Frontend Vite (:5173)
   npm --prefix frontend run dev
   ```
4. Buka `http://localhost:5173` (Vite otomatis mem-proxy `/api`, `/samples`, dan `/geo` ke `:5050`).

### Verifikasi & Pengujian

```bash
npm run check                                           # Suite E2E backend, privasi & keamanan
npm --prefix frontend run typecheck && npm --prefix frontend run build
```

---

## Tim Pengembang

**SMK Telkom Sidoarjo**

- **Arya Chaka Braja Wisesa** — Backend, Database, Keamanan & Integrasi (`prisma/`, `backend/src/`, `api/`)
- **Fatih Abrisam** — Frontend UI/UX, Peta Interaktif & Maskot (`frontend/src/pages/`, `frontend/src/components/`, `public/mascots/`)
- **Reza Putra Irawan** — Fullstack, Infrastruktur, Kamera WebRTC & Panel Juri (`backend/src/middlewares/`, `frontend/src/components/camera/`, `frontend/src/components/jury/`)

Dokumentasi lengkap tersedia di folder [`docs/`](docs/) ([PRD](docs/PRD.md), [Alur Sistem](docs/flow.md), [Kontrak API](docs/api-contract.md), [Desain UI](docs/design.md)).

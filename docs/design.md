# LaporPAK! Design System

Panduan visual dan komponen dasar LaporPAK! berbasis Tailwind CSS.

## 1. Tema Tampilan

Aplikasi memakai satu set token semantik. Nilainya berubah otomatis lewat atribut `data-theme` pada `<body>` atau kontainer halaman tanpa tombol ganti tema.

| Halaman | `data-theme` | Suasana | Fokus Layar |
| --- | --- | --- | --- |
| `/` Beranda & Peta | `warm` | Terang hangat | HP dulu |
| `/lapor` | `warm` | Terang hangat | HP dulu |
| `/tiket/:id` | `warm` | Terang hangat | HP dulu |
| `/dinas` | `warm` | Terang hangat | Desktop dulu |
| `/catatan`, `/rapor`, panel segel | `slate` | Gelap tegas | Desktop dulu |

```css
:root,
[data-theme="warm"] {
  --bg: #FFFBF5;
  --surface: #FFFFFF;
  --surface-2: #FEF3E2;
  --line: #E7DFD3;
  --fg: #1C1917;
  --fg-muted: #57534E;
  --brand: #0F766E;
  --brand-fg: #FFFFFF;
  --brand-soft: #CCFBF1;
}

[data-theme="blueprint"] {
  --bg: #EFF6FF;
  --surface: #FFFFFF;
  --surface-2: #DBEAFE;
  --line: #BFDBFE;
  --fg: #0F172A;
  --fg-muted: #475569;
  --brand: #0F766E;
  --brand-fg: #FFFFFF;
  --brand-soft: #CCFBF1;
}

[data-theme="slate"] {
  --bg: #0F172A;
  --surface: #1E293B;
  --surface-2: #273449;
  --line: #334155;
  --fg: #F1F5F9;
  --fg-muted: #94A3B8;
  --brand: #2DD4BF;
  --brand-fg: #042F2E;
  --brand-soft: #134E4A;
}
```

```js
// tailwind.config.js -> theme.extend.colors
bg: "var(--bg)",
surface: { DEFAULT: "var(--surface)", 2: "var(--surface-2)" },
line: "var(--line)",
fg: { DEFAULT: "var(--fg)", muted: "var(--fg-muted)" },
brand: { DEFAULT: "var(--brand)", fg: "var(--brand-fg)", soft: "var(--brand-soft)" }
```

Komponen UI memakai token semantik (`bg-surface`, `text-fg`, `border-line`, `bg-brand`), bukan kode hex langsung.

## 2. Warna Brand, Netral, dan Umpan Balik

| Peran | Hex | Class Tailwind | Pemakaian |
| --- | --- | --- | --- |
| Brand utama (terang) | `#0F766E` | `bg-brand` | Tombol utama, tautan, ring fokus |
| Brand utama (`slate`) | `#2DD4BF` | `bg-brand` | Tombol utama di tema gelap (teks `#042F2E`) |
| Brand lembut | `#CCFBF1` / `#134E4A` | `bg-brand-soft` | Chip ringan, latar hover |
| Teks utama | `#1C1917` / `#0F172A` / `#F1F5F9` | `text-fg` | Judul dan isi |
| Teks sekunder | `#57534E` / `#475569` / `#94A3B8` | `text-fg-muted` | Label kecil, catatan |

Warna umpan balik memakai pasangan latar lembut dan teks kontras:
- **Sukses:** `bg-green-50 text-green-700`
- **Peringatan:** `bg-amber-50 text-amber-800`
- **Error:** `bg-red-50 text-red-700`
- **Info:** `bg-sky-50 text-sky-800`

## 3. Warna 10 Status Laporan

Pin peta, badge, dan lini masa memakai warna serta ikon yang sama. Badge selalu menampilkan ikon dan label teks agar pembaca tidak bergantung pada warna saja.

| Status | Label | Hex Pin | Badge (Terang) | Ikon Lucide |
| --- | --- | --- | --- | --- |
| `OPEN` | Laporan Masuk | `#2563EB` | `bg-blue-100 text-blue-800` | `circle-dot` |
| `OUT_OF_SCOPE` | Kewenangan Instansi Lain | `#9CA3AF` | `bg-gray-200 text-gray-700` | `ban` |
| `REJECTED_SPAM` | Ditolak (Spam) | `#4B5563` | `bg-gray-700 text-gray-100` | `shield-x` |
| `IN_PROGRESS` | Sedang Ditangani | `#EAB308` | `bg-yellow-100 text-yellow-900` | `wrench` |
| `OVERDUE` | Melewati Tenggat | `#DC2626` | `bg-red-100 text-red-800` | `alarm-clock` |
| `PENDING_VALIDATION` | Menunggu Cek Warga | `#F97316` | `bg-orange-100 text-orange-900` | `scale` |
| `DISPUTED` | Dibantah Warga | `#9333EA` | `bg-purple-100 text-purple-800` | `message-square-warning` |
| `ESCALATED` | Eskalasi Pengawasan | `#7F1D1D` | `bg-red-900 text-red-50` | `siren` |
| `CLOSED` | Tuntas Terverifikasi | `#16A34A` | `bg-green-100 text-green-800` | `check-circle-2` |
| `AUTO_CLOSED` | Ditutup Otomatis (72 Jam) | `#86EFAC` | `bg-green-50 text-green-800 ring-1 ring-green-300` | `clock` |

Di tema `slate`, badge memakai pola `bg-{warna}-500/15 text-{warna}-300`.

## 4. Tipografi

- **Heading & UI:** `Lexend` (500, 600, 700) lewat `font-head`
- **Isi & Form:** `Source Sans 3` (400, 600) lewat `font-sans`
- **Angka, Timer, Koordinat, Hash:** `JetBrains Mono` (500) lewat `font-mono tabular-nums`

| Peran | HP | Desktop | Class |
| --- | --- | --- | --- |
| Display | `32px` | `48px` | `font-head font-bold text-[32px] md:text-5xl` |
| H1 | `24px` | `30px` | `font-head font-bold text-2xl md:text-3xl` |
| H2 | `20px` | `24px` | `font-head font-semibold text-xl md:text-2xl` |
| H3 | `18px` | `18px` | `font-head font-semibold text-lg` |
| Body warga | `16px` | `16px` | `text-base` |
| Body padat (`/dinas`, `/catatan`) | `14px` | `14px` | `text-sm` |
| Label | `14px` | `14px` | `text-sm font-medium` |
| Caption | `12px` | `12px` | `text-xs text-fg-muted` |
| Data & timer | `14px` | `14px` | `font-mono text-sm tabular-nums` |

Input warga memakai minimal `16px` (`text-base`) supaya browser HP tidak melakukan zoom otomatis saat diketik.

## 5. Spasi, Radius, Elevasi, dan Gerak

- **Kontainer:** `max-w-7xl mx-auto px-4 md:px-6 lg:px-8`
- **Padding kartu:** `p-4 md:p-6` untuk warga, `p-3` untuk tampilan padat dinas
- **Target sentuh:** minimal `48px` (`min-h-12`) untuk warga, minimal `36px` (`md:min-h-9`) di meja dinas pada layar `md+`
- **Radius:** tombol dan input `rounded-xl` (12px), kartu `rounded-2xl` (16px), badge `rounded-full`, bottom sheet HP `rounded-t-3xl` (24px)
- **Elevasi:** kartu `shadow-sm border border-line`, popover `shadow-md`, modal `shadow-xl`. Tema `slate` hanya memakai garis tepi `border-line` tanpa bayangan
- **Transisi:** `150ms` untuk hover dan `200ms` untuk modal dengan `ease-out`. Animasikan `opacity` dan `transform` saja, serta sertakan `motion-reduce:transition-none`
- **Fokus:** `focus-visible:ring-2 ring-brand ring-offset-2 ring-offset-bg`
- **Ikon:** Lucide ukuran `20px` di tombol/teks dan `24px` di tombol ikon. Tombol ikon saja wajib punya `aria-label`. Hindari emoji sebagai ikon

## 6. Komponen Dasar UI

### Tombol (`Button`)
- **Primary:** `bg-brand text-brand-fg hover:brightness-110 rounded-xl min-h-12 px-5 font-semibold`
- **Secondary:** `bg-surface border border-line text-fg hover:bg-surface-2`
- **Danger:** `bg-red-600 text-white hover:bg-red-700`
- **Ghost:** `text-brand hover:bg-brand-soft`
- **Loading & Nonaktif:** Tampilkan spinner dan matikan klik saat proses berjalan. Jika tombol nonaktif punya syarat (misalnya jarak atau skor), tampilkan teks alasannya langsung di bawah tombol

### Input & Textarea
- Label tetap terlihat di atas kolom (`text-sm font-medium mb-1`), bukan digantikan placeholder
- Gaya dasar: `min-h-12 rounded-xl border border-line bg-surface px-4 text-base focus-visible:ring-2 ring-brand` (versi padat `min-h-10 text-sm`)
- Pesan error di bawah kolom memakai `text-sm text-red-700` dengan `role="alert"`

### Kartu (`Card`)
- Wadah `bg-surface border border-line rounded-2xl`
- Varian interaktif menambah border sorot `hover:border-brand/60` dan ring fokus keyboard

### Badge Status & Timer SLA (`Badge`, `SlaTimer`)
- `Badge` status selalu memadukan ikon Lucide dan teks bahasa Indonesia
- `SlaTimer` memakai `font-mono tabular-nums`: format `X hari Y jam` jika sisa di atas 24 jam, `HH:MM:SS` jika di bawah 24 jam, `SLA dijeda` saat validasi, dan `Terlambat +HH:MM` tebal merah saat lewat tenggat

### Modal & Bottom Sheet (`Modal`)
- Overlay `bg-black/50`, panel `bg-surface border border-line max-w-md p-6`
- Muncul sebagai bottom sheet (`rounded-t-3xl`) di HP dan dialog tengah (`rounded-2xl`) di desktop
- Fokus terkunci di dalam dialog dan tombol `Esc` menutup modal (kecuali modal pemblokiran)

### Toast & Skeleton
- **Toast:** posisi kanan atas di desktop, atas tengah di HP, hilang otomatis dalam 5 detik. Pesan error memakai bahasa sehari-hari tanpa kode HTTP mentah
- **Skeleton:** blok `bg-surface-2 animate-pulse rounded-xl` dengan `motion-reduce:animate-none` dan rasio tetap (`aspect-video` untuk foto)

## 7. Aksesibilitas

- Kontras teks terhadap latar minimal `4.5:1` pada tema terang maupun gelap
- Seluruh elemen interaktif dapat dijangkau dan dioperasikan lewat keyboard
- Foto memakai atribut `alt` dan rasio tetap agar tata letak tidak bergeser saat dimuat

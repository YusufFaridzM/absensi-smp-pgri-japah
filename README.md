# Absensi SMP PGRI Japah (Next.js + TypeScript + PWA)

Aplikasi Web & Progressive Web App (PWA) Sistem Informasi Absensi Siswa SMP PGRI Japah berbasis QR Code.

Aplikasi ini dapat di-export/download dan dijalankan secara mandiri pada environment Node.js standar, **Antigravity**, **VS Code**, **Cursor**, maupun server VPS/Cloud tanpa ketergantungan pada Android Studio, Gradle, atau Kotlin runtime.

---

## 1. Stack Teknologi
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript & React 19
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **PWA**: Web App Manifest (`manifest.webmanifest`), Service Worker (`service-worker.js`), Maskable Icons
- **QR Engine**: `html5-qrcode` (Pemindai Kamera Browser) & `qrcode.react` (Generator QR SVG)
- **Typography**: Google Font Urbanist

---

## 2. Struktur Direktori Proyek

```text
absensi-smp-pgri-japah-web/
├── app/
│   ├── cetak-qr/           # Halaman layout cetak kartu A4
│   ├── dashboard/          # Dashboard utama (Monitoring & Shortcut Presensi)
│   ├── login/              # Halaman login guru & kepala sekolah
│   ├── profile/            # Profil pengguna & logout
│   ├── register/           # Pendaftaran akun guru / wali kelas
│   ├── rekap/              # Rekapitulasi & riwayat presensi (Filter & Ekspor CSV)
│   ├── scan/               # Live QR Barcode Camera Scanner
│   ├── siswa/              # Manajemen data siswa (CRUD & Preview QR)
│   ├── favicon.ico
│   ├── globals.css         # Styling global, Tailwind directive, print styles
│   ├── layout.tsx          # Root layout, PWA viewport & safe-area insets
│   └── page.tsx            # Entry point & auth redirection
├── components/
│   ├── attendance/         # Komponen tabel presensi & badge status
│   ├── layout/             # Header, BottomNav, PwaPrompt banner
│   ├── qr/                 # QrScannerModal & CardPrintA4
│   ├── siswa/              # SiswaTable & SiswaModal (Tambah/Edit)
│   └── ui/                 # Toast & Dialog konfirmasi
├── lib/
│   ├── auth/               # Session helper (Client & Server authentication)
│   ├── database/           # Abstraction layer & seed data 30 siswa
│   └── utils/              # Helper tanggal Indonesia, format waktu, cn helper
├── public/
│   ├── icons/              # Ikon PWA 192x192 & 512x512
│   ├── manifest.webmanifest# Web App Manifest
│   └── service-worker.js   # Service worker untuk offline app shell
├── types/
│   └── index.ts            # Definisi tipe TypeScript
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

---

## 3. Cara Menjalankan Proyek Secara Lokal

### A. Instalasi Dependencies
Buka terminal pada direktori `absensi-smp-pgri-japah-web/`:
```bash
npm install
```

### B. Menyiapkan Environment File
Salin file `.env.example` menjadi `.env.local`:
```bash
cp .env.example .env.local
```

### C. Menjalankan Server Development
```bash
npm run dev
```
Buka browser pada alamat: **`http://localhost:3000`**

### D. Production Build & Start
```bash
# Build untuk optimasi production
npm run build

# Menjalankan server production
npm start
```

---

## 4. Akun Pengujian & Role

| Role | Username / NIP | Password | Akses Fitur |
| :--- | :--- | :--- | :--- |
| **Kepala Sekolah** | `197501012000121001` | `admin123` | Dashboard, Monitoring Semua Kelas, Rekap, Profil |
| **Wali Kelas 7** | `198205152008011005` | `guru123` | Dashboard, Scan QR, Data Murid, Cetak QR, Rekap |
| **Wali Kelas 8** | `198503202010012008` | `guru123` | Dashboard, Scan QR, Data Murid, Cetak QR, Rekap |
| **Wali Kelas 9** | `198811122014021003` | `guru123` | Dashboard, Scan QR, Data Murid, Cetak QR, Rekap |
| **Developer Testing** | `developer` | `Dev@12345` | Akses penuh seluruh modul tanpa batasan |

*Catatan: Akun `developer` tidak muncul pada form registrasi dan hanya digunakan untuk testing internal.*

---

## 5. Fitur Utama

1. **Progressive Web App (PWA)**:
   - Dilengkapi `manifest.webmanifest` & `service-worker.js`.
   - Banner instalasi otomatis muncul pada browser Android & Desktop.
   - Dapat diinstal langsung ke layar utama Android dan berjalan dalam mode *standalone* tanpa address bar.
2. **Pemindai Barcode / QR Code (Camera Scanner)**:
   - Terintegrasi dengan kamera browser via `html5-qrcode`.
   - Otomatis mencocokkan kode QR dengan data siswa, menampilkan identitas nama, dan memilih status kehadiran (*Hadir, Izin, Sakit, Alpa*).
3. **Pencetakan Kartu QR Siswa (Format A4)**:
   - Layout grid kartu pelajar standar A4 siap dicetak langsung (`Ctrl + P` / `Cmd + P`).
4. **Rekapitulasi & Ekspor Data**:
   - Filter berdasarkan tanggal, kelas (7, 8, 9), status kehadiran, dan pencarian nama.
   - Ekspor data hasil presensi ke format `.CSV`.
5. **Manajemen Siswa (CRUD)**:
   - Tambah, edit, dan hapus siswa dengan dialog konfirmasi aman.
   - Dilengkapi seed 30 data awal siswa SMP PGRI Japah.

---

## 6. Deployment ke Server HTTPS (Production)

PWA dan fitur kamera scanner mewajibkan koneksi **HTTPS**:
- **Vercel (Disarankan)**:
  1. Hubungkan repository ke [Vercel](https://vercel.com).
  2. Tekan **Deploy** (HTTPS & CDN aktif otomatis).
- **VPS / Cloud Server**:
  Jalankan `npm run build && npm start` di balik Nginx Reverse Proxy dengan SSL Let's Encrypt.

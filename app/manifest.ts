import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Presensi SMP PGRI 1 Japah',
    short_name: 'Presensi PGRI',
    description: 'Sistem Informasi Presensi Digital Siswa & Guru SMP PGRI 1 Japah Kabupaten Blora',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    id: '/',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
    shortcuts: [
      {
        name: 'Scan Presensi Siswa',
        short_name: 'Scan Siswa',
        description: 'Buka kamera untuk scan QR siswa',
        url: '/scan',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }],
      },
      {
        name: 'Presensi Mandiri Guru',
        short_name: 'Absen Guru',
        description: 'Scan QR Kepala Sekolah untuk presensi guru',
        url: '/scan-guru',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }],
      },
      {
        name: 'Dashboard Utama',
        short_name: 'Dashboard',
        description: 'Buka ringkasan presensi sekolah',
        url: '/dashboard',
        icons: [{ src: '/icons/icon-192x192.png', sizes: '192x192' }],
      },
    ],
  };
}

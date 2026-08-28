import type { Metadata, Viewport } from 'next';
import { Urbanist } from 'next/font/google';
import './globals.css';
import BottomNav from '@/components/layout/BottomNav';
import PwaPrompt from '@/components/layout/PwaPrompt';

const urbanist = Urbanist({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-urbanist',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

export const metadata: Metadata = {
  title: 'Presensi SMP PGRI 1 Japah',
  description: 'Sistem Informasi Presensi Digital Siswa & Guru SMP PGRI 1 Japah Kabupaten Blora',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Presensi PGRI',
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
};

export const viewport: Viewport = {
  themeColor: '#0f172a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={urbanist.variable}>
      <body className="font-sans antialiased bg-[#f8fafc] text-slate-900 min-h-screen">
        <PwaPrompt />
        <div className="min-h-screen pb-[calc(env(safe-area-inset-bottom)+76px)] pt-[env(safe-area-inset-top)]">
          {children}
        </div>
        <BottomNav />
      </body>
    </html>
  );
}

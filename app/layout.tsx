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
});

export const metadata: Metadata = {
  title: 'Absensi SMP PGRI Japah',
  description: 'Sistem Informasi Absensi Siswa SMP PGRI Japah',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Absensi PGRI Japah',
  },
};

export const viewport: Viewport = {
  themeColor: '#2563EB',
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
      <body className="font-sans antialiased bg-slate-50 text-slate-900 min-h-screen">
        <PwaPrompt />
        <div className="min-h-screen pb-[calc(env(safe-area-inset-bottom)+76px)] pt-[env(safe-area-inset-top)]">
          {children}
        </div>
        <BottomNav />
      </body>
    </html>
  );
}

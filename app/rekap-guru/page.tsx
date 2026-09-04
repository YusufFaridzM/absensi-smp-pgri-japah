'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RekapGuruRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/rekap?tab=guru');
  }, [router]);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
      <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mb-3" />
      <p className="text-xs font-bold text-slate-600">Membuka Rekap Presensi Guru...</p>
    </div>
  );
}

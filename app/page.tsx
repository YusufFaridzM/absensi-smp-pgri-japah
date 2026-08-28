'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    async function checkSession() {
      const session = await getAuthSession();
      if (session) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
    checkSession();
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-16 h-16 rounded-3xl bg-blue-600 text-white font-black text-2xl flex items-center justify-center shadow-xl shadow-blue-500/20 animate-bounce">
        P
      </div>
      <h2 className="mt-4 font-extrabold text-base text-slate-800">
        Absensi SMP PGRI Japah
      </h2>
      <p className="text-xs text-slate-400 mt-1">Memuat sistem presensi...</p>
    </div>
  );
}

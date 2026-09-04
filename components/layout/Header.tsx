'use client';

import React from 'react';
import { LogOut, Award, ChevronRight } from 'lucide-react';
import { User } from '@/types';
import { clearClientSession } from '@/lib/auth/session';
import { useRouter } from 'next/navigation';

interface HeaderProps {
  user: User | null;
  title?: string;
  subtitle?: string;
}

export default function Header({ user, title, subtitle }: HeaderProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await clearClientSession();
    router.push('/login');
  };

  return (
    <header className="mb-4">
      <div className="bg-[#0f172a] text-white p-4 rounded-3xl border border-slate-800 shadow-xl shadow-slate-900/15 flex items-center justify-between relative overflow-hidden">
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/95 p-1 border border-amber-400/30 flex items-center justify-center shadow-md flex-shrink-0">
            <img
              src="/icons/logo.png"
              alt="Logo SMP PGRI 1 Japah"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-white leading-tight">
              {title || 'SMP PGRI 1 JAPAH'}
            </h1>
            <p className="text-xs text-slate-300 font-medium mt-0.5">
              {subtitle || (user ? `${user.nama}` : 'Sistem Presensi Digital')}
            </p>
          </div>
        </div>

        {user && (
          <div className="relative z-10 flex items-center gap-2">
            <button
              onClick={() => router.push('/profile')}
              title="Lihat Profil"
              className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 overflow-hidden flex items-center justify-center transition cursor-pointer"
            >
              {user.fotoUrl ? (
                <img
                  src={user.fotoUrl}
                  alt={user.nama}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-black text-white">{user.nama.charAt(0)}</span>
              )}
            </button>

            <button
              onClick={handleLogout}
              title="Keluar Akun"
              className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-rose-500/20 text-slate-300 hover:text-rose-400 border border-white/10 hover:border-rose-500/30 flex items-center justify-center transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

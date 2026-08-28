'use client';

import React from 'react';
import { LogOut, ShieldAlert } from 'lucide-react';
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
    <header className="mb-6">

      <div className="flex items-center justify-between bg-white p-4 rounded-3xl border border-slate-200/80 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white font-extrabold text-xl shadow-md shadow-blue-500/20">
            P
          </div>
          <div>
            <h1 className="text-base font-extrabold text-slate-900 leading-tight">
              {title || 'SMP PGRI Japah'}
            </h1>
            <p className="text-xs font-medium text-slate-500">
              {subtitle || (user ? `${user.nama} (${user.role.split('_').join(' ').toUpperCase()})` : 'Sistem Presensi Siswa')}
            </p>
          </div>
        </div>

        {user && (
          <button
            onClick={handleLogout}
            title="Keluar Akun"
            className="w-10 h-10 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 flex items-center justify-center transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}

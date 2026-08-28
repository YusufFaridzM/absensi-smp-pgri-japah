'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession, clearClientSession } from '@/lib/auth/session';
import { User } from '@/types';
import Header from '@/components/layout/Header';
import { UserCircle, Shield, BookOpen, Phone, LogOut, School } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);
    }
    loadSession();
  }, [router]);

  const handleLogoutConfirm = async () => {
    await clearClientSession();
    router.replace('/login');
  };

  if (!user) return null;

  return (
    <div className="py-4 px-4 max-w-md mx-auto animate-fade-in">
      <Header
        user={user}
        title="Profil Pengguna"
        subtitle="Informasi Akun & Lembaga"
      />

      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm mb-5 text-center flex flex-col items-center">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center text-3xl font-black shadow-lg shadow-blue-500/20 mb-3">
          {user.nama.charAt(0)}
        </div>
        <h2 className="text-base font-extrabold text-slate-900">{user.nama}</h2>
        <span className="mt-1 text-xs font-black text-blue-700 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-wider">
          {user.role.split('_').join(' ')}
        </span>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm mb-5 space-y-4">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
          Detail Informasi Akun
        </h3>

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <UserCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">NIP / Username</span>
            <span className="text-xs font-bold text-slate-800">{user.username}</span>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">Tugas / Mata Pelajaran</span>
            <span className="text-xs font-bold text-slate-800">{user.mapel || '-'}</span>
          </div>
        </div>

        {user.kelasWali && (
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-semibold block">Wali Kelas</span>
              <span className="text-xs font-bold text-slate-800">Kelas {user.kelasWali}</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">No. Handphone</span>
            <span className="text-xs font-bold text-slate-800">{user.noHp || '-'}</span>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <School className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">Sekolah</span>
            <span className="text-xs font-bold text-slate-800">SMP PGRI Japah, Blora</span>
          </div>
        </div>
      </div>

      <button
        onClick={() => setIsLogoutDialogOpen(true)}
        className="w-full min-h-[48px] bg-rose-50 hover:bg-rose-100 text-rose-600 font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2 border border-rose-200 transition cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        Keluar dari Aplikasi
      </button>

      <Dialog
        isOpen={isLogoutDialogOpen}
        title="Konfirmasi Keluar"
        description="Apakah Anda yakin ingin keluar dari sistem presensi SMP PGRI Japah?"
        confirmLabel="Keluar"
        cancelLabel="Batal"
        isDestructive={true}
        onConfirm={handleLogoutConfirm}
        onCancel={() => setIsLogoutDialogOpen(false)}
      />
    </div>
  );
}

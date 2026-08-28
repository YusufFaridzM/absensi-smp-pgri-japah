'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { LogIn, Lock, User as UserIcon, AlertCircle } from 'lucide-react';
import Toast from '@/components/ui/Toast';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      
      // Jika user memasukkan NIP tanpa domain, tambahkan domain default
      let email = username.trim();
      if (!email.includes('@')) {
        email = `${email}@gmail.com`;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        throw new Error(error.message);
      }

      setToastMsg(`Login berhasil. Memuat dashboard...`);

      // Refresh halaman agar middleware mendapatkan session terbaru
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 600);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal masuk sistem. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center px-4 max-w-sm mx-auto animate-fade-in">
      <Toast
        show={!!toastMsg}
        type="success"
        message={toastMsg || ''}
        onClose={() => setToastMsg(null)}
      />

      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-blue-600 text-white rounded-3xl mx-auto flex items-center justify-center font-black text-2xl shadow-xl shadow-blue-500/25 mb-4">
          P
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          SMP PGRI JAPAH
        </h1>
        <p className="text-xs font-semibold text-slate-500 mt-1">
          Sistem Presensi Siswa Digital
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl shadow-slate-200/50">
        <h2 className="text-base font-extrabold text-slate-900 mb-1">Masuk Akun</h2>
        <p className="text-xs text-slate-500 mb-5">
          Gunakan NIP / Username & Password terdaftar
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              NIP / Username
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan NIP atau username"
                className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition mt-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {isLoading ? 'Memproses...' : 'Masuk Sekarang'}
          </button>
        </form>

        <div className="mt-6 text-center pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500 font-medium">
            Belum memiliki akun guru?{' '}
            <Link
              href="/register"
              className="text-blue-600 font-bold hover:underline"
            >
              Daftar Sekarang
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

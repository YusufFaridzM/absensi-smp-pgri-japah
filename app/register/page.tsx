'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { UserRole } from '@/types';
import { UserPlus, Lock, User as UserIcon, BookOpen, AlertCircle, ArrowLeft } from 'lucide-react';
import Toast from '@/components/ui/Toast';

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [nama, setNama] = useState('');
  const [mapel, setMapel] = useState('');
  const [noHp, setNoHp] = useState('');
  const [role, setRole] = useState<'admin' | 'kepala_sekolah' | 'guru' | 'wali_kelas'>('guru');
  const [kelasWali, setKelasWali] = useState('7');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();
      
      let email = username.trim();
      if (!email.includes('@')) {
        email = `${email}@gmail.com`;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: username.trim(),
            full_name: nama.trim(),
            role: role as UserRole,
          }
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data.user) {
        // Update tambahan profile (seperti kelasWali)
        if (role === 'wali_kelas') {
          await supabase.from('profiles').update({
            homeroom_class: kelasWali
          }).eq('id', data.user.id);
        }
      }

      setToastMsg('Registrasi akun berhasil! Silakan masuk.');
      setTimeout(() => {
        router.push('/login');
      }, 1000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal mendaftar. Silakan periksa kembali data Anda.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="py-6 px-4 max-w-md mx-auto animate-fade-in">
      <Toast
        show={!!toastMsg}
        type="success"
        message={toastMsg || ''}
        onClose={() => setToastMsg(null)}
      />

      <div className="flex items-center gap-3 mb-6">
        <Link
          href="/login"
          className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-50 transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 leading-tight">
            Pendaftaran Guru
          </h1>
          <p className="text-xs text-slate-500">Buat akun presensi SMP PGRI Japah</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl shadow-slate-200/50">
        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              NIP / Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: 19820515..."
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nama Lengkap & Gelar
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Budi Santoso, S.Pd."
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Peran / Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none bg-white transition"
              >
                <option value="guru">Guru Biasa</option>
                <option value="wali_kelas">Wali Kelas</option>
                <option value="kepala_sekolah">Kepala Sekolah</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {role === 'wali_kelas' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Wali Kelas
                </label>
                <select
                  value={kelasWali}
                  onChange={(e) => setKelasWali(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none bg-white transition"
                >
                  <option value="7">Kelas 7</option>
                  <option value="8">Kelas 8</option>
                  <option value="9">Kelas 9</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  disabled
                  value={
                    role === 'admin'
                      ? 'Administrator'
                      : role === 'kepala_sekolah'
                      ? 'Kepala Sekolah'
                      : 'Bukan Wali Kelas'
                  }
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm font-semibold"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mata Pelajaran yang Diampu (Opsional)
            </label>
            <input
              type="text"
              value={mapel}
              onChange={(e) => setMapel(e.target.value)}
              placeholder="Contoh: Matematika"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Ulangi Sandi
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition mt-4 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {isLoading ? 'Mendaftarkan...' : 'Daftar Sekarang'}
          </button>
        </form>
      </div>
    </div>
  );
}

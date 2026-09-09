'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  UserPlus,
  Lock,
  User as UserIcon,
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Phone,
  Mail,
  CheckCircle2,
} from 'lucide-react';
import Toast from '@/components/ui/Toast';

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [nama, setNama] = useState('');
  const [mapel, setMapel] = useState('');
  const [noHp, setNoHp] = useState('');
  const [role, setRole] = useState<'admin' | 'kepala_sekolah' | 'guru' | 'wali_kelas'>('guru');
  const [kelasWali, setKelasWali] = useState('7');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Registrasi Akun Langsung (Tanpa Hambatan OTP Email)
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Alamat email wajib diisi dengan format valid.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/complete-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          username: username.trim(),
          nama: nama.trim(),
          role,
          mapel: mapel.trim() || undefined,
          noHp: noHp.trim() || undefined,
          kelasWali,
        }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal menyelesaikan pendaftaran akun.');
      }

      // Kirim Email Sambutan jika ada provider aktif (opsional di background)
      fetch('/api/auth/send-welcome-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          nama: nama.trim(),
          role,
          username: username.trim(),
        }),
      }).catch(() => {});

      setToastMsg('Pendaftaran akun berhasil! Mengalihkan ke halaman login...');
      setTimeout(() => {
        router.push('/login');
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyelesaikan pendaftaran akun.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="py-6 px-4 max-w-md mx-auto animate-fade-in pb-16">
      {toastMsg && (
        <Toast
          show={true}
          type="success"
          message={toastMsg}
          onClose={() => setToastMsg(null)}
        />
      )}

      {/* Header Banner */}
      <div className="bg-[#0f172a] rounded-3xl p-5 text-white shadow-xl shadow-slate-900/20 mb-4 border border-slate-800 relative overflow-hidden flex items-center gap-3.5">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/15 rounded-full blur-2xl pointer-events-none" />
        
        <Link
          href="/login"
          className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center transition shadow-sm flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-base font-extrabold text-white leading-tight">
            Pendaftaran Guru & Staf
          </h1>
          <p className="text-xs text-blue-200/80 mt-0.5">Sistem Presensi SMP PGRI Japah</p>
        </div>
      </div>

      {/* Form Pendaftaran */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xl shadow-slate-900/5">
        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label
              htmlFor="reg-username"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              NIP / Username <span className="text-rose-500">*</span>
            </label>
            <input
              id="reg-username"
              name="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: 19820515... atau nama_guru"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Alamat Email <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                id="reg-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama.guru@gmail.com"
                className="w-full h-11 pl-9 pr-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-fullname"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Nama Lengkap & Gelar <span className="text-rose-500">*</span>
            </label>
            <input
              id="reg-fullname"
              name="name"
              type="text"
              autoComplete="name"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mata Pelajaran (Opsional)
              </label>
              <input
                type="text"
                value={mapel}
                onChange={(e) => setMapel(e.target.value)}
                placeholder="Contoh: Matematika"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                No. WhatsApp (Opsional)
              </label>
              <input
                type="tel"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value)}
                placeholder="Contoh: 08123456789"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
            </div>
          </div>

          {/* Kata Sandi dengan Eye Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="reg-password"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Kata Sandi <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-3 p-1 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 text-blue-600" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Ulangi Sandi <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2.5 top-3 p-1 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4 text-blue-600" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition mt-5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {isLoading ? 'Mendaftarkan Akun...' : 'Daftar Sekarang'}
          </button>
        </form>

        <div className="mt-5 text-center pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Sudah memiliki akun?{' '}
            <Link href="/login" className="font-bold text-blue-600 hover:underline">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

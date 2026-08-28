'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  LogIn,
  Lock,
  User as UserIcon,
  AlertCircle,
  Eye,
  EyeOff,
  HelpCircle,
  CheckCircle2,
  Mail,
  Send,
  X,
} from 'lucide-react';
import Toast from '@/components/ui/Toast';

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // State Modal Lupa Kata Sandi
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmailOrNip, setForgotEmailOrNip] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);
  const [resetErrorMsg, setResetErrorMsg] = useState<string | null>(null);

  // Ambil username tersimpan jika "Ingat Saya" aktif sebelumnya
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('saved_login_username');
      if (savedUser) {
        setUsername(savedUser);
        setRememberMe(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const supabase = createClient();

      // Kelola preferensi "Ingat Saya"
      if (rememberMe) {
        localStorage.setItem('saved_login_username', username.trim());
      } else {
        localStorage.removeItem('saved_login_username');
      }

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
        throw new Error(
          error.message === 'Invalid login credentials'
            ? 'NIP / Username atau kata sandi salah. Silakan periksa kembali.'
            : error.message
        );
      }

      setToastMsg(`Login berhasil. Memuat dashboard...`);

      // Refresh halaman agar middleware mendapatkan session terbaru
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal masuk sistem. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handler Kirim Link Reset Sandi
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetErrorMsg(null);
    setResetSuccessMsg(null);
    setIsResetting(true);

    try {
      const supabase = createClient();
      let targetEmail = forgotEmailOrNip.trim();

      if (!targetEmail.includes('@')) {
        targetEmail = `${targetEmail}@gmail.com`;
      }

      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: `${window.location.origin}/profile`,
      });

      if (error) {
        throw new Error(error.message);
      }

      setResetSuccessMsg(
        `Tautan reset kata sandi telah dikirim ke ${targetEmail}. Silakan periksa email Anda atau hubungi Admin jika butuh bantuan.`
      );
    } catch (err: any) {
      setResetErrorMsg(
        err.message || 'Gagal mengirim instruksi reset kata sandi. Pastikan NIP/Email terdaftar.'
      );
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center px-4 max-w-sm mx-auto animate-fade-in py-8">
      <Toast
        show={!!toastMsg}
        type="success"
        message={toastMsg || ''}
        onClose={() => setToastMsg(null)}
      />

      <div className="text-center mb-6">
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
          {/* Input Username */}
          <div>
            <label
              htmlFor="login-username"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              NIP / Username
            </label>
            <div className="relative">
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan NIP atau username"
                className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
              <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />
            </div>
          </div>

          {/* Input Password dengan Toggle Lihat Sandi */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="login-password"
                className="block text-xs font-bold text-slate-700"
              >
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={() => {
                  setForgotEmailOrNip(username);
                  setResetSuccessMsg(null);
                  setResetErrorMsg(null);
                  setIsForgotModalOpen(true);
                }}
                className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
              >
                Lupa Kata Sandi?
              </button>
            </div>

            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-12 pl-10 pr-11 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-4" />

              {/* Tombol Lihat/Sembunyikan Sandi */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 p-1 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                title={showPassword ? 'Sembunyikan Kata Sandi' : 'Lihat Kata Sandi'}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4 text-blue-600" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Checkbox Ingat Saya (Auto-Save) */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
              />
              <span className="text-xs font-semibold text-slate-600">
                Ingat akun saya di browser ini
              </span>
            </label>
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

      {/* MODAL LUPA KATA SANDI */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setIsForgotModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <HelpCircle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900 leading-tight">
              Pemulihan Kata Sandi
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
              Masukkan NIP atau Email terdaftar untuk menerima instruksi penggantian kata sandi baru.
            </p>

            {resetSuccessMsg && (
              <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>{resetSuccessMsg}</span>
              </div>
            )}

            {resetErrorMsg && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{resetErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleForgotPassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  NIP / Email Terdaftar
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={forgotEmailOrNip}
                    onChange={(e) => setForgotEmailOrNip(e.target.value)}
                    placeholder="Contoh: 19820515... / email@gmail.com"
                    className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-semibold text-slate-900 outline-none"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                💡 <b>Lupa NIP Anda?</b> Anda juga dapat meminta Admin Sekolah atau Kepala Sekolah untuk mengatur ulang sandi akun Anda secara manual.
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {isResetting ? 'Mengirim...' : 'Kirim Reset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

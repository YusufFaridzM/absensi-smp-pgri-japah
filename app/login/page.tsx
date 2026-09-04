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
  KeyRound,
  ArrowRight,
  ShieldCheck,
  Award,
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

  // State Modal Lupa Kata Sandi (Step 1: Input Email -> Step 2: Input 6-Digit Code & New Password)
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmailOrNip, setForgotEmailOrNip] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);
  const [resetErrorMsg, setResetErrorMsg] = useState<string | null>(null);
  const [resetOtpToken, setResetOtpToken] = useState<string>('');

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

      const input = username.trim();
      let targetEmail = input;

      // Jika input bukan email, cari email akun atau gunakan format default
      if (!targetEmail.includes('@')) {
        try {
          const res = await fetch('/api/auth/resolve-identifier', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: input }),
          });
          const rawText = await res.text();
          const resolveData = rawText ? JSON.parse(rawText) : {};
          if (resolveData?.email) {
            targetEmail = resolveData.email;
          } else {
            targetEmail = `${input.toLowerCase()}@gmail.com`;
          }
        } catch {
          targetEmail = `${input.toLowerCase()}@gmail.com`;
        }
      }

      let { data, error } = await supabase.auth.signInWithPassword({
        email: targetEmail,
        password,
      });

      // Jika gagal dan input bukan email, coba fallback tanpa spasi
      if (error && !input.includes('@')) {
        const sanitizedInput = input.replace(/\s+/g, '').toLowerCase();
        const fallbackEmail = `${sanitizedInput}@gmail.com`;

        if (targetEmail !== fallbackEmail) {
          const fallbackRes = await supabase.auth.signInWithPassword({
            email: fallbackEmail,
            password,
          });
          if (!fallbackRes.error) {
            data = fallbackRes.data;
            error = null;
          }
        }
      }

      if (error) {
        throw new Error(
          error.message === 'Invalid login credentials'
            ? 'NIP / Username / Email atau kata sandi salah. Silakan periksa kembali.'
            : error.message === 'Email not confirmed'
            ? 'Email akun belum dikonfirmasi. Silakan hubungi Administrator untuk memverifikasi akun Anda.'
            : error.message
        );
      }

      // Bersihkan metadata avatar_url jika ada peninggalan base64 lama agar cookie tidak melampaui limit Vercel (16KB)
      if (data?.user?.user_metadata?.avatar_url) {
        try {
          await supabase.auth.updateUser({
            data: { avatar_url: null },
          });
        } catch {
          // ignore
        }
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

  // Step 1: Kirim Kode Reset 6-Digit via Mailtrap
  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetErrorMsg(null);
    setResetSuccessMsg(null);
    setIsResetting(true);

    try {
      const res = await fetch('/api/auth/send-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrNip: forgotEmailOrNip }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (data.otpToken) {
        setResetOtpToken(data.otpToken);
      }

      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengirim kode reset kata sandi.');
      }

      setResetSuccessMsg(data.message || 'Kode reset 6-digit telah dikirim ke email Anda.');
      setForgotStep(2); // Pindah ke langkah input kode & kata sandi baru
    } catch (err: any) {
      setResetErrorMsg(
        err.message || 'Gagal mengirim kode reset kata sandi. Pastikan NIP / Email valid.'
      );
    } finally {
      setIsResetting(false);
    }
  };

  // Step 2: Verifikasi Kode 6-Digit & Terapkan Kata Sandi Baru
  const handleVerifyAndResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetErrorMsg(null);

    if (resetCode.trim().length !== 6) {
      setResetErrorMsg('Kode verifikasi harus terdiri dari 6 digit angka.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setResetErrorMsg('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    if (newPassword.length < 6) {
      setResetErrorMsg('Kata sandi baru minimal 6 karakter.');
      return;
    }

    setIsResetting(true);

    try {
      let targetEmail = forgotEmailOrNip.trim();
      if (!targetEmail.includes('@')) {
        targetEmail = `${targetEmail}@gmail.com`;
      }

      const res = await fetch('/api/auth/verify-reset-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail,
          code: resetCode.trim(),
          newPassword: newPassword,
          otpToken: resetOtpToken,
        }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(data.error || 'Gagal memverifikasi kode reset.');
      }

      setToastMsg('Kata sandi berhasil diperbarui! Silakan login dengan kata sandi baru.');
      setIsForgotModalOpen(false);
      setForgotStep(1);
      setResetCode('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPassword('');
    } catch (err: any) {
      setResetErrorMsg(err.message || 'Gagal mereset kata sandi.');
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

      <div className="bg-[#0f172a] rounded-3xl p-6 text-white text-center shadow-xl shadow-slate-900/20 mb-4 border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/15 rounded-full blur-2xl pointer-events-none" />
        
        <div className="w-16 h-16 rounded-3xl bg-white/95 p-1.5 border border-amber-400/30 mx-auto flex items-center justify-center shadow-lg mb-3">
          <img
            src="/icons/logo.png"
            alt="Logo SMP PGRI 1 Japah"
            className="w-full h-full object-contain"
          />
        </div>
        <h1 className="text-xl font-black text-white tracking-tight">
          SMP PGRI 1 JAPAH
        </h1>
        <p className="text-xs font-semibold text-blue-200/80 mt-0.5">
          Sistem Presensi Digital Siswa & Guru
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xl shadow-slate-900/5">
        <h2 className="text-base font-extrabold text-slate-900 mb-1">Masuk ke Akun Anda</h2>
        <p className="text-xs text-slate-500 mb-5">
          Gunakan NIP / Username / Email terdaftar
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
                  setForgotStep(1);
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

      {/* MODAL LUPA KATA SANDI (MAILTRAP 6-DIGIT CODE) */}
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

            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
              <KeyRound className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900 leading-tight">
              {forgotStep === 1 ? 'Reset Kata Sandi Akun' : 'Masukkan Kode Verifikasi'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
              {forgotStep === 1
                ? 'Masukkan Email atau NIP terdaftar. Kami akan mengirimkan Kode Reset 6-Digit via Mailtrap ke email Anda.'
                : 'Periksa kotak masuk email Anda dan masukkan Kode 6-Digit beserta Kata Sandi Baru.'}
            </p>

            {resetSuccessMsg && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-start gap-2">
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

            {/* STEP 1: Form Minta Kode 6-Digit */}
            {forgotStep === 1 ? (
              <form onSubmit={handleSendResetCode} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email / NIP Terdaftar
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={forgotEmailOrNip}
                      onChange={(e) => setForgotEmailOrNip(e.target.value)}
                      placeholder="Contoh: nama.guru@gmail.com"
                      className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-semibold text-slate-900 outline-none"
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
                  </div>
                </div>

                <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 text-[11px] text-indigo-900 leading-relaxed">
                  📧 Email resmi berisi kode 6-digit akan dikirim melalui <b>Mailtrap API</b> dan berlaku selama 15 menit.
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isResetting}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isResetting ? 'Mengirim...' : 'Kirim Kode'}
                  </button>
                </div>
              </form>
            ) : (
              /* STEP 2: Form Input 6-Digit Code & Sandi Baru */
              <form onSubmit={handleVerifyAndResetPassword} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kode Verifikasi 6-Digit (OTP)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      maxLength={6}
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="123456"
                      className="w-full h-12 text-center text-xl font-black tracking-[6px] rounded-xl border-2 border-indigo-200 focus:border-indigo-600 text-slate-900 outline-none bg-slate-50"
                    />
                    <ShieldCheck className="w-4 h-4 text-indigo-600 absolute right-3.5 top-4" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="w-full h-11 pl-3 pr-9 rounded-xl border border-slate-200 focus:border-indigo-600 text-xs font-bold text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-2.5 top-3 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4 text-indigo-600" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ulangi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmNewPassword ? 'text' : 'password'}
                      required
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      className="w-full h-11 pl-3 pr-9 rounded-xl border border-slate-200 focus:border-indigo-600 text-xs font-bold text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                      className="absolute right-2.5 top-3 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showConfirmNewPassword ? <EyeOff className="w-4 h-4 text-indigo-600" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotStep(1)}
                    className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={isResetting}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/20 transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isResetting ? 'Memproses...' : 'Reset Kata Sandi'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

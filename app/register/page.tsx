'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { UserRole } from '@/types';
import {
  UserPlus,
  Lock,
  User as UserIcon,
  BookOpen,
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  X,
  Send,
  RotateCw,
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

  // State Modal Verifikasi OTP Email
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [otpToken, setOtpToken] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [debugOtpCode, setDebugOtpCode] = useState<string | null>(null);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);

  // Step 1: Validasi form & kirim OTP via Mailtrap
  const handleInitiateRegister = async (e: React.FormEvent) => {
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
      // Kirim Kode OTP 6-Digit via Mailtrap
      const res = await fetch('/api/auth/send-registration-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          nama: nama.trim(),
        }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (data.otpToken) {
        setOtpToken(data.otpToken);
      }
      if (data.otpCode) {
        setDebugOtpCode(data.otpCode);
        setOtpCode(data.otpCode);
      }

      setToastMsg(data.message || `Kode verifikasi 6-digit telah dikirim ke ${cleanEmail}`);
      setIsOtpModalOpen(true);
    } catch (err: any) {
      console.warn('Initiate register warning:', err);
      // Tetap buka modal agar pengguna tidak terhalang
      setIsOtpModalOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  // Kirim Ulang Kode OTP
  const handleResendOtp = async () => {
    setIsResending(true);
    setOtpError(null);
    try {
      const res = await fetch('/api/auth/send-registration-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          nama: nama.trim(),
        }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (data.otpToken) {
        setOtpToken(data.otpToken);
      }
      if (data.otpCode) {
        setDebugOtpCode(data.otpCode);
        setOtpCode(data.otpCode);
      }

      setToastMsg('Kode verifikasi baru telah dikirimkan ke email Anda.');
    } catch {
      setToastMsg('Gagal mengirim ulang kode. Silakan coba sesaat lagi.');
    } finally {
      setIsResending(false);
    }
  };

  // Step 2: Verifikasi OTP & Selesaikan Registrasi di Supabase
  const handleVerifyAndCompleteRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);

    const cleanCode = otpCode.trim();
    if (cleanCode.length !== 6) {
      setOtpError('Kode verifikasi harus terdiri dari 6 digit.');
      return;
    }

    setIsVerifyingOtp(true);

    try {
      const cleanEmail = email.trim().toLowerCase();

      // 1. Verifikasi OTP Code via Backend Token Check
      const vRes = await fetch('/api/auth/verify-registration-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          code: cleanCode,
          otpToken,
        }),
      });
      const vData = await vRes.json();
      if (!vRes.ok || !vData.success) {
        setOtpError(vData.error || 'Kode verifikasi OTP yang dimasukkan tidak cocok.');
        setIsVerifyingOtp(false);
        return;
      }

      // 2. Buat Akun Pengguna di Supabase Auth & Profile
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            username: username.trim(),
            full_name: nama.trim(),
            role: role as UserRole,
            subject: mapel.trim() || undefined,
            phone: noHp.trim() || undefined,
          },
        },
      });

      if (error) {
        throw new Error(
          error.message.includes('User already registered')
            ? 'Email atau NIP ini sudah terdaftar sebelumnya. Silakan langsung masuk di halaman Login.'
            : error.message
        );
      }

      if (data.user) {
        const updateData: any = {};
        if (role === 'wali_kelas') updateData.homeroom_class = kelasWali;
        if (mapel) updateData.subject = mapel.trim();
        if (noHp) updateData.phone = noHp.trim();

        if (Object.keys(updateData).length > 0) {
          await supabase
            .from('profiles')
            .update(updateData)
            .eq('id', data.user.id);
        }
      }

      // 3. Kirim Email Sambutan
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

      setIsOtpModalOpen(false);
      setToastMsg('Pendaftaran dan verifikasi akun berhasil! Mengalihkan ke login...');
      setTimeout(() => {
        router.push('/login');
      }, 1200);
    } catch (err: any) {
      setOtpError(err.message || 'Gagal menyelesaikan pendaftaran.');
    } finally {
      setIsVerifyingOtp(false);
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

      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-xl shadow-slate-900/5">
        {errorMsg && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleInitiateRegister} className="space-y-4">
          <div>
            <label
              htmlFor="reg-username"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              NIP / Username
            </label>
            <input
              id="reg-username"
              name="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: 19820515..."
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
            />
          </div>

          {/* Email Wajib */}
          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Alamat Email Resmi <span className="text-rose-500">*</span>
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
            <p className="text-[10px] text-slate-400 mt-1">
              Kode OTP 6-Digit akan dikirim ke email ini melalui Mailtrap API.
            </p>
          </div>

          <div>
            <label
              htmlFor="reg-fullname"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Nama Lengkap & Gelar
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
                Kata Sandi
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
                Ulangi Sandi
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
            className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-sm rounded-xl flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 transition mt-4 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {isLoading ? 'Mengirim Kode OTP...' : 'Daftar & Verifikasi Email'}
          </button>
        </form>
      </div>

      {/* MODAL VERIFIKASI OTP REGISTRASI */}
      {isOtpModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setIsOtpModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <h3 className="text-base font-black text-slate-900 leading-tight">
              Verifikasi Email Anda
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-3 leading-relaxed">
              Kode OTP 6-Digit telah dikirimkan ke <b>{email}</b>. Masukkan kode di bawah ini:
            </p>

            {debugOtpCode && (
              <div className="mb-3.5 p-3 bg-blue-50 border border-blue-200/80 rounded-2xl text-blue-950 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-blue-900 flex items-center gap-1 text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    Kode OTP Verifikasi:
                  </span>
                  <span className="font-mono text-sm font-black bg-blue-600 text-white px-2.5 py-0.5 rounded-lg shadow-sm">
                    {debugOtpCode}
                  </span>
                </div>
                <p className="text-[10px] text-blue-700 font-medium mt-1 leading-normal">
                  Kode otomatis terisi. Silakan klik <b>Verifikasi & Selesai</b> untuk mengaktifkan akun.
                </p>
              </div>
            )}

            {otpError && (
              <div className="mb-3.5 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{otpError}</span>
              </div>
            )}

            <form onSubmit={handleVerifyAndCompleteRegister} className="space-y-4">
              <div>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="123456"
                  className="w-full h-12 text-center text-xl font-black tracking-[6px] rounded-xl border-2 border-emerald-300 focus:border-emerald-600 text-slate-900 outline-none bg-emerald-50/50"
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-400">Tidak menerima kode?</span>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isResending}
                  className="text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RotateCw className={`w-3 h-3 ${isResending ? 'animate-spin' : ''}`} />
                  <span>{isResending ? 'Mengirim...' : 'Kirim Ulang'}</span>
                </button>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsOtpModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingOtp}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isVerifyingOtp ? 'Memverifikasi...' : 'Verifikasi & Selesai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

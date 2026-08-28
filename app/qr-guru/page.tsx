'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { getAuthSession } from '@/lib/auth/session';
import { User } from '@/types';
import Toast from '@/components/ui/Toast';
import {
  GraduationCap,
  Maximize2,
  Minimize2,
  RefreshCw,
  Clock,
  Sparkles,
  ShieldCheck,
  Calendar,
} from 'lucide-react';

const QR_REFRESH_INTERVAL = 45; // interval pergantian token dalam detik

export default function QrGuruPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [qrToken, setQrToken] = useState<string>('');
  const [countdown, setCountdown] = useState<number>(QR_REFRESH_INTERVAL);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isRotating, setIsRotating] = useState<boolean>(false);

  // Fungsi generate token dinamis terenkripsi waktu
  const generateNewToken = useCallback(() => {
    const timestamp = Date.now();
    const randomSalt = Math.random().toString(36).substring(2, 9).toUpperCase();
    const token = `PRESENSI_GURU_SMP_PGRI_JAPAH_${timestamp}_${randomSalt}`;
    setQrToken(token);
    setCountdown(QR_REFRESH_INTERVAL);
  }, []);

  // Inisialisasi Auth & Session
  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      // Khusus role kepala_sekolah atau admin
      if (session.role !== 'kepala_sekolah' && session.role !== 'admin') {
        router.replace('/dashboard');
        return;
      }
      setUser(session);
    }
    loadSession();
  }, [router]);

  // Real-time Clock (detak setiap 1 detik)
  useEffect(() => {
    setCurrentTime(new Date());
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(clockTimer);
  }, []);

  // Token Generator & Countdown Timer
  useEffect(() => {
    generateNewToken();

    const countdownTimer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          generateNewToken();
          return QR_REFRESH_INTERVAL;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownTimer);
  }, [generateNewToken]);

  // Handler Refresh Manual
  const handleManualRefresh = () => {
    setIsRotating(true);
    generateNewToken();
    setToastMsg({
      message: 'Token QR Presensi Guru berhasil diperbarui!',
      type: 'success',
    });
    setTimeout(() => setIsRotating(false), 600);
  };

  // Format Tanggal Indonesia
  const formatDateIndo = (date: Date) => {
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    const dayName = days[date.getDay()];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${dayName}, ${day} ${month} ${year}`;
  };

  // Format Jam WIB
  const formatTimeIndo = (date: Date) => {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  if (!user || !currentTime) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const progressPercentage = (countdown / QR_REFRESH_INTERVAL) * 100;

  return (
    <div className="pb-24 animate-fade-in max-w-md mx-auto">
      {toastMsg && (
        <Toast
          show={true}
          type={toastMsg.type}
          message={toastMsg.message}
          onClose={() => setToastMsg(null)}
        />
      )}

      {/* Header Gradien Sesuai Desain */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 text-white pt-6 pb-7 px-5 rounded-b-[2.5rem] shadow-lg shadow-indigo-500/20">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center shadow-inner flex-shrink-0">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-wide leading-tight text-white drop-shadow-sm">
              SMP PGRI JAPAH
            </h1>
            <p className="text-xs text-indigo-100 font-medium tracking-wide">
              Pusat QR Code Absensi Guru
            </p>
          </div>
        </div>
      </div>

      {/* Main Container Card */}
      <div className="px-4 -mt-3">
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xl shadow-indigo-500/5 text-center transition-all duration-300">
          <h2 className="text-base font-black text-indigo-600 tracking-wider">
            PRESENSI GURU
          </h2>
          <p className="text-[11px] font-extrabold text-indigo-400 tracking-widest uppercase mt-0.5">
            QR CODE DINAMIS OTOMATIS
          </p>

          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-500">
              {formatDateIndo(currentTime)}
            </p>
            <p className="text-lg font-black text-slate-900 tracking-tight mt-0.5">
              {formatTimeIndo(currentTime)}{' '}
              <span className="text-indigo-600 font-black">WIB</span>
            </p>
          </div>

          {/* QR Code Container */}
          <div className="my-5 flex justify-center">
            <div className="p-4 bg-white rounded-3xl border-2 border-indigo-100/90 shadow-sm shadow-indigo-500/10 inline-block transition-transform hover:scale-[1.02]">
              {qrToken ? (
                <QRCodeSVG
                  value={qrToken}
                  size={210}
                  level="H"
                  fgColor="#6366f1"
                  bgColor="#ffffff"
                  className="rounded-xl"
                />
              ) : (
                <div className="w-[210px] h-[210px] bg-slate-100 animate-pulse rounded-xl flex items-center justify-center text-xs text-slate-400 font-medium">
                  Memuat QR...
                </div>
              )}
            </div>
          </div>

          {/* Countdown & Progress Bar */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700 flex items-center justify-center gap-1.5">
              <span>Pergantian QR Otomatis:</span>
              <span className="text-indigo-600 font-black text-sm tabular-nums">
                {countdown} Detik
              </span>
            </p>

            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-1000 ease-linear shadow-sm"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-extrabold text-xs tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition cursor-pointer"
          >
            <Maximize2 className="w-4 h-4 stroke-[2.5]" />
            <span>TAMPILKAN UKURAN PENUH</span>
          </button>

          <button
            type="button"
            onClick={handleManualRefresh}
            className="w-full min-h-[48px] py-3.5 px-4 rounded-2xl bg-white hover:bg-indigo-50/60 active:scale-[0.98] text-indigo-600 border-2 border-indigo-600 font-extrabold text-xs tracking-wider flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 stroke-[2.5] ${isRotating ? 'animate-spin' : ''}`} />
            <span>Perbarui Token QR Sekarang</span>
          </button>
        </div>
      </div>

      {/* Modal / Overlay Ukuran Penuh (Projector / Tablet Mode) */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-white text-center animate-fade-in">
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="absolute top-6 right-6 p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition flex items-center gap-2 text-xs font-bold"
          >
            <Minimize2 className="w-5 h-5" />
            <span>Tutup Ukuran Penuh</span>
          </button>

          <div className="max-w-md w-full flex flex-col items-center">
            <div className="w-16 h-16 rounded-3xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center mb-4">
              <GraduationCap className="w-8 h-8 text-indigo-400" />
            </div>

            <h2 className="text-2xl font-black tracking-wide text-white">
              SMP PGRI JAPAH
            </h2>
            <p className="text-xs font-extrabold text-indigo-400 uppercase tracking-widest mt-1">
              Presensi Digital Guru & Staff
            </p>

            <div className="bg-white/10 px-4 py-1.5 rounded-full text-xs font-semibold text-slate-300 mt-3">
              {formatDateIndo(currentTime)} • {formatTimeIndo(currentTime)} WIB
            </div>

            <div className="p-6 bg-white rounded-3xl border-4 border-indigo-500/40 shadow-2xl shadow-indigo-500/20 my-6">
              {qrToken && (
                <QRCodeSVG
                  value={qrToken}
                  size={280}
                  level="H"
                  fgColor="#4f46e5"
                  bgColor="#ffffff"
                  className="rounded-2xl"
                />
              )}
            </div>

            <div className="w-full space-y-2">
              <p className="text-xs font-bold text-slate-300">
                Pergantian QR Otomatis:{' '}
                <span className="text-emerald-400 font-extrabold text-sm">
                  {countdown} Detik
                </span>
              </p>
              <div className="w-full bg-white/20 h-3 rounded-full overflow-hidden p-0.5">
                <div
                  className="bg-emerald-400 h-full rounded-full transition-all duration-1000 ease-linear"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

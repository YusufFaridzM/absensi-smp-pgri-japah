'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { createClient } from '@/lib/supabase/client';
import { User, TeacherAttendanceRecord } from '@/types';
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
  UserCheck,
  CheckCircle2,
  Volume2,
} from 'lucide-react';
import { getTodayDateString } from '@/lib/utils/helper';

const QR_REFRESH_INTERVAL = 45; // interval pergantian token dalam detik

// Suara Chime Ding-Dong Berhasil Presensi Guru
function playTeacherScanChime() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Nada 1: D5 (587 Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0.25, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.25);

      // Nada 2: A5 (880 Hz)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.12);
      gain2.gain.setValueAtTime(0.35, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.5);
    }
  } catch {
    // ignore
  }
}

export default function QrGuruPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [qrToken, setQrToken] = useState<string>('');
  const [countdown, setCountdown] = useState<number>(QR_REFRESH_INTERVAL);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isRotating, setIsRotating] = useState<boolean>(false);

  // Status Realtime Notifikasi & Blink
  const [isBlinking, setIsBlinking] = useState<boolean>(false);
  const [lastScannedTeacher, setLastScannedTeacher] = useState<{
    nama: string;
    waktu: string;
    role?: string;
  } | null>(null);
  const [recentTeachers, setRecentTeachers] = useState<TeacherAttendanceRecord[]>([]);

  const knownTeacherIdsRef = useRef<Set<string>>(new Set());
  const initialLoadRef = useRef<boolean>(true);

  // Trigger Notifikasi & Blink saat ada guru masuk
  const triggerScanAlert = useCallback((nama: string, waktu: string, role?: string) => {
    setIsBlinking(true);
    setLastScannedTeacher({ nama, waktu, role });
    playTeacherScanChime();

    setToastMsg({
      message: `🎉 Presensi Masuk: ${nama} (${waktu} WIB)`,
      type: 'success',
    });

    // Reset blink setelah 2.5 detik
    setTimeout(() => {
      setIsBlinking(false);
    }, 2500);
  }, []);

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
      if (session.role !== 'admin' && session.role !== 'kepala_sekolah' && !session.isAdmin) {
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

  // Realtime Polling & Listener Presensi Guru
  useEffect(() => {
    const today = getTodayDateString();

    const checkNewAttendance = async () => {
      const records = await dbRepository.getAllTeacherAttendance({ tanggal: today });
      setRecentTeachers(records.slice(0, 5));

      if (initialLoadRef.current) {
        records.forEach((r) => knownTeacherIdsRef.current.add(r.id || `${r.userId}_${r.tanggal}`));
        initialLoadRef.current = false;
        return;
      }

      // Cari apakah ada data presensi baru yang belum tercatat di set lokal
      records.forEach((r) => {
        const key = r.id || `${r.userId}_${r.tanggal}`;
        if (!knownTeacherIdsRef.current.has(key)) {
          knownTeacherIdsRef.current.add(key);
          triggerScanAlert(r.nama, r.waktu, r.role);
        }
      });
    };

    // Pengecekan awal
    checkNewAttendance();

    // Polling setiap 2 detik untuk memastikan notifikasi muncul seketika di semua perangkat
    const pollInterval = setInterval(checkNewAttendance, 2000);

    // Subscribe Supabase Realtime channel jika aktif
    const supabase = createClient();
    const channel = supabase
      .channel('realtime_teacher_attendance')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'teacher_attendance' },
        () => {
          checkNewAttendance();
        }
      )
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, [triggerScanAlert]);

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
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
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
              Pusat QR Code Absensi Guru, Wali Kelas & Kepala Sekolah
            </p>
          </div>
        </div>
      </div>

      {/* Floating Banner Notifikasi Real-time saat Guru Berhasil Scan */}
      {lastScannedTeacher && (
        <div
          className={`mx-4 -mt-3 mb-2 rounded-3xl p-4 transition-all duration-300 shadow-xl ${
            isBlinking
              ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white ring-4 ring-emerald-300 scale-[1.02] shadow-emerald-500/30'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold flex-shrink-0 ${
                  isBlinking ? 'bg-white/25 text-white' : 'bg-emerald-600 text-white'
                }`}
              >
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span
                  className={`text-[10px] font-extrabold uppercase tracking-wider block ${
                    isBlinking ? 'text-emerald-100' : 'text-emerald-700'
                  }`}
                >
                  ⚡ Presensi Baru Masuk!
                </span>
                <h4 className="text-sm font-black leading-tight">
                  {lastScannedTeacher.nama}
                </h4>
                <p
                  className={`text-[11px] font-medium mt-0.5 ${
                    isBlinking ? 'text-emerald-100' : 'text-emerald-600'
                  }`}
                >
                  Pukul <span className="font-bold">{lastScannedTeacher.waktu} WIB</span> • Hadir
                </p>
              </div>
            </div>

            <span
              className={`px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-wider ${
                isBlinking
                  ? 'bg-white text-emerald-700 shadow-md'
                  : 'bg-emerald-600 text-white'
              }`}
            >
              HADIR
            </span>
          </div>
        </div>
      )}

      {/* Main Container Card (Dengan Animasi Glow / Blink saat Ter-scan) */}
      <div className={`px-4 ${lastScannedTeacher ? 'mt-2' : '-mt-3'}`}>
        <div
          className={`bg-white rounded-3xl p-6 border text-center transition-all duration-500 ${
            isBlinking
              ? 'border-emerald-500 ring-8 ring-emerald-400/40 shadow-2xl shadow-emerald-500/30 scale-[1.02]'
              : 'border-slate-200/80 shadow-xl shadow-indigo-500/5'
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <h2 className="text-base font-black text-indigo-600 tracking-wider">
              PRESENSI GURU
            </h2>
            {isBlinking && (
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            )}
          </div>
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

          {/* QR Code Container (Dengan Efek Blink Hijau) */}
          <div className="my-5 flex justify-center">
            <div
              className={`p-4 bg-white rounded-3xl transition-all duration-300 inline-block ${
                isBlinking
                  ? 'border-4 border-emerald-500 ring-4 ring-emerald-300 shadow-2xl shadow-emerald-500/40 scale-105'
                  : 'border-2 border-indigo-100/90 shadow-sm shadow-indigo-500/10 hover:scale-[1.02]'
              }`}
            >
              {qrToken ? (
                <QRCodeSVG
                  value={qrToken}
                  size={210}
                  level="H"
                  fgColor={isBlinking ? '#059669' : '#6366f1'}
                  bgColor="#ffffff"
                  className="rounded-xl transition-colors duration-300"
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

        {/* Daftar Guru yang Sudah Presensi Hari Ini */}
        {recentTeachers.length > 0 && (
          <div className="mt-6 bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5 uppercase tracking-wider">
                <UserCheck className="w-4 h-4 text-indigo-600" />
                <span>Guru yang Sudah Hadir ({recentTeachers.length})</span>
              </h3>
              <span className="text-[10px] font-bold text-slate-400">Hari Ini</span>
            </div>

            <div className="divide-y divide-slate-100">
              {recentTeachers.map((g, idx) => (
                <div
                  key={g.id || idx}
                  className="py-2.5 flex items-center justify-between hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-indigo-50 text-indigo-700 font-black text-[11px] flex items-center justify-center">
                      {idx + 1}
                    </div>
                    <div>
                      <h5 className="text-xs font-extrabold text-slate-900 leading-tight">
                        {g.nama}
                      </h5>
                      <p className="text-[10px] text-slate-400">Pukul {g.waktu} WIB</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {g.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal / Overlay Ukuran Penuh (Projector / Tablet Mode dengan Notif Realtime) */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-white text-center animate-fade-in">
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="absolute top-6 right-6 p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white transition flex items-center gap-2 text-xs font-bold cursor-pointer"
          >
            <Minimize2 className="w-5 h-5" />
            <span>Tutup Ukuran Penuh</span>
          </button>

          {/* Floating Banner Fullscreen saat ada guru scan */}
          {lastScannedTeacher && isBlinking && (
            <div className="absolute top-6 left-6 max-w-sm bg-emerald-500 text-white px-5 py-3 rounded-2xl shadow-2xl shadow-emerald-500/50 flex items-center gap-3 animate-bounce">
              <CheckCircle2 className="w-6 h-6 flex-shrink-0" />
              <div className="text-left">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-100">
                  Presensi Masuk
                </p>
                <p className="text-sm font-black">{lastScannedTeacher.nama}</p>
              </div>
            </div>
          )}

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

            <div
              className={`p-6 bg-white rounded-3xl transition-all duration-300 my-6 ${
                isBlinking
                  ? 'border-8 border-emerald-400 shadow-2xl shadow-emerald-500/70 scale-105'
                  : 'border-4 border-indigo-500/40 shadow-2xl shadow-indigo-500/20'
              }`}
            >
              {qrToken && (
                <QRCodeSVG
                  value={qrToken}
                  size={280}
                  level="H"
                  fgColor={isBlinking ? '#059669' : '#4f46e5'}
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

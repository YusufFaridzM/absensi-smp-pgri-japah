'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User } from '@/types';
import QrScannerModal from '@/components/qr/QrScannerModal';
import Toast from '@/components/ui/Toast';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  QrCode,
  ShieldCheck,
  AlertTriangle,
  UserCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { formatTanggalIndo, getTodayDateString } from '@/lib/utils/helper';

export default function ScanGuruPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<{
    recorded: boolean;
    time?: string;
    status?: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [successTime, setSuccessTime] = useState<string>('');

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);

      const att = await dbRepository.getTeacherTodayAttendance(session.id);
      setTodayAttendance(att);
    }
    loadSession();
  }, [router]);

  const handleScanSuccess = async (qrText: string) => {
    if (!user) return;
    const cleanQr = qrText.trim();

    // 1. Cek apakah ini QR Token Presensi Guru resmi
    if (cleanQr.startsWith('PRESENSI_GURU_SMP_PGRI_JAPAH_')) {
      const validation = dbRepository.validateTeacherQrToken(cleanQr);
      if (!validation.valid) {
        setToastMsg({
          message: validation.message || 'Token QR telah kedaluwarsa. Silakan scan QR terbaru di layar.',
          type: 'error',
        });
        return;
      }

      try {
        const result = await dbRepository.recordTeacherAttendance(user, 'HADIR');
        const recordedTime = result.time || new Date().toLocaleTimeString('id-ID');
        setSuccessTime(recordedTime);
        setIsSuccess(true);
        setTodayAttendance({
          recorded: true,
          time: recordedTime,
          status: 'HADIR',
        });

        setToastMsg({
          message: `Presensi Berhasil! Kehadiran ${user.nama} telah dicatat.`,
          type: 'success',
        });
      } catch (err: any) {
        setToastMsg({
          message: err?.message || 'Gagal mencatat presensi guru.',
          type: 'error',
        });
      }
      return;
    }

    // 2. Jika guru tidak sengaja scan QR Siswa di halaman ini
    if (cleanQr.startsWith('QR-') || cleanQr.length <= 15) {
      setToastMsg({
        message: 'Ini adalah QR Code Kartu Siswa! Untuk mengabsen siswa, silakan gunakan menu "Scan Siswa".',
        type: 'error',
      });
      return;
    }

    // 3. QR tidak dikenali
    setToastMsg({
      message: 'Format QR Code tidak dikenali. Pastikan Anda memindai QR Code di layar Kepala Sekolah.',
      type: 'error',
    });
  };

  if (!user) return null;

  const todayStr = formatTanggalIndo(getTodayDateString());

  return (
    <div className="py-4 px-4 max-w-md mx-auto animate-fade-in pb-24">
      {toastMsg && (
        <Toast
          show={true}
          type={toastMsg.type}
          message={toastMsg.message}
          onClose={() => setToastMsg(null)}
        />
      )}

      {/* Top Bar Navigation Royal Navy */}
      <div className="bg-[#0f172a] text-white p-4 rounded-3xl border border-slate-800 shadow-xl shadow-slate-900/15 flex items-center justify-between mb-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/15 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-3">
          <Link
            href="/dashboard"
            className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center transition shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-base font-extrabold text-white leading-tight">
              Presensi Mandiri Guru
            </h1>
            <p className="text-xs text-blue-200/80 font-medium mt-0.5">
              Scan QR Code di Layar Kepala Sekolah
            </p>
          </div>
        </div>
      </div>

      {/* Kartu Status Kehadiran Hari Ini */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm mb-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Tanggal Hari Ini
            </span>
            <span className="text-xs font-black text-slate-800">
              {todayStr}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Nama Guru
            </span>
            <span className="text-xs font-black text-indigo-600">
              {user.nama}
            </span>
          </div>
        </div>

        {todayAttendance?.recorded || isSuccess ? (
          <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-bold flex-shrink-0 shadow-md shadow-emerald-500/20">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-xs font-black text-emerald-900 leading-tight">
                Anda Sudah Hadir Hari Ini!
              </h4>
              <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                Tercatat pada pukul{' '}
                <span className="font-extrabold">{todayAttendance?.time || successTime} WIB</span>
              </p>
            </div>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold flex-shrink-0 shadow-md shadow-amber-500/20">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-xs font-black text-amber-900 leading-tight">
                Belum Melakukan Presensi
              </h4>
              <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                Silakan scan QR dinamis di layar Kepala Sekolah.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Modal / Tampilan Sukses */}
      {isSuccess && (
        <div className="bg-gradient-to-br from-indigo-600 to-blue-600 text-white rounded-3xl p-6 shadow-xl shadow-indigo-500/20 mb-5 text-center animate-fade-in">
          <div className="w-14 h-14 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Sparkles className="w-7 h-7 text-emerald-300" />
          </div>
          <h3 className="text-lg font-black leading-tight">
            Presensi Berhasil Dicatat!
          </h3>
          <p className="text-xs text-indigo-100 mt-1">
            Terima kasih, Bapak/Ibu <span className="font-bold">{user.nama}</span>. Selamat beraktivitas mengajar!
          </p>
          <div className="mt-4 inline-block bg-white/15 backdrop-blur-sm px-4 py-1.5 rounded-full text-xs font-extrabold">
            Waktu Presensi: {successTime} WIB
          </div>
        </div>
      )}

      {/* Kamera Pemindai */}
      <div className="space-y-4">
        <QrScannerModal
          onScanSuccess={handleScanSuccess}
          title="Scan QR Kepala Sekolah"
          helperText="Arahkan kamera utama ke QR Code di layar Kepala Sekolah"
        />

        {/* Panduan Pemakaian */}
        <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-4 text-xs text-indigo-950 leading-relaxed space-y-1.5">
          <div className="flex items-center gap-1.5 font-extrabold text-indigo-900">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>Petunjuk Presensi Guru:</span>
          </div>
          <ul className="list-disc pl-4 space-y-1 text-indigo-800 text-[11px]">
            <li>Scan QR Code yang sedang tayang di layar/tablet Kepala Sekolah.</li>
            <li>QR Code diperbarui secara otomatis setiap 45 detik demi keamanan.</li>
            <li>
              Jika ingin mengabsen murid, gunakan menu{' '}
              <Link href="/scan" className="font-bold underline text-indigo-900">
                Scan Siswa
              </Link>
              .
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

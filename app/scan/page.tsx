'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User, Siswa, AttendanceRecord } from '@/types';
import QrScannerModal from '@/components/qr/QrScannerModal';
import Toast from '@/components/ui/Toast';
import {
  CheckCircle2,
  UserCheck,
  AlertTriangle,
  ArrowLeft,
  Sparkles,
  Users,
  Clock,
  History,
} from 'lucide-react';
import { formatTanggalIndo, getTodayDateString } from '@/lib/utils/helper';

export default function ScanPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [lastScanned, setLastScanned] = useState<{
    nama: string;
    nisn: string;
    kelas: string;
    waktuMasuk: string;
    waktuPulang: string;
  } | null>(null);
  const [recentScans, setRecentScans] = useState<
    Array<{ id: string; nama: string; kelas: string; waktuMasuk: string; waktuPulang: string }>
  >([]);

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);

      // Muat riwayat presensi hari ini
      const todayRecords = await dbRepository.getAttendanceRecords({
        tanggal: getTodayDateString(),
      });
      setRecentScans(
        todayRecords.slice(0, 6).map((r) => ({
          id: r.id,
          nama: r.nama,
          kelas: r.kelas,
          waktuMasuk: r.waktu,
          waktuPulang: r.waktuPulang || '13:00',
        }))
      );
    }
    loadSession();
  }, [router]);

  // Handler Scan Otomatis Siswa (Masuk otomatis + Jam Pulang diotomasi 13:00)
  const handleScanSuccess = async (qrText: string) => {
    if (!user) return;
    try {
      const cleanQr = qrText.trim();

      // 1. Cek jika yang di-scan adalah QR Guru
      if (cleanQr.startsWith('PRESENSI_GURU_')) {
        const validation = dbRepository.validateTeacherQrToken(cleanQr);
        if (!validation.valid) {
          setToastMsg({
            message: validation.message || 'Token QR guru tidak valid atau kedaluwarsa.',
            type: 'error',
          });
          return;
        }

        await dbRepository.recordTeacherAttendance(user, 'HADIR');
        setToastMsg({
          message: `🎉 Presensi Guru Berhasil! Kehadiran ${user.nama} telah dicatat.`,
          type: 'success',
        });
        return;
      }

      // 2. Cari Data Siswa
      const siswa = await dbRepository.findSiswaByQr(cleanQr);

      if (!siswa) {
        setToastMsg({
          message: `❌ QR Code '${cleanQr}' tidak cocok dengan data siswa manapun.`,
          type: 'error',
        });
        return;
      }

      // 3. Catat Kehadiran Siswa (Pagi Hadir -> Otomasi Pulang 13:00)
      const record = await dbRepository.recordAttendance(
        siswa.id,
        'HADIR',
        user.nama
      );

      const scanInfo = {
        nama: siswa.nama,
        nisn: siswa.nisn,
        kelas: siswa.kelas,
        waktuMasuk: record.waktu,
        waktuPulang: '13:00',
      };

      setLastScanned(scanInfo);

      // Tambahkan ke riwayat realtime
      setRecentScans((prev) => [
        {
          id: record.id || Date.now().toString(),
          nama: siswa.nama,
          kelas: siswa.kelas,
          waktuMasuk: record.waktu,
          waktuPulang: '13:00',
        },
        ...prev.filter((item) => item.nama !== siswa.nama).slice(0, 5),
      ]);

      setToastMsg({
        message: `✅ ${siswa.nama} (Kelas ${siswa.kelas}) - Hadir pukul ${record.waktu} WIB (Pulang otomatis 13:00)`,
        type: 'success',
      });
    } catch (err: any) {
      setToastMsg({
        message: err?.message || 'Gagal menyimpan presensi siswa.',
        type: 'error',
      });
    }
  };

  if (!user) return null;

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

      {/* Top Header Royal Navy */}
      <div className="bg-[#0f172a] text-white p-4 rounded-3xl border border-slate-800 shadow-xl shadow-slate-900/15 flex items-center justify-between mb-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 flex items-center gap-3">
          <Link
            href="/dashboard"
            className="w-10 h-10 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center transition shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-base font-extrabold text-white leading-tight">
              {user.role === 'kepala_sekolah' ? 'Scan Barcode Siswa' : 'Scan Presensi Siswa'}
            </h1>
            <p className="text-xs text-blue-200/80 font-medium mt-0.5">
              Presensi Cepat & Otomasi Pulang 13:00 WIB
            </p>
          </div>
        </div>

        {user.role !== 'admin' && (
          <Link
            href="/scan-guru"
            className="relative z-10 px-3 py-1.5 rounded-xl bg-blue-600/30 hover:bg-blue-600/50 border border-blue-400/30 text-blue-200 text-[11px] font-extrabold transition flex items-center gap-1"
          >
            <span>Absen Guru</span>
            <span>➔</span>
          </Link>
        )}
      </div>

      {/* Info Badge Otomasi Jam Pulang Siswa */}
      <div className="bg-emerald-50 border border-emerald-200/90 rounded-2xl p-3.5 mb-4 flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-emerald-950 leading-relaxed">
          <p className="font-extrabold text-emerald-900">
            Sistem Otomasi Jam Pulang Siswa Aktif
          </p>
          <p className="text-[11px] text-emerald-800 mt-0.5">
            Siswa yang hadir pagi otomatis tercatat jam kepulangan <span className="font-extrabold underline">13:00 WIB</span>. Siswa tidak perlu antre scan pulang di gerbang.
          </p>
        </div>
      </div>

      {/* Banner Notifikasi Siswa Terakhir Berhasil Di-Scan */}
      {lastScanned && (
        <div className="mb-4 text-white rounded-3xl p-4 shadow-lg animate-fade-in flex items-center justify-between bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/20">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center font-bold flex-shrink-0">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider block opacity-90">
                Presensi Berhasil Dicatat
              </span>
              <h3 className="text-sm font-black leading-tight text-white">
                {lastScanned.nama}
              </h3>
              <p className="text-[11px] text-white/90 mt-0.5">
                Kelas {lastScanned.kelas} • Masuk: {lastScanned.waktuMasuk} WIB • Pulang: {lastScanned.waktuPulang} WIB
              </p>
            </div>
          </div>

          <span className="px-3 py-1 text-xs font-black rounded-full shadow-sm bg-white text-emerald-700">
            HADIR
          </span>
        </div>
      )}

      {/* Kamera Pemindai Continuous (Otomatis) */}
      <div className="space-y-4">
        <QrScannerModal
          onScanSuccess={handleScanSuccess}
          title="Scan Kartu Siswa"
          helperText="⚡ Hadapkan kartu QR/Barcode siswa ke kamera secara bergantian"
          continuous={true}
        />

        {/* Petunjuk Cepat */}
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3.5 text-xs flex items-start gap-2.5 text-blue-950">
          <Sparkles className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <p className="font-extrabold text-blue-900">
              Presensi Cepat & Otomatis:
            </p>
            <p className="text-[11px] text-blue-800 mt-0.5">
              Siswa cukup menghadapkan barcode ke kamera scanner di pagi hari. Sistem langsung mencatat kehadiran dan mengotomasi jam kepulangan siswa pukul 13:00 WIB.
            </p>
          </div>
        </div>
      </div>

      {/* Riwayat Scan Real-time Baru Saja */}
      {recentScans.length > 0 && (
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <h3 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-slate-500" />
              <span>Siswa yang Baru Di-Scan</span>
            </h3>
            <Link
              href="/rekap"
              className="text-[11px] font-bold text-blue-600 hover:text-blue-700"
            >
              Lihat Rekap
            </Link>
          </div>

          <div className="bg-white rounded-3xl p-2 border border-slate-200/80 shadow-sm divide-y divide-slate-100">
            {recentScans.map((item, idx) => (
              <div
                key={item.id || idx}
                className="p-3 flex items-center justify-between hover:bg-slate-50 transition"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                    {item.kelas}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 leading-tight">
                      {item.nama}
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      Masuk: <span className="font-semibold text-slate-800">{item.waktuMasuk}</span> • Pulang: <span className="font-semibold text-emerald-700">{item.waktuPulang}</span>
                    </p>
                  </div>
                </div>

                <span className="px-2.5 py-1 text-[10px] font-black rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                  HADIR
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

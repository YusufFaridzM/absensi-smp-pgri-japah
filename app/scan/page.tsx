'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User, Siswa, AttendanceStatus } from '@/types';
import Header from '@/components/layout/Header';
import QrScannerModal from '@/components/qr/QrScannerModal';
import Toast from '@/components/ui/Toast';
import { CheckCircle2, UserCheck, AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import Link from 'next/link';

export default function ScanPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [scannedSiswa, setScannedSiswa] = useState<Siswa | null>(null);
  const [status, setStatus] = useState<AttendanceStatus>('HADIR');
  const [keterangan, setKeterangan] = useState('');
  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);
    }
    loadSession();
  }, [router]);

  const handleScanSuccess = async (qrText: string) => {
    try {
      const cleanQr = qrText.trim();

      // Cek apakah yang di-scan adalah QR Token Presensi Guru
      if (cleanQr.startsWith('PRESENSI_GURU_')) {
        const validation = dbRepository.validateTeacherQrToken(cleanQr);
        if (!validation.valid) {
          setToastMsg({
            message: validation.message || 'Token QR guru tidak valid atau kedaluwarsa.',
            type: 'error',
          });
          return;
        }

        if (user) {
          await dbRepository.recordTeacherAttendance(user, 'HADIR');
          setToastMsg({
            message: `🎉 Presensi Guru Berhasil! Kehadiran ${user.nama} telah tercatat hari ini.`,
            type: 'success',
          });
        }
        return;
      }

      // Jika bukan QR Guru, proses sebagai QR Siswa
      const siswa = await dbRepository.findSiswaByQr(cleanQr);

      if (!siswa) {
        setToastMsg({
          message: `QR Code '${cleanQr}' tidak cocok dengan data siswa manapun.`,
          type: 'error',
        });
        return;
      }

      setScannedSiswa(siswa);
      setStatus('HADIR');
      setKeterangan('');
    } catch (err: any) {
      setToastMsg({
        message: err?.message || 'Gagal memproses QR Code. Silakan coba lagi.',
        type: 'error',
      });
    }
  };

  const handleConfirmAttendance = async () => {
    if (!scannedSiswa || !user) return;
    setIsSaving(true);

    try {
      await dbRepository.recordAttendance(
        scannedSiswa.id,
        status,
        user.nama,
        keterangan.trim() || undefined
      );

      setToastMsg({
        message: `Absensi ${scannedSiswa.nama} (${status}) berhasil dicatat!`,
        type: 'success',
      });

      setScannedSiswa(null);
      setKeterangan('');
    } catch (err: any) {
      setToastMsg({
        message: err.message || 'Gagal menyimpan absensi.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="py-4 px-4 max-w-md mx-auto animate-fade-in">
      {toastMsg && (
        <Toast
          show={true}
          type={toastMsg.type}
          message={toastMsg.message}
          onClose={() => setToastMsg(null)}
        />
      )}

      <div className="flex items-center gap-3 mb-5">
        <Link
          href="/dashboard"
          className="w-10 h-10 rounded-2xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center hover:bg-slate-50 transition shadow-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <h1 className="text-lg font-black text-slate-900 leading-tight">
            Presensi Siswa
          </h1>
          <p className="text-xs text-slate-500">Scan Kartu Pelajar Murid</p>
        </div>
        <Link
          href="/scan-guru"
          className="px-2.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 text-[11px] font-bold hover:bg-indigo-100 transition"
        >
          Absen Guru ➔
        </Link>
      </div>

      {!scannedSiswa ? (
        <div className="space-y-4">
          <QrScannerModal
            onScanSuccess={handleScanSuccess}
            title="Scan Kartu Siswa"
            helperText="Arahkan kamera utama ke QR Code Kartu Pelajar Siswa"
          />

          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-xs text-blue-900 leading-relaxed">
            <p className="font-bold mb-1">Tips Pemindaian:</p>
            <ul className="list-disc pl-4 space-y-0.5 text-blue-800">
              <li>Posisikan QR Code di dalam kotak panduan kamera.</li>
              <li>Pastikan pencahayaan ruangan cukup terang.</li>
            </ul>
          </div>
        </div>
      ) : (
        /* Konfirmasi Absensi Siswa Terdeteksi */
        <div className="bg-white rounded-3xl p-6 border-2 border-blue-500 shadow-xl shadow-blue-500/10 animate-fade-in">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold text-emerald-600 uppercase tracking-wider block">
                Siswa Teridentifikasi
              </span>
              <h3 className="text-base font-black text-slate-900 leading-tight">
                {scannedSiswa.nama}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                NISN: {scannedSiswa.nisn} • Kelas {scannedSiswa.kelas}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Pilih Status Kehadiran:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['HADIR', 'IZIN', 'SAKIT', 'ALPA'] as AttendanceStatus[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={`min-h-[44px] py-2 px-3 rounded-xl font-extrabold text-xs border transition ${
                      status === s
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {status !== 'HADIR' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Keterangan (Opsional):
                </label>
                <input
                  type="text"
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Contoh: Demam / Acara Keluarga"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-xs font-semibold text-slate-900 outline-none transition"
                />
              </div>
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setScannedSiswa(null)}
                className="flex-1 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Scan Ulang
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleConfirmAttendance}
                className="flex-1 min-h-[44px] bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSaving ? 'Menyimpan...' : 'Simpan Presensi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

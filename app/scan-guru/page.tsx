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
  FileText,
  Send,
  Calendar,
  AlertCircle,
  LogIn,
  LogOut,
} from 'lucide-react';
import { formatTanggalIndo, getTodayDateString, getCurrentTimeString } from '@/lib/utils/helper';

export default function ScanGuruPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<{
    recorded: boolean;
    time?: string;
    waktuPulang?: string;
    status?: string;
    keterangan?: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [successTime, setSuccessTime] = useState<string>('');
  const [scanAction, setScanAction] = useState<'MASUK' | 'PULANG'>('MASUK');

  // Mode: 'scan' (Scan QR Admin) atau 'izin' (Form Izin / Sakit)
  const [activeMode, setActiveMode] = useState<'scan' | 'izin'>('scan');
  const [statusIzin, setStatusIzin] = useState<'IZIN' | 'SAKIT'>('IZIN');
  const [alasanIzin, setAlasanIzin] = useState<string>('');
  const [isSubmittingIzin, setIsSubmittingIzin] = useState<boolean>(false);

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

      // Jika sudah hadir masuk dan belum absen pulang, otomatis alihkan target scan ke mode Pulang
      if (att?.recorded && att?.status === 'HADIR' && !att?.waktuPulang) {
        setScanAction('PULANG');
      }
    }
    loadSession();
  }, [router]);

  // Handler Scan QR Layar Admin (Bisa Masuk atau Pulang)
  const handleScanSuccess = async (qrText: string) => {
    if (!user) return;
    const cleanQr = qrText.trim();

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
        if (scanAction === 'PULANG') {
          // PROSES SCAN PULANG GURU & STAF
          const res = await dbRepository.recordTeacherCheckout(user);
          setSuccessTime(res.waktuPulang);
          setIsSuccess(true);
          setTodayAttendance((prev) => ({
            recorded: true,
            status: prev?.status || 'HADIR',
            time: prev?.time || getCurrentTimeString(),
            waktuPulang: res.waktuPulang,
            keterangan: prev?.keterangan,
          }));

          setToastMsg({
            message: `👋 Presensi Pulang Berhasil! Kepulangan ${user.nama} dicatat pukul ${res.waktuPulang} WIB.`,
            type: 'success',
          });
        } else {
          // PROSES SCAN MASUK GURU & STAF
          const result = await dbRepository.recordTeacherAttendance(user, 'HADIR');
          const recordedTime = result.time || getCurrentTimeString();
          setSuccessTime(recordedTime);
          setIsSuccess(true);
          setTodayAttendance((prev) => ({
            recorded: true,
            time: recordedTime,
            status: 'HADIR',
            waktuPulang: prev?.waktuPulang,
          }));

          // Setelah berhasil masuk, persiapkan opsi scan pulang
          setScanAction('PULANG');

          setToastMsg({
            message: `🎉 Presensi Masuk Berhasil! Kehadiran ${user.nama} dicatat pukul ${recordedTime} WIB.`,
            type: 'success',
          });
        }
      } catch (err: any) {
        setToastMsg({
          message: err?.message || 'Gagal mencatat presensi guru.',
          type: 'error',
        });
      }
      return;
    }

    if (cleanQr.startsWith('QR-') || cleanQr.length <= 15) {
      setToastMsg({
        message: 'Ini adalah QR Code Kartu Siswa! Untuk mengabsen siswa, silakan gunakan menu "Scan Siswa".',
        type: 'error',
      });
      return;
    }

    setToastMsg({
      message: 'Format QR Code tidak dikenali. Pastikan Anda memindai QR Code di layar Admin.',
      type: 'error',
    });
  };

  // Handler Pengajuan Izin / Sakit Mandiri
  const handleIzinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!alasanIzin.trim()) {
      setToastMsg({
        message: 'Mohon cantumkan keterangan/alasan izin atau sakit.',
        type: 'error',
      });
      return;
    }

    setIsSubmittingIzin(true);
    try {
      const result = await dbRepository.recordTeacherAttendance(user, statusIzin, alasanIzin.trim());
      const recordedTime = result.time || getCurrentTimeString();
      setTodayAttendance({
        recorded: true,
        time: recordedTime,
        status: statusIzin,
        keterangan: alasanIzin.trim(),
      });

      setToastMsg({
        message: `Konfirmasi presensi ${statusIzin} berhasil disimpan.`,
        type: 'success',
      });
      setActiveMode('scan');
      setAlasanIzin('');
    } catch (err: any) {
      setToastMsg({
        message: err?.message || 'Gagal menyimpan data pengajuan.',
        type: 'error',
      });
    } finally {
      setIsSubmittingIzin(false);
    }
  };

  if (!user) return null;

  const todayStr = formatTanggalIndo(getTodayDateString());
  const roleLabel =
    user.role === 'kepala_sekolah'
      ? 'Kepala Sekolah'
      : user.role === 'wali_kelas'
      ? `Wali Kelas ${user.kelasWali || ''}`
      : 'Guru Mata Pelajaran';

  return (
    <div className="py-4 px-4 max-w-md mx-auto animate-fade-in pb-28">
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
              Presensi Guru, Wali Kelas & Kepsek
            </h1>
            <p className="text-xs text-blue-200/80 font-medium mt-0.5">
              Presensi Mandiri Pendidik & Tenaga Kependidikan
            </p>
          </div>
        </div>
      </div>

      {/* Kartu Status Kehadiran Hari Ini */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm mb-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Tanggal Hari Ini
            </span>
            <span className="text-xs font-black text-slate-800">
              {todayStr}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Jabatan / Role
            </span>
            <span className="text-xs font-black text-indigo-600">
              {roleLabel}
            </span>
          </div>
        </div>

        {todayAttendance?.recorded || isSuccess ? (
          <div
            className={`border rounded-2xl p-4 flex items-center justify-between gap-3 ${
              todayAttendance?.status === 'HADIR' || isSuccess
                ? 'bg-emerald-50 border-emerald-200/80'
                : todayAttendance?.status === 'IZIN'
                ? 'bg-blue-50 border-blue-200/80'
                : 'bg-amber-50 border-amber-200/80'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-2xl text-white flex items-center justify-center font-bold flex-shrink-0 shadow-md ${
                  todayAttendance?.status === 'HADIR' || isSuccess
                    ? 'bg-emerald-500 shadow-emerald-500/20'
                    : todayAttendance?.status === 'IZIN'
                    ? 'bg-blue-500 shadow-blue-500/20'
                    : 'bg-amber-500 shadow-amber-500/20'
                }`}
              >
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4
                  className={`text-xs font-black leading-tight ${
                    todayAttendance?.status === 'HADIR' || isSuccess
                      ? 'text-emerald-900'
                      : todayAttendance?.status === 'IZIN'
                      ? 'text-blue-900'
                      : 'text-amber-900'
                  }`}
                >
                  {todayAttendance?.status === 'HADIR' || isSuccess
                    ? todayAttendance?.waktuPulang
                      ? 'Presensi Hari Ini Lengkap!'
                      : 'Anda Sudah Masuk Hari Ini'
                    : `Status: ${todayAttendance?.status || 'TERCATAT'}`}
                </h4>
                <div className="text-[11px] font-medium mt-1 text-slate-700 flex flex-wrap gap-x-2.5 gap-y-0.5">
                  <span>
                    Masuk: <strong className="text-slate-900 font-bold">{todayAttendance?.time || successTime} WIB</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Pulang:{' '}
                    <strong className={todayAttendance?.waktuPulang ? 'text-emerald-700 font-bold' : 'text-amber-600 font-semibold italic'}>
                      {todayAttendance?.waktuPulang ? `${todayAttendance.waktuPulang} WIB` : 'Belum Scan Pulang'}
                    </strong>
                  </span>
                </div>
                {todayAttendance?.keterangan && (
                  <p className="text-[10px] text-slate-600 italic mt-0.5">
                    &quot;{todayAttendance.keterangan}&quot;
                  </p>
                )}
              </div>
            </div>

            <span
              className={`px-2.5 py-1 text-[10px] font-black rounded-lg uppercase tracking-wider flex-shrink-0 ${
                todayAttendance?.waktuPulang
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-emerald-700 border border-emerald-200'
              }`}
            >
              {todayAttendance?.waktuPulang ? 'SELESAI' : 'HADIR'}
            </span>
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
                Silakan scan QR di layar Admin atau ajukan izin jika berhalangan.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Tampilan Sukses Animasi */}
      {isSuccess && (
        <div className="bg-gradient-to-br from-indigo-600 to-blue-600 text-white rounded-3xl p-5 shadow-xl shadow-indigo-500/20 mb-4 text-center animate-fade-in">
          <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mx-auto mb-2 shadow-inner">
            <Sparkles className="w-6 h-6 text-emerald-300" />
          </div>
          <h3 className="text-base font-black leading-tight">
            {scanAction === 'PULANG' ? 'Presensi Pulang Berhasil!' : 'Presensi Masuk Berhasil!'}
          </h3>
          <p className="text-xs text-indigo-100 mt-1">
            Terima kasih, Bapak/Ibu <span className="font-bold">{user.nama}</span> ({roleLabel}).
          </p>
          <div className="mt-3 inline-block bg-white/15 backdrop-blur-sm px-3.5 py-1 rounded-full text-xs font-extrabold">
            {scanAction === 'PULANG' ? 'Jam Pulang' : 'Jam Masuk'}: {successTime} WIB
          </div>
        </div>
      )}

      {/* Tab Pilihan: Scan QR Layar vs Pengajuan Izin/Sakit */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm mb-4">
        <button
          type="button"
          onClick={() => setActiveMode('scan')}
          className={`flex-1 py-2.5 px-3 rounded-xl font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
            activeMode === 'scan'
              ? 'bg-[#0f172a] text-white shadow-md'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>Scan QR Mandiri</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMode('izin')}
          className={`flex-1 py-2.5 px-3 rounded-xl font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
            activeMode === 'izin'
              ? 'bg-[#0f172a] text-white shadow-md'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Ajukan Izin / Sakit</span>
        </button>
      </div>

      {/* MODE 1: SCAN KAMERA QR (DENGAN PILIHAN MASUK ATAU PULANG) */}
      {activeMode === 'scan' && (
        <div className="space-y-4 animate-fade-in">
          {/* PILIHAN OPSI BESAR & JELAS BIAR TIDAK BINGUNG */}
          <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm space-y-3">
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                Langkah 1: Pilih Aksi Presensi
              </span>
              <h3 className="text-xs font-black text-slate-900 mt-0.5">
                Pilih Jenis Presensi Yang Ingin Anda Lakukan:
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {/* KARTU 1: PRESENSI MASUK */}
              <button
                type="button"
                onClick={() => setScanAction('MASUK')}
                className={`p-3 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex flex-col justify-between relative ${
                  scanAction === 'MASUK'
                    ? 'bg-emerald-50/90 border-emerald-600 shadow-md shadow-emerald-600/15 ring-2 ring-emerald-500/20'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                      scanAction === 'MASUK'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    <LogIn className="w-4 h-4" />
                  </div>
                  {scanAction === 'MASUK' ? (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-600 text-white tracking-wider uppercase">
                      ✓ Aktif
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">Pilih</span>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-black text-slate-900 leading-tight">
                    Presensi Masuk
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                    Kedatangan pagi hari
                  </p>
                </div>

                {todayAttendance?.time ? (
                  <div className="mt-2 pt-2 border-t border-emerald-200/60 text-[10px] text-emerald-800 font-extrabold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 flex-shrink-0" />
                    <span>Masuk: {todayAttendance.time}</span>
                  </div>
                ) : (
                  <div className="mt-2 pt-2 border-t border-slate-200/60 text-[10px] text-slate-400 font-medium">
                    Belum presensi
                  </div>
                )}
              </button>

              {/* KARTU 2: PRESENSI PULANG */}
              <button
                type="button"
                onClick={() => setScanAction('PULANG')}
                className={`p-3 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer flex flex-col justify-between relative ${
                  scanAction === 'PULANG'
                    ? 'bg-amber-50/90 border-amber-600 shadow-md shadow-amber-600/15 ring-2 ring-amber-500/20'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                      scanAction === 'PULANG'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    <LogOut className="w-4 h-4" />
                  </div>
                  {scanAction === 'PULANG' ? (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-600 text-white tracking-wider uppercase">
                      ✓ Aktif
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">Pilih</span>
                  )}
                </div>

                <div>
                  <h4 className="text-xs font-black text-slate-900 leading-tight">
                    Presensi Pulang
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                    Kepulangan sore hari
                  </p>
                </div>

                {todayAttendance?.waktuPulang ? (
                  <div className="mt-2 pt-2 border-t border-amber-200/60 text-[10px] text-amber-900 font-extrabold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-amber-600 flex-shrink-0" />
                    <span>Pulang: {todayAttendance.waktuPulang}</span>
                  </div>
                ) : (
                  <div className="mt-2 pt-2 border-t border-slate-200/60 text-[10px] text-slate-400 font-medium">
                    Belum checkout
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* BANNER INDIKATOR MODE AKTIF */}
          <div
            className={`p-3 rounded-2xl border flex items-center gap-2.5 ${
              scanAction === 'MASUK'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <div
              className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 text-white ${
                scanAction === 'MASUK' ? 'bg-emerald-600' : 'bg-amber-600'
              }`}
            >
              {scanAction === 'MASUK' ? (
                <LogIn className="w-3.5 h-3.5" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
            </div>
            <div className="text-xs leading-tight">
              <span className="font-black block">
                {scanAction === 'MASUK'
                  ? 'Kamera Siap Mencatat: PRESENSI MASUK'
                  : 'Kamera Siap Mencatat: PRESENSI PULANG'}
              </span>
              <p className="text-[10px] opacity-80 mt-0.5">
                {scanAction === 'MASUK'
                  ? 'Arahkan kamera ke QR dinamis di layar Admin untuk mencatat jam datang.'
                  : 'Arahkan kamera ke QR dinamis di layar Admin untuk mencatat jam kepulangan.'}
              </p>
            </div>
          </div>

          <QrScannerModal
            onScanSuccess={handleScanSuccess}
            title={scanAction === 'PULANG' ? 'Scan Absen Pulang Guru & Staf' : 'Scan Presensi Masuk Guru & Staf'}
            helperText={
              scanAction === 'PULANG'
                ? '🟠 Mode Pulang Aktif — Arahkan kamera ke QR dinamis di layar Admin'
                : '🟢 Mode Masuk Aktif — Arahkan kamera ke QR dinamis di layar Admin'
            }
          />

          {/* Panduan Pemakaian */}
          <div className="bg-indigo-50/80 border border-indigo-100 rounded-2xl p-4 text-xs text-indigo-950 leading-relaxed space-y-1.5">
            <div className="flex items-center gap-1.5 font-extrabold text-indigo-900">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <span>Petunjuk Presensi Guru, Wali Kelas & Kepala Sekolah:</span>
            </div>
            <ul className="list-disc pl-4 space-y-1 text-indigo-800 text-[11px]">
              <li>Buka kamera dan arahkan ke layar QR dinamis Admin sekolah.</li>
              <li>QR Code diperbarui otomatis setiap 45 detik demi keaslian kehadiran.</li>
              <li>
                Jika sedang berhalangan hadir (tugas dinas/sakit), silakan pilih menu{' '}
                <button
                  type="button"
                  onClick={() => setActiveMode('izin')}
                  className="font-bold underline text-indigo-900 cursor-pointer"
                >
                  Ajukan Izin / Sakit
                </button>
                .
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* MODE 2: FORM PENGAJUAN IZIN / SAKIT */}
      {activeMode === 'izin' && (
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm animate-fade-in space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 leading-tight">
                Formulir Izin / Sakit Mandiri
              </h3>
              <p className="text-[11px] text-slate-500">
                Pendidik & Kepala Sekolah yang berhalangan hadir
              </p>
            </div>
          </div>

          <form onSubmit={handleIzinSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Jenis Keterangan
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setStatusIzin('IZIN')}
                  className={`py-2.5 px-3 rounded-xl font-black text-xs transition border cursor-pointer ${
                    statusIzin === 'IZIN'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Izin (Dinas / Cuti)
                </button>
                <button
                  type="button"
                  onClick={() => setStatusIzin('SAKIT')}
                  className={`py-2.5 px-3 rounded-xl font-black text-xs transition border cursor-pointer ${
                    statusIzin === 'SAKIT'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-500/20'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Sakit
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Alasan / Keterangan Rinci
              </label>
              <textarea
                rows={3}
                required
                value={alasanIzin}
                onChange={(e) => setAlasanIzin(e.target.value)}
                placeholder="Contoh: Mengikuti Rapat Dinas MGMP Kabupaten / Demam dan istirahat dokter"
                className="w-full p-3 rounded-xl border border-slate-200 focus:border-indigo-600 text-xs font-medium text-slate-900 outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingIzin}
              className="w-full py-3 bg-[#0f172a] hover:bg-slate-800 disabled:bg-slate-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmittingIzin ? 'Mengirim Data...' : 'Kirim Konfirmasi Presensi'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import {
  User,
  AttendanceSummary,
  AttendanceRecord,
  TeacherAttendanceRecord,
  TeacherAttendanceSummary,
} from '@/types';
import AttendanceGauge from '@/components/dashboard/AttendanceGauge';
import AttendanceChart from '@/components/dashboard/AttendanceChart';
import {
  Users,
  QrCode,
  Barcode,
  FileSpreadsheet,
  CheckCircle,
  Clock,
  AlertCircle,
  HelpCircle,
  Printer,
  ChevronRight,
  TrendingUp,
  UserCheck,
  Sparkles,
  Users2,
  Calendar,
  Activity,
  Award,
} from 'lucide-react';
import { formatTanggalIndo, getTodayDateString, getCurrentTimeString } from '@/lib/utils/helper';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [recentRecords, setRecentRecords] = useState<AttendanceRecord[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Status Presensi Guru Hari Ini
  const [teacherAttendance, setTeacherAttendance] = useState<{
    recorded: boolean;
    time?: string;
    status?: string;
  } | null>(null);

  // Transparansi Presensi (Guru, Wali Kelas, Kepala Sekolah)
  const [transparencyTab, setTransparencyTab] = useState<'guru' | 'siswa'>('guru');
  const [teacherSummary, setTeacherSummary] = useState<TeacherAttendanceSummary | null>(null);
  const [recentTeachers, setRecentTeachers] = useState<TeacherAttendanceRecord[]>([]);

  // Live Digital Clock & Auto-Reset Hari
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');
  const lastDateRef = useRef<string>(getTodayDateString());
  const [classSummaries, setClassSummaries] = useState<{
    k7?: AttendanceSummary;
    k8?: AttendanceSummary;
    k9?: AttendanceSummary;
  }>({});
  const [weeklyData, setWeeklyData] = useState<{ day: string; date: string; hadir: number; isToday: boolean }[]>([]);

  const loadAttendanceData = async (date: string, kelas?: string) => {
    try {
      const filterKelas = kelas === 'ALL' ? undefined : kelas;
      const [dataSummary, sum7, sum8, sum9, weekStats] = await Promise.all([
        dbRepository.getSummary(date, filterKelas),
        dbRepository.getSummary(date, '7'),
        dbRepository.getSummary(date, '8'),
        dbRepository.getSummary(date, '9'),
        dbRepository.getWeeklyAttendance(filterKelas),
      ]);
      setSummary(dataSummary);
      setClassSummaries({ k7: sum7, k8: sum8, k9: sum9 });
      setWeeklyData(weekStats);

      const records = await dbRepository.getAttendanceRecords({
        tanggal: date,
        kelas: filterKelas,
      });
      // Simpan aktivitas presensi hari ini
      setRecentRecords(records);

      // Ambil data transparansi presensi guru & staf
      const guruData = await dbRepository.getAllTeacherAttendance({ tanggal: date });
      const guruSum = await dbRepository.getTeacherSummary(date);
      setRecentTeachers(guruData);
      setTeacherSummary(guruSum);
    } catch (e) {
      console.error('Error loading attendance data:', e);
    }
  };

  useEffect(() => {
    // Update live clock setiap detik & cek pergantian hari otomatis (reset tengah malam 00:00:00 WIB)
    const updateTime = () => {
      const nowStr = getCurrentTimeString();
      setCurrentTimeStr(`${nowStr} WIB`);

      const currentDate = getTodayDateString();
      if (lastDateRef.current !== currentDate) {
        lastDateRef.current = currentDate;
        // Tanggal baru terdeteksi: reset statistik dan muat data hari baru
        loadAttendanceData(currentDate, selectedKelas);
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);

    // Auto-refresh saat tab atau aplikasi dibuka kembali di pagi hari (fokus browser)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const currentDate = getTodayDateString();
        lastDateRef.current = currentDate;
        loadAttendanceData(currentDate, selectedKelas);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, [selectedKelas]);

  useEffect(() => {
    async function initDashboard() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);

      const today = getTodayDateString();
      lastDateRef.current = today;

      // Cek status presensi guru jika bukan admin
      if (session.role !== 'admin') {
        const tAtt = await dbRepository.getTeacherTodayAttendance(session.id);
        setTeacherAttendance(tAtt);
      }

      // Load ringkasan presensi siswa
      let targetClass: string | undefined = undefined;
      if (session.role === 'wali_kelas') {
        targetClass = session.kelasWali;
        setSelectedKelas(session.kelasWali || 'ALL');
      }

      await loadAttendanceData(today, targetClass);
      setIsLoading(false);
    }

    initDashboard();
  }, [router]);

  const handleClassChange = async (kelas: string) => {
    setSelectedKelas(kelas);
    setIsLoading(true);
    await loadAttendanceData(getTodayDateString(), kelas);
    setIsLoading(false);
  };

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-14 h-14 rounded-3xl bg-blue-600 text-white font-black text-2xl flex items-center justify-center shadow-xl shadow-blue-500/20 animate-bounce mb-4">
          P
        </div>
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <h3 className="text-sm font-extrabold text-slate-800">Memuat Dashboard...</h3>
        <p className="text-xs text-slate-400 mt-1">Sistem Absensi SMP PGRI Japah</p>
      </div>
    );
  }

  const todayStr = formatTanggalIndo(getTodayDateString());
  const showFilter = user.role === 'admin' || user.role === 'kepala_sekolah';
  const showSiswaMenu = user.role === 'wali_kelas' || user.role === 'admin' || user.role === 'kepala_sekolah';
  const showCetakQr = false;

  return (
    <div className="py-4 px-4 max-w-md md:max-w-xl mx-auto animate-fade-in pb-32">
      {/* 1. HERO ROYAL NAVY CARD (Option B Header) */}
      <div className="bg-[#0f172a] rounded-3xl p-5 text-white shadow-xl shadow-slate-900/20 mb-4 border border-slate-800 relative overflow-hidden">
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-36 h-36 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* School Crest / User Avatar */}
            <div className="w-12 h-12 rounded-2xl bg-white/95 p-1 border border-amber-400/30 flex items-center justify-center shadow-md flex-shrink-0 overflow-hidden">
              {user.fotoUrl ? (
                <img
                  src={user.fotoUrl}
                  alt={user.nama}
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : (
                <img
                  src="/icons/logo.png"
                  alt="Logo SMP PGRI 1 Japah"
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            <div>
              <span className="text-[10px] font-black text-blue-300 uppercase tracking-widest block">
                SMP PGRI 1 JAPAH
              </span>
              <h1 className="text-base font-extrabold text-white leading-tight">
                {user.nama}
              </h1>
              <span className="inline-block mt-0.5 px-2 py-0.5 bg-white/10 rounded-md text-[10px] font-bold text-slate-300">
                {user.role === 'kepala_sekolah'
                  ? 'Kepala Sekolah'
                  : user.role === 'wali_kelas'
                  ? `Wali Kelas ${user.kelasWali}`
                  : user.role === 'admin'
                  ? 'Administrator'
                  : 'Guru Mata Pelajaran'}
              </span>
            </div>
          </div>

          {/* Live Digital Clock & Live Status Pill */}
          <div className="text-right">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black tracking-wider uppercase mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Status</span>
            </div>
            <div className="text-sm font-black text-white font-mono tracking-tight">
              {currentTimeStr || '08:00:00 WIB'}
            </div>
            <div className="text-[10px] text-slate-400 font-medium">{todayStr}</div>
          </div>
        </div>
      </div>

      {/* Filter Kelas (Khusus Admin / Kepala Sekolah) */}
      {showFilter && (
        <div className="mb-4 flex items-center justify-between bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-700 ml-1">Filter Kelas:</span>
          <div className="flex gap-1.5">
            {['ALL', '7', '8', '9'].map((k) => (
              <button
                key={k}
                onClick={() => handleClassChange(k)}
                className={`px-3 py-1 text-xs font-extrabold rounded-xl transition ${
                  selectedKelas === k
                    ? 'bg-[#0f172a] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {k === 'ALL' ? 'Semua' : `Kelas ${k}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. ATTENDANCE PROGRESS GAUGE (Semi-Circular Speedometer) */}
      <div className="mb-4">
        <AttendanceGauge summary={summary} />
      </div>

      {/* 2.1 ATTENDANCE ANALYTICS CHART */}
      {summary && (
        <AttendanceChart
          summary={summary}
          classSummaries={classSummaries}
          weeklyData={weeklyData}
        />
      )}

      {/* 3. STATUS PRESENSI GURU MANDIRI (Bagi Guru, Wali Kelas, & Kepala Sekolah) */}
      {user.role !== 'admin' && (
        <div className="mb-4 bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                teacherAttendance?.recorded
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                  : 'bg-amber-50 text-amber-600 border border-amber-200 animate-pulse'
              }`}
            >
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                Presensi Guru Hari Ini
              </span>
              <p className="text-xs font-extrabold text-slate-900">
                {teacherAttendance?.recorded
                  ? `Sudah Hadir (${teacherAttendance.time?.slice(0, 5)} WIB)`
                  : 'Belum Melakukan Presensi'}
              </p>
            </div>
          </div>

          <Link
            href="/scan-guru"
            className={`py-2 px-3.5 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition ${
              teacherAttendance?.recorded
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20'
            }`}
          >
            {teacherAttendance?.recorded ? 'Lihat QR' : 'Absen Sekarang'}
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* 4. BENTO ACTION GRID */}
      <div className="mb-4">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2.5 px-1">
          Menu & Akses Cepat
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Admin & Kepala Sekolah: Layar QR Presensi Guru */}
          {(user.role === 'admin' || user.role === 'kepala_sekolah') && (
            <Link
              href="/qr-guru"
              className="bg-white hover:bg-indigo-50/50 p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between transition group h-28"
            >
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-110 transition">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-900 block leading-tight">
                  Layar QR Presensi
                </span>
                <span className="text-[10px] text-indigo-600 font-bold">Pusat Absen Admin</span>
              </div>
            </Link>
          )}

          {/* Admin & Kepala Sekolah: Rekap Absen Guru (Posisi Baris Atas) */}
          {(user.role === 'admin' || user.role === 'kepala_sekolah') && (
            <Link
              href="/rekap-guru"
              className="bg-white hover:bg-teal-50/50 p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between transition group h-28"
            >
              <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-500/20 group-hover:scale-110 transition">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-900 block leading-tight">
                  Rekap Absen Guru
                </span>
                <span className="text-[10px] text-teal-600 font-bold">Laporan Kehadiran Guru</span>
              </div>
            </Link>
          )}

          {/* Kepala Sekolah, Guru & Wali Kelas: Absen Kamera Guru */}
          {(user.role === 'kepala_sekolah' || user.role === 'guru' || user.role === 'wali_kelas') && (
            <Link
              href="/scan-guru"
              className="bg-white hover:bg-emerald-50/50 p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between transition group h-28"
            >
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-110 transition">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-900 block leading-tight">
                  Absen Kamera Guru
                </span>
                <span className="text-[10px] text-emerald-600 font-bold">Presensi Mandiri</span>
              </div>
            </Link>
          )}

          {/* Action: Kelola Guru (Khusus Admin) */}
          {user.role === 'admin' && (
            <Link
              href="/guru"
              className="bg-white hover:bg-amber-50/50 p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between transition group h-28"
            >
              <div className="w-10 h-10 rounded-2xl bg-amber-600 text-white flex items-center justify-center shadow-md shadow-amber-500/20 group-hover:scale-110 transition">
                <Users2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-900 block leading-tight">
                  Kelola Guru
                </span>
                <span className="text-[10px] text-amber-600 font-bold">Data Pengguna</span>
              </div>
            </Link>
          )}

          {/* Action: Data Siswa (Jika ada akses) */}
          {showSiswaMenu && (
            <Link
              href="/siswa"
              className="bg-white hover:bg-emerald-50/50 p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between transition group h-28"
            >
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-110 transition">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-slate-900 block leading-tight">
                  Data Murid
                </span>
                <span className="text-[10px] text-emerald-600 font-bold">Kelola Siswa</span>
              </div>
            </Link>
          )}

          {/* Action: Rekapitulasi Data Siswa */}
          <Link
            href="/rekap"
            className="bg-white hover:bg-purple-50/50 p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between transition group h-28"
          >
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-500/20 group-hover:scale-110 transition">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-slate-900 block leading-tight">
                Rekap Presensi Siswa
              </span>
              <span className="text-[10px] text-purple-600 font-bold">Laporan & CSV Murid</span>
            </div>
          </Link>

          {/* Semua Role (Termasuk Admin): Scan QR Siswa */}
          <Link
            href="/scan"
            className="bg-white hover:bg-blue-50/50 p-4 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between transition group h-28"
          >
            <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-110 transition">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-slate-900 block leading-tight">
                Scan QR Siswa
              </span>
              <span className="text-[10px] text-blue-600 font-bold">Presensi Cepat</span>
            </div>
          </Link>
        </div>
      </div>

      {/* 5. PAPAN TRANSPARANSI PRESENSI SEKOLAH (Tersedia untuk Semua Role Termasuk Admin) */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm mb-4 animate-fade-in">
        <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Papan Transparansi Presensi
            </h3>
          </div>
          <Link
            href={transparencyTab === 'guru' ? '/rekap-guru' : '/rekap'}
            className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
          >
            Buka Rekap
            <ChevronRight className="w-3 h-3" />
          </Link>
        </div>

          {/* Toggle Tab Transparansi: Rekan Guru & Staf vs Presensi Siswa */}
          <div className="flex bg-slate-100 p-1 rounded-2xl mb-3.5 gap-1">
            <button
              type="button"
              onClick={() => setTransparencyTab('guru')}
              className={`flex-1 py-2 px-2 rounded-xl font-black text-xs transition flex items-center justify-center gap-1.5 cursor-pointer ${
                transparencyTab === 'guru'
                  ? 'bg-white text-indigo-950 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
              <span className="truncate">Guru & Staf</span>
            </button>

            <button
              type="button"
              onClick={() => setTransparencyTab('siswa')}
              className={`flex-1 py-2 px-2 rounded-xl font-black text-xs transition flex items-center justify-center gap-1.5 cursor-pointer ${
                transparencyTab === 'siswa'
                  ? 'bg-white text-indigo-950 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
              <span className="truncate">Kehadiran Siswa</span>
            </button>
          </div>

          {/* Konten Tab 1: Transparansi Guru & Staf */}
          {transparencyTab === 'guru' && (
            <div className="space-y-3">
              {/* Stat Chips Guru */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                  <span className="text-[10px] font-bold text-emerald-700 block">Hadir</span>
                  <span className="text-sm font-black text-emerald-900">
                    {teacherSummary?.totalHadir || 0}
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-blue-50 border border-blue-100">
                  <span className="text-[10px] font-bold text-blue-700 block">Izin</span>
                  <span className="text-sm font-black text-blue-900">
                    {teacherSummary?.totalIzin || 0}
                  </span>
                </div>
                <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-100">
                  <span className="text-[10px] font-bold text-amber-700 block">Sakit</span>
                  <span className="text-sm font-black text-amber-900">
                    {teacherSummary?.totalSakit || 0}
                  </span>
                </div>
              </div>

              {/* Daftar Presensi Rekan Guru Hari Ini */}
              {recentTeachers.length === 0 ? (
                <div className="text-center py-4 text-xs font-semibold text-slate-400">
                  Belum ada presensi guru & staf tercatat hari ini.
                </div>
              ) : (
                <div className="space-y-2">
                  {recentTeachers.slice(0, 6).map((teacher) => (
                    <div
                      key={teacher.id || teacher.userId}
                      className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-100/90 gap-2 hover:bg-slate-100/60 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center flex-shrink-0">
                          {teacher.nama.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-black text-slate-900 leading-tight truncate" title={teacher.nama}>
                            {teacher.nama}
                          </h4>
                          <span className="text-[10px] text-slate-500 font-medium block truncate mt-0.5">
                            {teacher.role === 'kepala_sekolah'
                              ? 'Kepala Sekolah'
                              : teacher.role === 'wali_kelas'
                              ? 'Wali Kelas'
                              : 'Guru Mapel'}
                            {teacher.keterangan ? ` • "${teacher.keterangan}"` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider whitespace-nowrap ${
                            teacher.status === 'HADIR'
                              ? 'bg-emerald-100 text-emerald-800'
                              : teacher.status === 'IZIN'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {teacher.status}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-slate-600 bg-white px-1.5 py-0.5 rounded-md border border-slate-200/80 shadow-xs whitespace-nowrap">
                          {teacher.waktu?.slice(0, 5)} WIB
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Konten Tab 2: Transparansi Siswa */}
          {transparencyTab === 'siswa' && (
            <div className="space-y-3">
              {/* Stat Chips Siswa */}
              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="p-2 rounded-2xl bg-emerald-50 border border-emerald-100">
                  <span className="text-[9px] font-bold text-emerald-700 block">Hadir</span>
                  <span className="text-xs font-black text-emerald-900">
                    {summary?.totalHadir || 0}
                  </span>
                </div>
                <div className="p-2 rounded-2xl bg-blue-50 border border-blue-100">
                  <span className="text-[9px] font-bold text-blue-700 block">Izin</span>
                  <span className="text-xs font-black text-blue-900">
                    {summary?.totalIzin || 0}
                  </span>
                </div>
                <div className="p-2 rounded-2xl bg-amber-50 border border-amber-100">
                  <span className="text-[9px] font-bold text-amber-700 block">Sakit</span>
                  <span className="text-xs font-black text-amber-900">
                    {summary?.totalSakit || 0}
                  </span>
                </div>
                <div className="p-2 rounded-2xl bg-rose-50 border border-rose-100">
                  <span className="text-[9px] font-bold text-rose-700 block">Alpa</span>
                  <span className="text-xs font-black text-rose-900">
                    {summary?.totalAlpa || 0}
                  </span>
                </div>
              </div>

              {/* Daftar Presensi Siswa Hari Ini */}
              {recentRecords.length === 0 ? (
                <div className="text-center py-4 text-xs font-semibold text-slate-400">
                  Belum ada presensi siswa tercatat hari ini.
                </div>
              ) : (
                <div className="space-y-2">
                  {recentRecords.slice(0, 6).map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-100/90 gap-2 hover:bg-slate-100/60 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 font-black text-xs flex items-center justify-center flex-shrink-0">
                          {record.nama.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-black text-slate-900 leading-tight truncate" title={record.nama}>
                            {record.nama}
                          </h4>
                          <span className="text-[10px] text-slate-500 font-medium block truncate mt-0.5">
                            Kelas {record.kelas} • NISN: {record.nisn}
                            {record.keterangan ? ` • "${record.keterangan}"` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider whitespace-nowrap ${
                            record.status === 'HADIR'
                              ? 'bg-emerald-100 text-emerald-800'
                              : record.status === 'IZIN'
                              ? 'bg-blue-100 text-blue-800'
                              : record.status === 'SAKIT'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {record.status}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-slate-600 bg-white px-1.5 py-0.5 rounded-md border border-slate-200/80 shadow-xs whitespace-nowrap">
                          {record.waktu?.slice(0, 5)} WIB
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Catatan Transparansi Murid */}
              <div className="p-3 bg-blue-50/60 border border-blue-100/80 rounded-2xl text-[11px] text-blue-950 font-medium flex items-center justify-between">
                <span>
                  Kehadiran Siswa Hari Ini:{' '}
                  <strong className="text-blue-700 font-extrabold">{summary?.persentaseKehadiran || 0}% ({summary?.totalHadir || 0}/{summary?.totalSiswa || 0})</strong>
                </span>
                <Link href="/rekap" className="font-extrabold text-blue-600 hover:underline">
                  Lihat Semua Rekap →
                </Link>
              </div>
            </div>
          )}
        </div>

      {/* 6. LIVE STUDENT CHECK-IN FEED (Option B Live List) */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm mb-4">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Live Student Check-in
            </h3>
          </div>
          <Link
            href="/rekap"
            className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-0.5"
          >
            Lihat Semua
            <ChevronRight className="w-3 h-3" />
          </Link>
        </div>

        {recentRecords.length === 0 ? (
          <div className="text-center py-6">
            <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-600">Belum ada aktivitas presensi hari ini</p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Gunakan menu Scan QR Siswa untuk mencatat kehadiran.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentRecords.map((record) => (
              <div
                key={record.id}
                className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100/60 transition gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 font-black text-xs flex items-center justify-center border border-blue-200 flex-shrink-0">
                    {record.nama.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-extrabold text-slate-900 leading-tight truncate" title={record.nama}>
                      {record.nama}
                    </h4>
                    <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5">
                      Kelas {record.kelas} • Dicatat: {record.recordedBy}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      record.status === 'HADIR'
                        ? 'bg-emerald-500'
                        : record.status === 'IZIN'
                        ? 'bg-amber-400'
                        : record.status === 'SAKIT'
                        ? 'bg-orange-500'
                        : 'bg-rose-500'
                    }`}
                  />
                  <span className="text-[11px] font-mono font-bold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200/80 shadow-xs whitespace-nowrap">
                    {record.waktu.slice(0, 5)} WIB
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. TODAY'S OVERVIEW CARDS (Bottom Widgets) */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 block mb-1">
            Total Siswa Terdaftar
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-900">
              {summary?.totalSiswa || 0}
            </span>
            <Users className="w-5 h-5 text-slate-300" />
          </div>
          <span className="text-[10px] text-slate-400 font-medium">Semua kelas</span>
        </div>

        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 block mb-1">
            Siswa Hadir Hari Ini
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1e3a8a]">
              {summary?.totalHadir || 0}
            </span>
            <CheckCircle className="w-5 h-5 text-blue-500" />
          </div>
          <span className="text-[10px] text-emerald-600 font-bold">
            {summary?.persentaseKehadiran || 0}% Kehadiran
          </span>
        </div>
      </div>
    </div>
  );
}

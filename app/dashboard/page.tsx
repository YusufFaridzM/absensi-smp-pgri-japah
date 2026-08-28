'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User, AttendanceSummary, AttendanceRecord } from '@/types';
import Header from '@/components/layout/Header';
import {
  Users,
  QrCode,
  FileSpreadsheet,
  CheckCircle,
  Clock,
  AlertCircle,
  HelpCircle,
  Printer,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { formatTanggalIndo, getTodayDateString } from '@/lib/utils/helper';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [recentRecords, setRecentRecords] = useState<AttendanceRecord[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<string>('ALL');

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);

      if (session.role === 'wali_kelas' && session.kelasWali) {
        setSelectedKelas(session.kelasWali);
        loadDashboardData(session.kelasWali);
      } else {
        loadDashboardData('ALL');
      }
    }
    
    loadSession();
  }, [router]);

  const loadDashboardData = async (kelas: string) => {
    const today = getTodayDateString();
    const dataSummary = await dbRepository.getSummary(today, kelas);
    const records = await dbRepository.getAttendanceRecords({
      tanggal: today,
      kelas: kelas,
    });
    setSummary(dataSummary);
    setRecentRecords(records.slice(0, 5));
  };

  const handleClassChange = (newKelas: string) => {
    setSelectedKelas(newKelas);
    loadDashboardData(newKelas);
  };

  if (!user) return null;

  const showFilter = user.role === 'admin' || user.role === 'kepala_sekolah';
  const showSiswaMenu = user.role !== 'guru';
  const showCetakQr = user.role === 'admin' || user.role === 'wali_kelas';
  
  let subtitle = '';
  if (user.role === 'kepala_sekolah') subtitle = 'Dashboard Kepala Sekolah';
  else if (user.role === 'admin') subtitle = 'Dashboard Admin';
  else if (user.role === 'guru') subtitle = 'Dashboard Guru';
  else subtitle = `Wali Kelas ${user.kelasWali || ''}`;

  const todayStr = formatTanggalIndo(getTodayDateString());

  return (
    <div className="py-4 px-4 max-w-md md:max-w-2xl mx-auto animate-fade-in">
      <Header
        user={user}
        title="SMP PGRI Japah"
        subtitle={subtitle}
      />

      {/* Filter Kelas untuk Admin, Kepala Sekolah & Developer */}
      {showFilter && (
        <div className="mb-4 flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-700">Filter Monitoring:</span>
          <div className="flex gap-1.5">
            {['ALL', '7', '8', '9'].map((k) => (
              <button
                key={k}
                onClick={() => handleClassChange(k)}
                className={`px-3 py-1 text-xs font-bold rounded-xl transition ${
                  selectedKelas === k
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {k === 'ALL' ? 'Semua' : `Kelas ${k}`}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Stats Card */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-5 text-white shadow-xl shadow-blue-500/20 mb-5 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-blue-100 font-semibold uppercase tracking-wider">
                Presensi Hari Ini
              </p>
              <h2 className="text-lg font-black mt-0.5">{todayStr}</h2>
            </div>
            <div className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{summary?.persentaseKehadiran || 0}% Hadir</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 mt-5">
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-2.5 text-center">
              <span className="text-xs text-blue-100 block font-semibold">Hadir</span>
              <span className="text-lg font-black mt-1 block text-emerald-300">
                {summary?.totalHadir || 0}
              </span>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-2.5 text-center">
              <span className="text-xs text-blue-100 block font-semibold">Izin</span>
              <span className="text-lg font-black mt-1 block text-blue-200">
                {summary?.totalIzin || 0}
              </span>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-2.5 text-center">
              <span className="text-xs text-blue-100 block font-semibold">Sakit</span>
              <span className="text-lg font-black mt-1 block text-amber-300">
                {summary?.totalSakit || 0}
              </span>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-2.5 text-center">
              <span className="text-xs text-blue-100 block font-semibold">Alpa</span>
              <span className="text-lg font-black mt-1 block text-rose-300">
                {summary?.totalAlpa || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Shortcut Buttons */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Link
          href="/scan"
          className="bg-white hover:bg-blue-50/50 p-4 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col items-center text-center transition group"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mb-2 shadow-md shadow-blue-500/20 group-hover:scale-110 transition">
            <QrCode className="w-6 h-6" />
          </div>
          <span className="text-xs font-bold text-slate-800">Scan QR</span>
          <span className="text-[10px] text-slate-400">Presensi Siswa</span>
        </Link>

        {showSiswaMenu && (
          <Link
            href="/siswa"
            className="bg-white hover:bg-emerald-50/50 p-4 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col items-center text-center transition group"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mb-2 shadow-md shadow-emerald-500/20 group-hover:scale-110 transition">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-slate-800">Data Murid</span>
            <span className="text-[10px] text-slate-400">Kelola Siswa</span>
          </Link>
        )}

        {showCetakQr && (
          <Link
            href="/cetak-qr"
            className="bg-white hover:bg-purple-50/50 p-4 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col items-center text-center transition group"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center mb-2 shadow-md shadow-purple-500/20 group-hover:scale-110 transition">
              <Printer className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-slate-800">Cetak QR</span>
            <span className="text-[10px] text-slate-400">Format A4</span>
          </Link>
        )}
      </div>

      {/* Live Feed Presensi Terkini */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="font-extrabold text-sm text-slate-900">
            Aktivitas Presensi Terkini
          </h3>
          <Link
            href="/rekap"
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            Lihat Semua
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentRecords.length === 0 ? (
          <div className="bg-white rounded-3xl p-6 text-center border border-slate-200 shadow-sm">
            <p className="text-xs font-semibold text-slate-400">
              Belum ada presensi yang tercatat hari ini.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentRecords.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-sm flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-700">
                    {item.kelas}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs text-slate-900 leading-tight">
                      {item.nama}
                    </h4>
                    <p className="text-[11px] text-slate-500">Pukul {item.waktu}</p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    item.status === 'HADIR'
                      ? 'bg-emerald-50 text-emerald-700'
                      : item.status === 'IZIN'
                      ? 'bg-blue-50 text-blue-700'
                      : item.status === 'SAKIT'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

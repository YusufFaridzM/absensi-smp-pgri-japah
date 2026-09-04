'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User, TeacherAttendanceRecord, TeacherAttendanceSummary } from '@/types';
import Header from '@/components/layout/Header';
import { getTodayDateString, formatTanggalIndo } from '@/lib/utils/helper';
import {
  Filter,
  Search,
  Download,
  UserCheck,
  Users,
  ChevronRight,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

export default function RekapGuruPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  // Data Guru
  const [teacherRecords, setTeacherRecords] = useState<TeacherAttendanceRecord[]>([]);
  const [teacherSummary, setTeacherSummary] = useState<TeacherAttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters
  const [tanggal, setTanggal] = useState<string>(getTodayDateString());
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);
      await loadTeacherData(getTodayDateString(), 'ALL', '');
    }
    loadSession();
  }, [router]);

  const loadTeacherData = async (tgl: string, stat: string, search: string) => {
    setIsLoading(true);
    try {
      const guruData = await dbRepository.getAllTeacherAttendance({
        tanggal: tgl,
        status: stat,
        search: search,
      });
      const guruSum = await dbRepository.getTeacherSummary(tgl);
      setTeacherRecords(guruData);
      setTeacherSummary(guruSum);
    } catch (err) {
      console.error('Gagal memuat rekap guru:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCsvGuru = () => {
    if (teacherRecords.length === 0) {
      alert('Tidak ada data presensi guru untuk diekspor.');
      return;
    }

    const headers = [
      'No',
      'Tanggal',
      'Jam Masuk',
      'Nama Guru / Staf',
      'NIP / Username',
      'Jabatan / Role',
      'Status',
      'Keterangan',
    ];
    const rows = teacherRecords.map((r, i) => [
      i + 1,
      r.tanggal,
      r.waktu,
      `"${r.nama}"`,
      `'${r.username}`,
      r.role,
      r.status,
      `"${r.keterangan || '-'}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Rekap_Presensi_Guru_SMP_PGRI_Japah_${tanggal}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Rekap Presensi Guru...</p>
      </div>
    );
  }

  return (
    <div className="py-4 px-4 max-w-md md:max-w-2xl mx-auto animate-fade-in pb-24">
      <Header
        user={user}
        title="Rekap Presensi Guru"
        subtitle="Laporan & Riwayat Kehadiran Pendidik & Staf"
      />

      {/* Navigasi Cepat: Rekap Guru & Rekap Siswa */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-sm mb-4">
        <button
          type="button"
          className="flex-1 py-2.5 px-3 rounded-xl font-black text-xs transition flex items-center justify-center gap-2 cursor-default bg-[#0f172a] text-white shadow-md"
        >
          <UserCheck className="w-4 h-4 text-teal-400" />
          <span>Presensi Guru & Staf</span>
          {teacherRecords.length > 0 && (
            <span className="text-[10px] px-1.5 py-0.2 rounded-full font-bold bg-white/20 text-white">
              {teacherRecords.length}
            </span>
          )}
        </button>

        <Link
          href="/rekap"
          className="flex-1 py-2.5 px-3 rounded-xl font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer text-slate-500 hover:text-slate-800"
        >
          <Users className="w-4 h-4" />
          <span>Beralih ke Rekap Siswa</span>
        </Link>
      </div>

      {/* Filter Box */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm mb-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-teal-600" />
            Filter Presensi Guru & Staf
          </span>
          <button
            onClick={handleExportCsvGuru}
            className="text-xs font-bold text-teal-700 hover:text-teal-800 flex items-center gap-1 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-3 py-1.5 rounded-xl transition cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV Guru
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Tanggal Presensi
            </label>
            <input
              type="date"
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                loadTeacherData(e.target.value, selectedStatus, searchQuery);
              }}
              className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Status Kehadiran
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                loadTeacherData(tanggal, e.target.value, searchQuery);
              }}
              className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
            >
              <option value="ALL">Semua Status Kehadiran</option>
              <option value="HADIR">Hadir</option>
              <option value="IZIN">Izin</option>
              <option value="SAKIT">Sakit</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-600 mb-1">
            Cari Nama Guru / NIP
          </label>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                loadTeacherData(tanggal, selectedStatus, e.target.value);
              }}
              placeholder="Ketik nama guru, NIP, atau mata pelajaran..."
              className="w-full h-11 pl-9 pr-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-4" />
          </div>
        </div>
      </div>

      {/* SUMMARY STATS GURU */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-2.5 text-center">
          <span className="text-[10px] font-bold text-emerald-800 uppercase block">Hadir</span>
          <span className="text-base font-black text-emerald-700">
            {teacherSummary?.totalHadir || 0}
          </span>
        </div>
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-2.5 text-center">
          <span className="text-[10px] font-bold text-blue-800 uppercase block">Izin</span>
          <span className="text-base font-black text-blue-700">
            {teacherSummary?.totalIzin || 0}
          </span>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-2.5 text-center">
          <span className="text-[10px] font-bold text-amber-800 uppercase block">Sakit</span>
          <span className="text-base font-black text-amber-700">
            {teacherSummary?.totalSakit || 0}
          </span>
        </div>
        <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-2.5 text-center">
          <span className="text-[10px] font-bold text-indigo-800 uppercase block">Total</span>
          <span className="text-base font-black text-indigo-700">
            {teacherSummary?.totalGuru || 0}
          </span>
        </div>
      </div>

      {/* TABLE / LIST CONTENT */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-3 px-1">
          <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-teal-600" />
            <span>Hasil Presensi Guru ({teacherRecords.length} Guru)</span>
          </h3>
          <span className="text-xs font-semibold text-slate-400">
            {formatTanggalIndo(tanggal)}
          </span>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
            <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-600">Memuat data presensi...</p>
          </div>
        ) : teacherRecords.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-3">
              <UserCheck className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-slate-700 mb-1">
              Belum ada presensi guru pada tanggal ini
            </p>
            <p className="text-[11px] text-slate-400">
              Data akan otomatis tercatat saat guru memindai QR Code di layar Kepala Sekolah atau mengisi izin/sakit.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="divide-y divide-slate-100">
              {teacherRecords.map((item, index) => (
                <div
                  key={item.id || index}
                  className="p-4 flex items-center justify-between hover:bg-slate-50/80 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center font-black text-xs flex-shrink-0">
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-900 leading-tight">
                        {item.nama}
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                        <span className="font-semibold text-slate-700">
                          {item.role === 'kepala_sekolah'
                            ? 'Kepala Sekolah'
                            : item.role === 'wali_kelas'
                            ? 'Wali Kelas'
                            : 'Guru Mapel'}
                        </span>
                        {item.username ? ` • NIP/ID: ${item.username}` : ''} • Pukul{' '}
                        <span className="font-bold text-slate-800">
                          {item.waktu?.slice(0, 5)} WIB
                        </span>
                      </p>
                      {item.keterangan && (
                        <p className="text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md inline-block mt-1 italic">
                          &quot;{item.keterangan}&quot;
                        </p>
                      )}
                    </div>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      item.status === 'HADIR'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                        : item.status === 'IZIN'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                        : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User, AttendanceRecord, AttendanceSummary } from '@/types';
import Header from '@/components/layout/Header';
import AttendanceTable from '@/components/attendance/AttendanceTable';
import { getTodayDateString, formatTanggalIndo } from '@/lib/utils/helper';
import { Calendar, Filter, FileText, Search, Download } from 'lucide-react';

export default function RekapPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);

  // Filters
  const [tanggal, setTanggal] = useState<string>(getTodayDateString());
  const [selectedKelas, setSelectedKelas] = useState<string>('ALL');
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

      const initialKelas =
        session.role === 'wali_kelas' && session.kelasWali ? session.kelasWali : 'ALL';
      setSelectedKelas(initialKelas);
      loadRekapData(getTodayDateString(), initialKelas, 'ALL', '');
    }
    loadSession();
  }, [router]);

  const loadRekapData = async (
    tgl: string,
    kelas: string,
    stat: string,
    search: string
  ) => {
    const data = await dbRepository.getAttendanceRecords({
      tanggal: tgl,
      kelas: kelas,
      status: stat,
      search: search,
    });
    const sum = await dbRepository.getSummary(tgl, kelas);
    setRecords(data);
    setSummary(sum);
  };

  const handleFilterApply = () => {
    loadRekapData(tanggal, selectedKelas, selectedStatus, searchQuery);
  };

  const handleExportCsv = () => {
    if (records.length === 0) {
      alert('Tidak ada data presensi untuk diekspor.');
      return;
    }

    const headers = ['No', 'Tanggal', 'Waktu', 'NISN', 'Nama Siswa', 'Kelas', 'Status', 'Keterangan', 'Dicatat Oleh'];
    const rows = records.map((r, i) => [
      i + 1,
      r.tanggal,
      r.waktu,
      `'${r.nisn}`,
      `"${r.nama}"`,
      r.kelas,
      r.status,
      `"${r.keterangan || '-'}"`,
      `"${r.recordedBy}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Rekap_Absensi_SMP_PGRI_Japah_${tanggal}_Kelas_${selectedKelas}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!user) return null;

  return (
    <div className="py-4 px-4 max-w-md md:max-w-2xl mx-auto animate-fade-in">
      <Header
        user={user}
        title="Rekapitulasi Presensi"
        subtitle="Laporan & Riwayat Absensi Siswa"
      />

      {/* Filter Box */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm mb-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-blue-600" />
            Filter Data Presensi
          </span>
          <button
            onClick={handleExportCsv}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-xl transition"
          >
            <Download className="w-3.5 h-3.5" />
            Ekspor CSV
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
                loadRekapData(e.target.value, selectedKelas, selectedStatus, searchQuery);
              }}
              className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Kelas</label>
            <select
              value={selectedKelas}
              onChange={(e) => {
                setSelectedKelas(e.target.value);
                loadRekapData(tanggal, e.target.value, selectedStatus, searchQuery);
              }}
              className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
            >
              <option value="ALL">Semua Kelas (7, 8, 9)</option>
              <option value="7">Kelas 7</option>
              <option value="8">Kelas 8</option>
              <option value="9">Kelas 9</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                loadRekapData(tanggal, selectedKelas, e.target.value, searchQuery);
              }}
              className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="HADIR">Hadir</option>
              <option value="IZIN">Izin</option>
              <option value="SAKIT">Sakit</option>
              <option value="ALPA">Alpa</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Cari Nama Siswa
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  loadRekapData(tanggal, selectedKelas, selectedStatus, e.target.value);
                }}
                placeholder="Ketik nama..."
                className="w-full h-11 pl-9 pr-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Mini Bar */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-2.5 text-center">
          <span className="text-[10px] font-bold text-emerald-800 uppercase block">Hadir</span>
          <span className="text-base font-black text-emerald-700">{summary?.totalHadir || 0}</span>
        </div>
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-2.5 text-center">
          <span className="text-[10px] font-bold text-blue-800 uppercase block">Izin</span>
          <span className="text-base font-black text-blue-700">{summary?.totalIzin || 0}</span>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-2.5 text-center">
          <span className="text-[10px] font-bold text-amber-800 uppercase block">Sakit</span>
          <span className="text-base font-black text-amber-700">{summary?.totalSakit || 0}</span>
        </div>
        <div className="bg-rose-50 border border-rose-100 rounded-2xl p-2.5 text-center">
          <span className="text-[10px] font-bold text-rose-800 uppercase block">Alpa</span>
          <span className="text-base font-black text-rose-700">{summary?.totalAlpa || 0}</span>
        </div>
      </div>

      {/* Table Records */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-3 px-1">
          <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
            Hasil Presensi ({records.length} Catatan)
          </h3>
          <span className="text-xs font-semibold text-slate-400">
            {formatTanggalIndo(tanggal)}
          </span>
        </div>

        <AttendanceTable records={records} />
      </div>
    </div>
  );
}

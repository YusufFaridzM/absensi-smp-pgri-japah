'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User, TeacherAttendanceRecord, TeacherAttendanceSummary } from '@/types';
import Header from '@/components/layout/Header';
import {
  getTodayDateString,
  getCurrentMonthString,
  formatTanggalIndo,
  formatBulanIndo,
} from '@/lib/utils/helper';
import {
  exportRekapGuruToExcel,
  downloadCsvWithBom,
  TeacherAggregation,
} from '@/lib/utils/exportHelper';
import {
  Filter,
  Search,
  Download,
  UserCheck,
  Users,
  FileSpreadsheet,
  BarChart3,
  ListOrdered,
  CalendarDays,
} from 'lucide-react';

export default function RekapGuruPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  // Periode Mode: 'bulanan' (default) atau 'harian'
  const [periodeMode, setPeriodeMode] = useState<'bulanan' | 'harian'>('bulanan');
  const [bulan, setBulan] = useState<string>(getCurrentMonthString());
  const [tanggal, setTanggal] = useState<string>(getTodayDateString());

  // View Mode: 'rekap' (agregasi guru) vs 'detail' (log harian)
  const [viewMode, setViewMode] = useState<'rekap' | 'detail'>('rekap');

  // Master Guru & Staf
  const [allGuruList, setAllGuruList] = useState<User[]>([]);

  // Data Presensi Guru
  const [teacherRecords, setTeacherRecords] = useState<TeacherAttendanceRecord[]>([]);
  const [teacherSummary, setTeacherSummary] = useState<TeacherAttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters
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

      try {
        const teachers = await dbRepository.getAllUsers({ role: 'ALL' });
        setAllGuruList(teachers);
      } catch (err) {
        console.error('Error loading users:', err);
      }

      await loadTeacherData('bulanan', getCurrentMonthString(), getTodayDateString(), 'ALL', '');
    }
    loadSession();
  }, [router]);

  const loadTeacherData = async (
    mode: 'bulanan' | 'harian',
    bln: string,
    tgl: string,
    stat: string,
    search: string
  ) => {
    setIsLoading(true);
    try {
      const filter = mode === 'bulanan'
        ? { bulan: bln, status: stat, search }
        : { tanggal: tgl, status: stat, search };

      const summaryFilter = mode === 'bulanan'
        ? { bulan: bln }
        : { tanggal: tgl };

      const guruData = await dbRepository.getAllTeacherAttendance(filter);
      const guruSum = await dbRepository.getTeacherSummary(summaryFilter);
      setTeacherRecords(guruData);
      setTeacherSummary(guruSum);
    } catch (err) {
      console.error('Gagal memuat rekap guru:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Agregasi Bulanan Guru & Staf
  const teacherAggregations: TeacherAggregation[] = useMemo(() => {
    const map = new Map<string, TeacherAggregation>();

    allGuruList.forEach((g) => {
      map.set(g.id, {
        userId: g.id,
        nama: g.nama,
        username: g.username,
        role: g.role,
        hadir: 0,
        izin: 0,
        sakit: 0,
        totalHadir: 0,
        totalPresensi: 0,
        persentase: 0,
      });
    });

    teacherRecords.forEach((r) => {
      let item = map.get(r.userId);
      if (!item) {
        item = {
          userId: r.userId,
          nama: r.nama,
          username: r.username,
          role: r.role,
          hadir: 0,
          izin: 0,
          sakit: 0,
          totalHadir: 0,
          totalPresensi: 0,
          persentase: 0,
        };
        map.set(r.userId, item);
      }

      if (r.status === 'HADIR') item.hadir++;
      else if (r.status === 'IZIN') item.izin++;
      else if (r.status === 'SAKIT') item.sakit++;
    });

    const result: TeacherAggregation[] = Array.from(map.values()).map((t) => {
      const total = t.hadir + t.izin + t.sakit;
      const persentase = total > 0 ? Math.round((t.hadir / total) * 100) : 0;
      return {
        ...t,
        totalHadir: t.hadir,
        totalPresensi: total,
        persentase,
      };
    });

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return result.filter(
        (t) => t.nama.toLowerCase().includes(q) || t.username.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => a.nama.localeCompare(b.nama));
  }, [allGuruList, teacherRecords, searchQuery]);

  // Handler Ekspor Excel Resmi (.xlsx)
  const handleExportExcelGuru = () => {
    if (teacherRecords.length === 0 && teacherAggregations.length === 0) {
      alert('Tidak ada data presensi guru untuk diekspor.');
      return;
    }

    const isMonthly = periodeMode === 'bulanan';
    const periodeLabel = isMonthly ? formatBulanIndo(bulan) : formatTanggalIndo(tanggal);

    exportRekapGuruToExcel({
      records: teacherRecords,
      aggregations: teacherAggregations,
      periodeLabel,
      isMonthly,
    });
  };

  // Handler Ekspor CSV dengan BOM & Titik Koma (;)
  const handleExportCsvGuru = () => {
    if (teacherRecords.length === 0 && teacherAggregations.length === 0) {
      alert('Tidak ada data presensi guru untuk diekspor.');
      return;
    }

    const isMonthly = periodeMode === 'bulanan';
    const periodeLabel = isMonthly ? bulan : tanggal;
    const filename = `Rekap_Presensi_Guru_${periodeLabel}.csv`;

    if (isMonthly) {
      const headers = [
        'No',
        'Nama Guru / Staf',
        'NIP / Username',
        'Jabatan / Peran',
        'Hadir (H)',
        'Izin (I)',
        'Sakit (S)',
        'Total Hadir',
        'Persentase Kehadiran (%)',
      ];
      const rows = teacherAggregations.map((t, i) => [
        i + 1,
        t.nama,
        t.username,
        t.role,
        t.hadir,
        t.izin,
        t.sakit,
        t.hadir,
        `${t.persentase}%`,
      ]);
      downloadCsvWithBom(filename, headers, rows);
    } else {
      const headers = [
        'No',
        'Tanggal',
        'Jam Masuk',
        'Nama Guru / Staf',
        'NIP / Username',
        'Jabatan / Peran',
        'Status',
        'Keterangan',
      ];
      const rows = teacherRecords.map((r, i) => [
        i + 1,
        r.tanggal,
        r.waktu,
        r.nama,
        r.username,
        r.role,
        r.status,
        r.keterangan || '-',
      ]);
      downloadCsvWithBom(filename, headers, rows);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-6 h-6 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Rekap Presensi Guru...</p>
      </div>
    );
  }

  const isMonthly = periodeMode === 'bulanan';
  const periodeText = isMonthly ? formatBulanIndo(bulan) : formatTanggalIndo(tanggal);

  return (
    <div className="py-4 px-4 max-w-md md:max-w-3xl mx-auto animate-fade-in pb-24">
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
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm mb-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-teal-600" />
            <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
              Filter Guru & Staf • {periodeText}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportExcelGuru}
              className="text-xs font-extrabold text-white flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-xl transition shadow-sm cursor-pointer"
              title="Unduh file Excel (.xlsx) rapi dan terbagi per kolom"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Ekspor Excel</span>
            </button>

            <button
              onClick={handleExportCsvGuru}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-2.5 py-2 rounded-xl transition cursor-pointer"
              title="Unduh file CSV dengan pemisah titik koma"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Switcher Mode Periode: Bulanan vs Harian */}
        <div className="flex items-center gap-2 p-1 bg-slate-100/90 rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => {
              setPeriodeMode('bulanan');
              loadTeacherData('bulanan', bulan, tanggal, selectedStatus, searchQuery);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
              periodeMode === 'bulanan'
                ? 'bg-white text-teal-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarRangeIcon className="w-3.5 h-3.5" />
            <span>Rekap Bulanan</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPeriodeMode('harian');
              loadTeacherData('harian', bulan, tanggal, selectedStatus, searchQuery);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
              periodeMode === 'harian'
                ? 'bg-white text-teal-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Rekap Harian</span>
          </button>
        </div>

        {/* Input Periode & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {periodeMode === 'bulanan' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Pilih Bulan Presensi
              </label>
              <input
                type="month"
                value={bulan}
                onChange={(e) => {
                  setBulan(e.target.value);
                  loadTeacherData('bulanan', e.target.value, tanggal, selectedStatus, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-teal-500 transition"
              />
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Pilih Tanggal Presensi
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => {
                  setTanggal(e.target.value);
                  loadTeacherData('harian', bulan, e.target.value, selectedStatus, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-teal-500 transition"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Status Kehadiran
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                loadTeacherData(periodeMode, bulan, tanggal, e.target.value, searchQuery);
              }}
              className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-teal-500 transition"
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
                loadTeacherData(periodeMode, bulan, tanggal, selectedStatus, e.target.value);
              }}
              placeholder="Ketik nama guru, NIP, atau mata pelajaran..."
              className="w-full h-11 pl-9 pr-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-teal-500 transition"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-4" />
          </div>
        </div>
      </div>

      {/* SUMMARY STATS GURU */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
        <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-center">
          <span className="text-[10px] font-bold text-emerald-800 uppercase block">Guru Hadir</span>
          <span className="text-lg font-black text-emerald-700">
            {teacherSummary?.totalHadir || 0}
          </span>
        </div>
        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 text-center">
          <span className="text-[10px] font-bold text-blue-800 uppercase block">Izin</span>
          <span className="text-lg font-black text-blue-700">
            {teacherSummary?.totalIzin || 0}
          </span>
        </div>
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3 text-center">
          <span className="text-[10px] font-bold text-amber-800 uppercase block">Sakit</span>
          <span className="text-lg font-black text-amber-700">
            {teacherSummary?.totalSakit || 0}
          </span>
        </div>
        <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-3 text-center">
          <span className="text-[10px] font-bold text-indigo-800 uppercase block">% Kehadiran</span>
          <span className="text-lg font-black text-indigo-700">
            {teacherSummary?.persentaseKehadiran || 0}%
          </span>
        </div>
      </div>

      {/* TABLE / LIST CONTENT */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 px-1">
          <div>
            <h3 className="font-black text-xs text-slate-800 uppercase tracking-wider">
              {isMonthly ? 'Rekapitulasi Bulanan Guru & Staf' : 'Daftar Presensi Harian Guru'}
            </h3>
            <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
              {periodeText}
            </p>
          </div>

          {isMonthly && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setViewMode('rekap')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'rekap'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Rekap Per Guru</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('detail')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'detail'
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <ListOrdered className="w-3.5 h-3.5" />
                <span>Log Harian ({teacherRecords.length})</span>
              </button>
            </div>
          )}
        </div>

        {/* Konten Data */}
        {isMonthly && viewMode === 'rekap' ? (
          teacherAggregations.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
              <p className="text-xs font-bold text-slate-500">Tidak ada data guru ditemukan.</p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="divide-y divide-slate-100">
                {teacherAggregations.map((item, idx) => (
                  <div
                    key={item.userId || idx}
                    className="p-4 hover:bg-slate-50/80 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-black text-xs flex-shrink-0">
                        {idx + 1}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-xs text-slate-900 leading-tight">
                          {item.nama}
                        </h4>
                        <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                          {item.role === 'kepala_sekolah'
                            ? 'Kepala Sekolah'
                            : item.role === 'wali_kelas'
                            ? 'Wali Kelas'
                            : 'Guru Mapel'}{' '}
                          • {item.username ? `NIP/ID: ${item.username}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap sm:justify-end">
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                        Hadir: {item.hadir}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200/60">
                        Izin: {item.izin}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200/60">
                        Sakit: {item.sakit}
                      </span>
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-slate-900 text-white shadow-sm">
                        {item.persentase}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        ) : teacherRecords.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3">
              <UserCheck className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-slate-700 mb-1">
              Belum ada presensi guru pada periode ini
            </p>
            <p className="text-[11px] text-slate-400">
              Data otomatis tercatat saat guru memindai QR Code di layar Kepala Sekolah.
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
                    <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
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
                        {item.username ? ` • NIP/ID: ${item.username}` : ''} •{' '}
                        {item.tanggal ? `${item.tanggal} • ` : ''}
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

function CalendarRangeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M16 2v4" />
      <path d="M8 2v4" />
      <path d="M3 10h18" />
      <path d="M17 14h-6" />
      <path d="M13 18H7" />
      <path d="M7 14h.01" />
      <path d="M17 18h.01" />
    </svg>
  );
}

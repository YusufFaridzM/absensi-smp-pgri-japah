'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import {
  User,
  AttendanceRecord,
  AttendanceSummary,
  TeacherAttendanceRecord,
  TeacherAttendanceSummary,
} from '@/types';
import Header from '@/components/layout/Header';
import AttendanceTable from '@/components/attendance/AttendanceTable';
import { getTodayDateString, formatTanggalIndo } from '@/lib/utils/helper';
import {
  Calendar,
  Filter,
  FileText,
  Search,
  Download,
  Users,
  UserCheck,
  GraduationCap,
  Clock,
  Sparkles,
} from 'lucide-react';

export default function RekapPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'siswa' | 'guru'>('siswa');

  // Data Siswa
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);

  // Data Guru
  const [teacherRecords, setTeacherRecords] = useState<TeacherAttendanceRecord[]>([]);
  const [teacherSummary, setTeacherSummary] = useState<TeacherAttendanceSummary | null>(null);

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

      // Deteksi query param ?tab=guru
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (params.get('tab') === 'guru') {
          setActiveTab('guru');
        }
      }

      const initialKelas =
        session.role === 'wali_kelas' && session.kelasWali ? session.kelasWali : 'ALL';
      setSelectedKelas(initialKelas);

      // Default jika kepala sekolah buka rekap guru lebih dulu atau siswa
      loadData(getTodayDateString(), initialKelas, 'ALL', '');
    }
    loadSession();
  }, [router]);

  const loadData = async (
    tgl: string,
    kelas: string,
    stat: string,
    search: string
  ) => {
    // Load data siswa
    const siswaData = await dbRepository.getAttendanceRecords({
      tanggal: tgl,
      kelas: kelas,
      status: stat,
      search: search,
    });
    const siswaSum = await dbRepository.getSummary(tgl, kelas);
    setRecords(siswaData);
    setSummary(siswaSum);

    // Load data guru
    const guruData = await dbRepository.getAllTeacherAttendance({
      tanggal: tgl,
      status: stat,
      search: search,
    });
    const guruSum = await dbRepository.getTeacherSummary(tgl);
    setTeacherRecords(guruData);
    setTeacherSummary(guruSum);
  };

  const handleExportCsvSiswa = () => {
    if (records.length === 0) {
      alert('Tidak ada data presensi siswa untuk diekspor.');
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
      `Rekap_Absensi_Siswa_SMP_PGRI_Japah_${tanggal}_Kelas_${selectedKelas}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportCsvGuru = () => {
    if (teacherRecords.length === 0) {
      alert('Tidak ada data presensi guru untuk diekspor.');
      return;
    }

    const headers = ['No', 'Tanggal', 'Jam Masuk', 'Nama Guru / Staf', 'NIP / Username', 'Jabatan / Role', 'Status', 'Keterangan'];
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
    link.setAttribute(
      'download',
      `Rekap_Presensi_Guru_SMP_PGRI_Japah_${tanggal}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Rekap Presensi...</p>
      </div>
    );
  }

  const isAdmin = user.role === 'admin' || user.role === 'kepala_sekolah' || user.isAdmin;
  const currentTab = activeTab;

  return (
    <div className="py-4 px-4 max-w-md md:max-w-2xl mx-auto animate-fade-in pb-24">
      <Header
        user={user}
        title="Rekapitulasi Presensi"
        subtitle="Laporan & Riwayat Kehadiran Sekolah"
      />

      {/* Tab Switcher: Presensi Siswa vs Presensi Guru & Staf */}
      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-sm mb-4">
        <button
          type="button"
          onClick={() => setActiveTab('siswa')}
          className={`flex-1 py-2.5 px-3 rounded-xl font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'siswa'
              ? 'bg-[#0f172a] text-white shadow-md'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Presensi Siswa</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('guru')}
          className={`flex-1 py-2.5 px-3 rounded-xl font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'guru'
              ? 'bg-[#0f172a] text-white shadow-md'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Presensi Guru & Staf</span>
          {teacherRecords.length > 0 && (
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeTab === 'guru' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
            }`}>
              {teacherRecords.length}
            </span>
          )}
        </button>
      </div>

      {/* Filter Box */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm mb-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <Filter className="w-4 h-4 text-blue-600" />
            Filter {currentTab === 'siswa' ? 'Presensi Siswa' : 'Presensi Guru'}
          </span>
          <button
            onClick={currentTab === 'siswa' ? handleExportCsvSiswa : handleExportCsvGuru}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50 px-3 py-1.5 rounded-xl transition cursor-pointer"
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
                loadData(e.target.value, selectedKelas, selectedStatus, searchQuery);
              }}
              className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
            />
          </div>

          {currentTab === 'siswa' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Kelas</label>
              <select
                value={selectedKelas}
                onChange={(e) => {
                  setSelectedKelas(e.target.value);
                  loadData(tanggal, e.target.value, selectedStatus, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
              >
                <option value="ALL">Semua Kelas (7, 8, 9)</option>
                <option value="7">Kelas 7</option>
                <option value="8">Kelas 8</option>
                <option value="9">Kelas 9</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Status Kehadiran</label>
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  loadData(tanggal, selectedKelas, e.target.value, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
              >
                <option value="ALL">Semua Status</option>
                <option value="HADIR">Hadir</option>
                <option value="IZIN">Izin</option>
                <option value="SAKIT">Sakit</option>
              </select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {currentTab === 'siswa' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  loadData(tanggal, selectedKelas, e.target.value, searchQuery);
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
          )}

          <div className={currentTab === 'guru' ? 'sm:col-span-2' : ''}>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {currentTab === 'siswa' ? 'Cari Nama Siswa' : 'Cari Nama Guru / NIP'}
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  loadData(tanggal, selectedKelas, selectedStatus, e.target.value);
                }}
                placeholder={currentTab === 'siswa' ? 'Ketik nama siswa...' : 'Ketik nama guru atau NIP...'}
                className="w-full h-11 pl-9 pr-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-4" />
            </div>
          </div>
        </div>
      </div>

      {/* SUMMARY STATS */}
      {currentTab === 'siswa' ? (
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
      ) : (
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-center">
            <span className="text-[10px] font-bold text-emerald-800 uppercase block">Guru Hadir</span>
            <span className="text-lg font-black text-emerald-700">{teacherSummary?.totalHadir || 0}</span>
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 text-center">
            <span className="text-[10px] font-bold text-blue-800 uppercase block">Izin</span>
            <span className="text-lg font-black text-blue-700">{teacherSummary?.totalIzin || 0}</span>
          </div>
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3 text-center">
            <span className="text-[10px] font-bold text-amber-800 uppercase block">Sakit</span>
            <span className="text-lg font-black text-amber-700">{teacherSummary?.totalSakit || 0}</span>
          </div>
        </div>
      )}

      {/* TABLE CONTENT */}
      {currentTab === 'siswa' ? (
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
              Hasil Presensi Siswa ({records.length} Catatan)
            </h3>
            <span className="text-xs font-semibold text-slate-400">
              {formatTanggalIndo(tanggal)}
            </span>
          </div>
          <AttendanceTable records={records} />
        </div>
      ) : (
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3 px-1">
            <h3 className="font-extrabold text-xs text-slate-700 uppercase tracking-wider">
              Hasil Presensi Guru ({teacherRecords.length} Guru)
            </h3>
            <span className="text-xs font-semibold text-slate-400">
              {formatTanggalIndo(tanggal)}
            </span>
          </div>

          {teacherRecords.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-3">
                <UserCheck className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-700 mb-1">
                Belum ada presensi guru pada tanggal ini
              </p>
              <p className="text-[11px] text-slate-400">
                Data akan otomatis tercatat saat guru memindai QR Code di layar Kepala Sekolah.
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
                      <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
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
                          <span className="font-bold text-slate-800">{item.waktu?.slice(0, 5)} WIB</span>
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
      )}
    </div>
  );
}

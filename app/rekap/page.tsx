'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import {
  User,
  AttendanceRecord,
  AttendanceSummary,
  TeacherAttendanceRecord,
  TeacherAttendanceSummary,
  Siswa,
} from '@/types';
import Header from '@/components/layout/Header';
import AttendanceTable from '@/components/attendance/AttendanceTable';
import {
  getTodayDateString,
  getCurrentMonthString,
  formatTanggalIndo,
  formatBulanIndo,
} from '@/lib/utils/helper';
import {
  exportRekapSiswaToExcel,
  exportRekapGuruToExcel,
  downloadCsvWithBom,
  StudentAggregation,
  TeacherAggregation,
} from '@/lib/utils/exportHelper';
import PrintRekapOfficialModal from '@/components/attendance/PrintRekapOfficialModal';
import {
  Calendar,
  Filter,
  FileSpreadsheet,
  Search,
  Download,
  Users,
  UserCheck,
  GraduationCap,
  Clock,
  Sparkles,
  BarChart3,
  ListOrdered,
  CalendarDays,
  CheckCircle2,
  FileText,
  UserX,
  FileEdit,
  X,
  Printer,
  Table,
} from 'lucide-react';

export default function RekapPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<'siswa' | 'guru'>('siswa');

  // Mode Periode: 'bulanan' (default) atau 'harian'
  const [periodeMode, setPeriodeMode] = useState<'bulanan' | 'harian'>('bulanan');
  const [bulan, setBulan] = useState<string>(getCurrentMonthString());
  const [tanggal, setTanggal] = useState<string>(getTodayDateString());

  // View Mode: 'rekap' (Ringkasan Siswa), 'matrix' (Matrix 1-31 Hari), atau 'detail' (Log Transaksi Harian)
  const [viewMode, setViewMode] = useState<'rekap' | 'matrix' | 'detail'>('rekap');
  const [isPrintOfficialModalOpen, setIsPrintOfficialModalOpen] = useState<boolean>(false);

  // State Modal Catat Izin / Sakit Guru (Fitur Cepat Admin)
  const [teacherToExcuse, setTeacherToExcuse] = useState<User | null>(null);
  const [excuseStatus, setExcuseStatus] = useState<'IZIN' | 'SAKIT'>('IZIN');
  const [excuseNote, setExcuseNote] = useState<string>('');
  const [isSavingExcuse, setIsSavingExcuse] = useState<boolean>(false);

  // State Modal Catat Izin / Sakit Siswa (Fitur Cepat Guru / Wali Kelas)
  const [studentToExcuse, setStudentToExcuse] = useState<Siswa | null>(null);
  const [studentExcuseStatus, setStudentExcuseStatus] = useState<'IZIN' | 'SAKIT' | 'ALPA'>('IZIN');
  const [studentExcuseNote, setStudentExcuseNote] = useState<string>('');
  const [isSavingStudentExcuse, setIsSavingStudentExcuse] = useState<boolean>(false);

  // Master Data untuk pemetaan rekap bulanan
  const [allSiswaList, setAllSiswaList] = useState<Siswa[]>([]);
  const [allGuruList, setAllGuruList] = useState<User[]>([]);

  // Data Siswa
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);

  // Data Guru
  const [teacherRecords, setTeacherRecords] = useState<TeacherAttendanceRecord[]>([]);
  const [teacherSummary, setTeacherSummary] = useState<TeacherAttendanceSummary | null>(null);

  // Filters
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

      // Load master siswa & guru
      try {
        const [siswaRes, guruRes] = await Promise.all([
          dbRepository.getAllSiswa(initialKelas),
          dbRepository.getAllUsers({ role: 'ALL' }),
        ]);
        setAllSiswaList(siswaRes);
        setAllGuruList(guruRes);
      } catch (err) {
        console.error('Error loading master data:', err);
      }

      // Default load bulanan
      loadData('bulanan', getCurrentMonthString(), getTodayDateString(), initialKelas, 'ALL', '');
    }
    loadSession();
  }, [router]);

  const loadData = async (
    mode: 'bulanan' | 'harian',
    bln: string,
    tgl: string,
    kelas: string,
    stat: string,
    search: string
  ) => {
    const filterSiswa = mode === 'bulanan'
      ? { bulan: bln, kelas, status: stat, search }
      : { tanggal: tgl, kelas, status: stat, search };

    const summaryArg = mode === 'bulanan'
      ? { bulan: bln, kelas }
      : { tanggal: tgl, kelas };

    // Load data siswa
    const siswaData = await dbRepository.getAttendanceRecords(filterSiswa);
    const siswaSum = await dbRepository.getSummary(summaryArg);
    setRecords(siswaData);
    setSummary(siswaSum);

    // Refresh daftar master siswa kelas terkait jika berubah
    const currentStudents = await dbRepository.getAllSiswa(kelas);
    setAllSiswaList(currentStudents);

    // Load data guru
    const filterGuru = mode === 'bulanan'
      ? { bulan: bln, status: stat, search }
      : { tanggal: tgl, status: stat, search };

    const teacherSumArg = mode === 'bulanan'
      ? { bulan: bln }
      : { tanggal: tgl };

    const guruData = await dbRepository.getAllTeacherAttendance(filterGuru);
    const guruSum = await dbRepository.getTeacherSummary(teacherSumArg);
    setTeacherRecords(guruData);
    setTeacherSummary(guruSum);
  };

  // Agregasi Bulanan Siswa (Hadir, Izin, Sakit, Alpa, Total, % Kehadiran)
  const studentAggregations: StudentAggregation[] = useMemo(() => {
    // Siapkan map dari master siswa
    const map = new Map<string, StudentAggregation>();

    allSiswaList.forEach((s) => {
      map.set(s.id, {
        siswaId: s.id,
        nisn: s.nisn,
        nama: s.nama,
        kelas: s.kelas,
        hadir: 0,
        izin: 0,
        sakit: 0,
        alpa: 0,
        totalHadir: 0,
        totalPresensi: 0,
        persentase: 0,
      });
    });

    // Hitung berdasarkan log presensi yang dimuat
    records.forEach((r) => {
      let item = map.get(r.siswaId);
      if (!item) {
        // Fallback jika ada catatan siswa yang belum di master
        item = {
          siswaId: r.siswaId,
          nisn: r.nisn,
          nama: r.nama,
          kelas: r.kelas,
          hadir: 0,
          izin: 0,
          sakit: 0,
          alpa: 0,
          totalHadir: 0,
          totalPresensi: 0,
          persentase: 0,
        };
        map.set(r.siswaId, item);
      }

      if (r.status === 'HADIR') item.hadir++;
      else if (r.status === 'IZIN') item.izin++;
      else if (r.status === 'SAKIT') item.sakit++;
      else if (r.status === 'ALPA') item.alpa++;
    });

    // Hitung persentase
    const result: StudentAggregation[] = Array.from(map.values()).map((s) => {
      const total = s.hadir + s.izin + s.sakit + s.alpa;
      const persentase = total > 0 ? Math.round((s.hadir / total) * 100) : 0;
      return {
        ...s,
        totalHadir: s.hadir,
        totalPresensi: total,
        persentase,
      };
    });

    // Filter jika ada pencarian nama / NISN
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return result.filter(
        (s) => s.nama.toLowerCase().includes(q) || s.nisn.toLowerCase().includes(q)
      );
    }

    return result.sort((a, b) => a.nama.localeCompare(b.nama));
  }, [allSiswaList, records, searchQuery]);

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

  // Daftar Guru yang Belum Presensi pada Hari Terpilih (untuk Mode Harian)
  const unrecordedTeachers = useMemo(() => {
    if (periodeMode !== 'harian') return [];
    const recordedIds = new Set(teacherRecords.map((r) => r.userId));
    let pending = allGuruList.filter((g) => !recordedIds.has(g.id));
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      pending = pending.filter(
        (g) => g.nama.toLowerCase().includes(q) || g.username.toLowerCase().includes(q)
      );
    }
    return pending;
  }, [periodeMode, teacherRecords, allGuruList, searchQuery]);

  // Daftar Siswa yang Belum Presensi pada Hari Terpilih (untuk Mode Harian)
  const unrecordedStudents = useMemo(() => {
    if (periodeMode !== 'harian') return [];
    const recordedIds = new Set(records.map((r) => r.siswaId));
    let pending = allSiswaList.filter((s) => !recordedIds.has(s.id));
    if (selectedKelas !== 'ALL') {
      pending = pending.filter((s) => s.kelas === selectedKelas);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      pending = pending.filter(
        (s) => s.nama.toLowerCase().includes(q) || s.nisn.toLowerCase().includes(q)
      );
    }
    return pending.sort((a, b) => a.nama.localeCompare(b.nama));
  }, [periodeMode, records, allSiswaList, selectedKelas, searchQuery]);

  // Handler Ekspor Excel Resmi (.xlsx)
  const handleExportExcelSiswa = () => {
    if (records.length === 0 && studentAggregations.length === 0 && unrecordedStudents.length === 0) {
      alert('Tidak ada data presensi siswa untuk diekspor.');
      return;
    }

    const isMonthly = periodeMode === 'bulanan';
    const periodeLabel = isMonthly ? formatBulanIndo(bulan) : formatTanggalIndo(tanggal);
    const kelasLabel = selectedKelas === 'ALL' ? 'Semua Kelas' : `Kelas ${selectedKelas}`;

    exportRekapSiswaToExcel({
      records,
      aggregations: studentAggregations,
      listSiswa: allSiswaList,
      unrecordedStudents: unrecordedStudents,
      bulanString: bulan,
      periodeLabel,
      kelasLabel,
      isMonthly,
    });
  };

  const handleSaveStudentExcuse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentToExcuse || !user) return;
    setIsSavingStudentExcuse(true);
    try {
      await dbRepository.recordAttendance(
        studentToExcuse.id,
        studentExcuseStatus,
        user.nama || 'Wali Kelas / Guru',
        studentExcuseNote.trim() || undefined,
        tanggal
      );
      setStudentToExcuse(null);
      setStudentExcuseNote('');
      await loadData(periodeMode, bulan, tanggal, selectedKelas, selectedStatus, searchQuery);
    } catch (err) {
      console.error('Gagal mencatat keterangan siswa:', err);
      alert('Gagal menyimpan keterangan presensi siswa.');
    } finally {
      setIsSavingStudentExcuse(false);
    }
  };

  const handleSaveTeacherExcuse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherToExcuse) return;
    setIsSavingExcuse(true);
    try {
      await dbRepository.recordTeacherAttendance(
        teacherToExcuse,
        excuseStatus,
        excuseNote.trim() || undefined
      );
      setTeacherToExcuse(null);
      setExcuseNote('');
      await loadData(periodeMode, bulan, tanggal, selectedKelas, selectedStatus, searchQuery);
    } catch (err) {
      console.error('Gagal mencatat izin/sakit guru:', err);
      alert('Gagal menyimpan keterangan presensi guru.');
    } finally {
      setIsSavingExcuse(false);
    }
  };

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
      unrecordedTeachers: unrecordedTeachers,
      periodeLabel,
      isMonthly,
    });
  };

  // Handler Ekspor CSV dengan UTF-8 BOM & Delimiter Titik Koma (;)
  const handleExportCsvSiswa = () => {
    if (records.length === 0 && studentAggregations.length === 0) {
      alert('Tidak ada data presensi siswa untuk diekspor.');
      return;
    }

    const isMonthly = periodeMode === 'bulanan';
    const periodeLabel = isMonthly ? bulan : tanggal;
    const kelasLabel = selectedKelas === 'ALL' ? 'Semua_Kelas' : `Kelas_${selectedKelas}`;
    const filename = `Rekap_Presensi_Siswa_${periodeLabel}_${kelasLabel}.csv`;

    if (isMonthly) {
      const headers = [
        'No',
        'NISN',
        'Nama Siswa',
        'Kelas',
        'Hadir (H)',
        'Izin (I)',
        'Sakit (S)',
        'Alpa (A)',
        'Total Kehadiran',
        'Persentase Kehadiran (%)',
      ];
      const rows = studentAggregations.map((s, i) => [
        i + 1,
        s.nisn,
        s.nama,
        s.kelas,
        s.hadir,
        s.izin,
        s.sakit,
        s.alpa,
        s.hadir,
        `${s.persentase}%`,
      ]);
      downloadCsvWithBom(filename, headers, rows);
    } else {
      const headers = [
        'No',
        'Tanggal',
        'Jam Masuk',
        'Jam Pulang',
        'NISN',
        'Nama Siswa',
        'Kelas',
        'Status',
        'Keterangan',
        'Dicatat Oleh',
      ];
      const rows = records.map((r, i) => [
        i + 1,
        r.tanggal,
        r.waktu,
        r.waktuPulang || '-',
        r.nisn,
        r.nama,
        r.kelas,
        r.status,
        r.keterangan || '-',
        r.recordedBy || 'Sistem',
      ]);

      if (unrecordedStudents.length > 0) {
        unrecordedStudents.forEach((s) => {
          rows.push([
            rows.length + 1,
            tanggal,
            '-',
            '-',
            s.nisn,
            s.nama,
            s.kelas,
            'BELUM ABSEN',
            'Belum melakukan presensi',
            '-',
          ]);
        });
      }

      downloadCsvWithBom(filename, headers, rows);
    }
  };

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
        'Total Kehadiran',
        'Status Keaktifan',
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
        t.hadir > 0 ? `Aktif Mengajar (${t.hadir} Hari)` : 'Tidak Ada Jadwal Bulan Ini',
      ]);
      downloadCsvWithBom(filename, headers, rows);
    } else {
      const headers = [
        'No',
        'Tanggal',
        'Jam Masuk',
        'Jam Pulang',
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
        r.waktuPulang || '-',
        r.nama,
        r.username,
        r.role,
        r.status,
        r.keterangan || '-',
      ]);

      if (unrecordedTeachers.length > 0) {
        unrecordedTeachers.forEach((g) => {
          rows.push([
            rows.length + 1,
            tanggal,
            '-',
            '-',
            g.nama,
            g.username || '-',
            g.role,
            'TIDAK ADA JADWAL',
            'Lepas Piket / Bebas Jam',
          ]);
        });
      }

      downloadCsvWithBom(filename, headers, rows);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Rekap Presensi...</p>
      </div>
    );
  }

  const currentTab = activeTab;
  const isMonthly = periodeMode === 'bulanan';
  const periodeText = isMonthly ? formatBulanIndo(bulan) : formatTanggalIndo(tanggal);

  return (
    <div className="py-4 px-4 max-w-md md:max-w-3xl mx-auto animate-fade-in pb-36">
      <Header
        user={user}
        title="Rekapitulasi Presensi"
        subtitle="Laporan & Riwayat Kehadiran Sekolah"
      />

      {/* Tab Switcher: Siswa vs Guru */}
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
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                activeTab === 'guru'
                  ? 'bg-white/20 text-white'
                  : 'bg-indigo-100 text-indigo-700'
              }`}
            >
              {teacherRecords.length}
            </span>
          )}
        </button>
      </div>

      {/* Filter Box */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm mb-5 space-y-4">
        {/* Header Filter & Tombol Ekspor */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
              Filter {currentTab === 'siswa' ? 'Siswa' : 'Guru'} • {periodeText}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {currentTab === 'siswa' && isMonthly && (
              <button
                type="button"
                onClick={() => setIsPrintOfficialModalOpen(true)}
                className="text-xs font-extrabold text-white flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 px-3.5 py-2 rounded-xl transition shadow-sm cursor-pointer"
                title="Cetak Laporan Resmi Berkop Surat SMP PGRI 1 Japah"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak PDF Berkop</span>
              </button>
            )}

            <button
              onClick={currentTab === 'siswa' ? handleExportExcelSiswa : handleExportExcelGuru}
              className="text-xs font-extrabold text-white flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-xl transition shadow-sm cursor-pointer"
              title="Unduh file Excel (.xlsx) rapi dan terbagi per kolom"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Ekspor Excel</span>
            </button>

            <button
              onClick={currentTab === 'siswa' ? handleExportCsvSiswa : handleExportCsvGuru}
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
              loadData('bulanan', bulan, tanggal, selectedKelas, selectedStatus, searchQuery);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
              periodeMode === 'bulanan'
                ? 'bg-white text-blue-600 shadow-sm'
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
              loadData('harian', bulan, tanggal, selectedKelas, selectedStatus, searchQuery);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
              periodeMode === 'harian'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Rekap Harian</span>
          </button>
        </div>

        {/* Input Periode & Kelas */}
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
                  loadData('bulanan', e.target.value, tanggal, selectedKelas, selectedStatus, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 transition"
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
                  loadData('harian', bulan, e.target.value, selectedKelas, selectedStatus, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 transition"
              />
            </div>
          )}

          {currentTab === 'siswa' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Kelas</label>
              <select
                value={selectedKelas}
                onChange={(e) => {
                  setSelectedKelas(e.target.value);
                  loadData(periodeMode, bulan, tanggal, e.target.value, selectedStatus, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 transition"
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
                  loadData(periodeMode, bulan, tanggal, selectedKelas, e.target.value, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 transition"
              >
                <option value="ALL">Semua Status</option>
                <option value="HADIR">Hadir</option>
                <option value="IZIN">Izin</option>
                <option value="SAKIT">Sakit</option>
              </select>
            </div>
          )}
        </div>

        {/* Input Status & Search */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {currentTab === 'siswa' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Status Kehadiran</label>
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  loadData(periodeMode, bulan, tanggal, selectedKelas, e.target.value, searchQuery);
                }}
                className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 transition"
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
              {currentTab === 'siswa' ? 'Cari Nama Siswa / NISN' : 'Cari Nama Guru / NIP'}
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  loadData(periodeMode, bulan, tanggal, selectedKelas, selectedStatus, e.target.value);
                }}
                placeholder={currentTab === 'siswa' ? 'Ketik nama siswa atau NISN...' : 'Ketik nama guru atau NIP...'}
                className="w-full h-11 pl-9 pr-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-blue-500 transition"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-4" />
            </div>
          </div>
        </div>
      </div>

      {/* SUMMARY STATS: BERBEDA SECARA JELAS ANTARA BULANAN VS HARIAN */}
      {currentTab === 'siswa' ? (
        isMonthly ? (
          /* Siswa Bulanan */
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-5">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Total Siswa</span>
              <span className="text-base font-black text-slate-900">{allSiswaList.length} Orang</span>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">Log Hadir</span>
              <span className="text-base font-black text-emerald-700">{summary?.totalHadir || 0}x</span>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-blue-800 uppercase block">Log Izin</span>
              <span className="text-base font-black text-blue-700">{summary?.totalIzin || 0}x</span>
            </div>
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-amber-800 uppercase block">Log Sakit</span>
              <span className="text-base font-black text-amber-700">{summary?.totalSakit || 0}x</span>
            </div>
            <div className="bg-rose-50 border border-rose-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-rose-800 uppercase block">Log Alpa</span>
              <span className="text-base font-black text-rose-700">{summary?.totalAlpa || 0}x</span>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-indigo-50 border border-indigo-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-indigo-800 uppercase block">% Rata-rata</span>
              <span className="text-base font-black text-indigo-700">{summary?.persentaseKehadiran || 0}%</span>
            </div>
          </div>
        ) : (
          /* Siswa Harian */
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-5">
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">Hadir Hari Ini</span>
              <span className="text-base font-black text-emerald-700">{summary?.totalHadir || 0} Siswa</span>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-blue-800 uppercase block">Izin</span>
              <span className="text-base font-black text-blue-700">{summary?.totalIzin || 0} Siswa</span>
            </div>
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-amber-800 uppercase block">Sakit</span>
              <span className="text-base font-black text-amber-700">{summary?.totalSakit || 0} Siswa</span>
            </div>
            <div className="bg-rose-50 border border-rose-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-rose-800 uppercase block">Alpa</span>
              <span className="text-base font-black text-rose-700">{summary?.totalAlpa || 0} Siswa</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Belum Absen</span>
              <span className="text-base font-black text-slate-700">{summary?.totalBelumAbsen || 0} Siswa</span>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-indigo-50 border border-indigo-100 rounded-2xl p-2.5 text-center">
              <span className="text-[10px] font-bold text-indigo-800 uppercase block">% Hari Ini</span>
              <span className="text-base font-black text-indigo-700">{summary?.persentaseKehadiran || 0}%</span>
            </div>
          </div>
        )
      ) : (
        isMonthly ? (
          /* Guru Bulanan */
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-5">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Total Guru</span>
              <span className="text-lg font-black text-slate-900">{allGuruList.length} Orang</span>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">Total Log Hadir</span>
              <span className="text-lg font-black text-emerald-700">{teacherSummary?.totalHadir || 0}x</span>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-blue-800 uppercase block">Total Izin</span>
              <span className="text-lg font-black text-blue-700">{teacherSummary?.totalIzin || 0}x</span>
            </div>
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-amber-800 uppercase block">Total Sakit</span>
              <span className="text-lg font-black text-amber-700">{teacherSummary?.totalSakit || 0}x</span>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-indigo-50 border border-indigo-100 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-indigo-800 uppercase block">% Rata-rata</span>
              <span className="text-lg font-black text-indigo-700">{teacherSummary?.persentaseKehadiran || 0}%</span>
            </div>
          </div>
        ) : (
          /* Guru Harian */
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-5">
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">Hadir Hari Ini</span>
              <span className="text-lg font-black text-emerald-700">{teacherSummary?.totalHadir || 0} Guru</span>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-blue-800 uppercase block">Izin</span>
              <span className="text-lg font-black text-blue-700">{teacherSummary?.totalIzin || 0} Guru</span>
            </div>
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-amber-800 uppercase block">Sakit</span>
              <span className="text-lg font-black text-amber-700">{teacherSummary?.totalSakit || 0} Guru</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-slate-600 uppercase block">Lepas Piket / Tidak Ada Jadwal</span>
              <span className="text-lg font-black text-slate-700">{teacherSummary?.totalBelumAbsen || 0} Guru</span>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-indigo-50 border border-indigo-100 rounded-2xl p-3 text-center">
              <span className="text-[10px] font-bold text-indigo-800 uppercase block">% Hari Ini</span>
              <span className="text-lg font-black text-indigo-700">{teacherSummary?.persentaseKehadiran || 0}%</span>
            </div>
          </div>
        )
      )}

      {/* TAMPILAN DATA */}
      {currentTab === 'siswa' ? (
        <div className="mb-6">
          {/* Header & Sub-tab Switcher (Ringkasan Siswa vs Log Detail) jika mode bulanan */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 px-1">
            <div>
              <h3 className="font-black text-xs text-slate-800 uppercase tracking-wider">
                {isMonthly ? 'Rekapitulasi Bulanan Siswa' : 'Daftar Presensi Harian Siswa'}
              </h3>
              <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                {periodeText} • {selectedKelas === 'ALL' ? 'Semua Kelas' : `Kelas ${selectedKelas}`}
              </p>
            </div>

            {isMonthly && (
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl self-start sm:self-auto flex-wrap">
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
                  <span>Rekap Siswa</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('matrix')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                    viewMode === 'matrix'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Matrix 1-31 Hari</span>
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
                  <span>Log Harian ({records.length})</span>
                </button>
              </div>
            )}
          </div>

          {/* Konten Siswa */}
          {isMonthly ? (
            viewMode === 'rekap' ? (
              studentAggregations.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
                  <p className="text-xs font-bold text-slate-500">Tidak ada data siswa ditemukan.</p>
                </div>
              ) : (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="divide-y divide-slate-100">
                    {studentAggregations.map((item, idx) => (
                      <div
                        key={item.siswaId || idx}
                        className="p-4 hover:bg-slate-50/80 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-black text-xs flex-shrink-0">
                            {idx + 1}
                          </div>
                          <div>
                            <h4 className="font-extrabold text-xs text-slate-900 leading-tight">
                              {item.nama}
                            </h4>
                            <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                              NISN: {item.nisn} • Kelas {item.kelas}
                            </p>
                          </div>
                        </div>

                        {/* Mini Badges Hadir, Izin, Sakit, Alpa */}
                        <div className="flex items-center gap-1.5 flex-wrap sm:justify-end">
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                            H: {item.hadir}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200/60">
                            I: {item.izin}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200/60">
                            S: {item.sakit}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200/60">
                            A: {item.alpa}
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
            ) : viewMode === 'matrix' ? (
              /* TABEL MATRIX 1 - 31 SISWA */
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900">
                      Buku Presensi Siswa Format Matrix (1 - 31)
                    </h4>
                    <p className="text-xs text-slate-500">
                      Menampilkan status presensi harian seluruh siswa dalam satu lembar kalender
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPrintOfficialModalOpen(true)}
                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition w-fit cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak PDF Berkop</span>
                  </button>
                </div>

                {/* Container Table Scrollable */}
                <div className="overflow-x-auto border border-slate-200 rounded-2xl shadow-inner max-h-[550px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200 text-slate-600 font-extrabold text-[11px]">
                      <tr>
                        <th className="p-2.5 border-r border-slate-200 text-center w-10">No</th>
                        <th className="p-2.5 border-r border-slate-200 min-w-[80px]">NISN</th>
                        <th className="p-2.5 border-r border-slate-200 min-w-[150px]">Nama Siswa</th>
                        <th className="p-2.5 border-r border-slate-200 text-center w-14">Kelas</th>
                        {/* Kolom Tanggal 1..daysInMonth */}
                        {Array.from(
                          {
                            length: new Date(
                              parseInt(bulan.split('-')[0], 10),
                              parseInt(bulan.split('-')[1], 10),
                              0
                            ).getDate(),
                          },
                          (_, i) => i + 1
                        ).map((d) => {
                          const y = parseInt(bulan.split('-')[0], 10);
                          const m = parseInt(bulan.split('-')[1], 10);
                          const isSunday = new Date(y, m - 1, d).getDay() === 0;
                          return (
                            <th
                              key={d}
                              className={`p-1 border-r border-slate-200 text-center w-7 ${
                                isSunday ? 'bg-red-50 text-red-600 font-black' : ''
                              }`}
                              title={`Tanggal ${d}`}
                            >
                              {d}
                            </th>
                          );
                        })}
                        <th className="p-2 border-r border-slate-200 text-center text-emerald-700 w-8">H</th>
                        <th className="p-2 border-r border-slate-200 text-center text-blue-700 w-8">I</th>
                        <th className="p-2 border-r border-slate-200 text-center text-amber-700 w-8">S</th>
                        <th className="p-2 border-r border-slate-200 text-center text-rose-700 w-8">A</th>
                        <th className="p-2 text-center w-12">%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {studentAggregations.map((item, idx) => {
                        const y = parseInt(bulan.split('-')[0], 10);
                        const m = parseInt(bulan.split('-')[1], 10);
                        const daysCount = new Date(y, m, 0).getDate();
                        const days = Array.from({ length: daysCount }, (_, i) => i + 1);

                        return (
                          <tr key={item.siswaId || idx} className="hover:bg-slate-50/70 transition">
                            <td className="p-2 border-r border-slate-100 text-center text-slate-400 font-mono text-[11px]">
                              {idx + 1}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-mono font-bold text-slate-700 text-[11px]">
                              {item.nisn}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-bold text-slate-900 truncate max-w-[150px]">
                              {item.nama}
                            </td>
                            <td className="p-2 border-r border-slate-100 text-center font-bold text-slate-600">
                              {item.kelas}
                            </td>

                            {/* Status Tiap Tanggal */}
                            {days.map((d) => {
                              const dayFormatted = d < 10 ? `0${d}` : `${d}`;
                              const dateKey = `${bulan}-${dayFormatted}`;
                              const record = records.find(
                                (r) => r.siswaId === item.siswaId && r.tanggal === dateKey
                              );
                              const isSunday = new Date(y, m - 1, d).getDay() === 0;

                              if (record) {
                                if (record.status === 'HADIR') {
                                  return (
                                    <td key={d} className="p-1 border-r border-slate-100 text-center">
                                      <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-800 font-black text-[10px] inline-flex items-center justify-center">
                                        H
                                      </span>
                                    </td>
                                  );
                                }
                                if (record.status === 'IZIN') {
                                  return (
                                    <td key={d} className="p-1 border-r border-slate-100 text-center">
                                      <span className="w-5 h-5 rounded-md bg-blue-100 text-blue-800 font-black text-[10px] inline-flex items-center justify-center">
                                        I
                                      </span>
                                    </td>
                                  );
                                }
                                if (record.status === 'SAKIT') {
                                  return (
                                    <td key={d} className="p-1 border-r border-slate-100 text-center">
                                      <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-800 font-black text-[10px] inline-flex items-center justify-center">
                                        S
                                      </span>
                                    </td>
                                  );
                                }
                                if (record.status === 'ALPA') {
                                  return (
                                    <td key={d} className="p-1 border-r border-slate-100 text-center">
                                      <span className="w-5 h-5 rounded-md bg-rose-100 text-rose-800 font-black text-[10px] inline-flex items-center justify-center">
                                        A
                                      </span>
                                    </td>
                                  );
                                }
                              }

                              return (
                                <td
                                  key={d}
                                  className={`p-1 border-r border-slate-100 text-center ${
                                    isSunday ? 'bg-slate-100/50 text-slate-400' : 'text-slate-300'
                                  }`}
                                >
                                  {isSunday ? '•' : '-'}
                                </td>
                              );
                            })}

                            <td className="p-2 border-r border-slate-100 text-center font-black text-emerald-700">
                              {item.hadir}
                            </td>
                            <td className="p-2 border-r border-slate-100 text-center font-black text-blue-700">
                              {item.izin}
                            </td>
                            <td className="p-2 border-r border-slate-100 text-center font-black text-amber-700">
                              {item.sakit}
                            </td>
                            <td className="p-2 border-r border-slate-100 text-center font-black text-rose-700">
                              {item.alpa}
                            </td>
                            <td className="p-2 text-center font-extrabold text-slate-900">
                              {item.persentase}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Legend Keterangan */}
                <div className="flex items-center gap-3 text-[11px] text-slate-600 pt-1 border-t border-slate-100 flex-wrap">
                  <span className="font-bold text-slate-700">Keterangan:</span>
                  <span className="flex items-center gap-1">
                    <span className="w-4 h-4 rounded bg-emerald-100 text-emerald-800 text-[10px] font-black inline-flex items-center justify-center">H</span>
                    Hadir
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-4 h-4 rounded bg-blue-100 text-blue-800 text-[10px] font-black inline-flex items-center justify-center">I</span>
                    Izin
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-4 h-4 rounded bg-amber-100 text-amber-800 text-[10px] font-black inline-flex items-center justify-center">S</span>
                    Sakit
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-4 h-4 rounded bg-rose-100 text-rose-800 text-[10px] font-black inline-flex items-center justify-center">A</span>
                    Alpa
                  </span>
                  <span className="flex items-center gap-1 text-slate-400">
                    <span>•</span> Libur / Akhir Pekan
                  </span>
                </div>
              </div>
            ) : (
              <AttendanceTable records={records} />
            )
          ) : (
            /* KONTEN MODE HARIAN SISWA */
            <div className="space-y-4">
              {/* 1. Siswa yang Sudah Presensi */}
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-600" />
                    Presensi Masuk Hari Ini ({records.length} Siswa)
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {formatTanggalIndo(tanggal)}
                  </span>
                </div>

                {records.length === 0 ? (
                  <div className="p-8 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                      <Users className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 mb-1">
                      Belum ada siswa yang presensi pada tanggal ini
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Gunakan menu Scan QR Siswa untuk memindai kehadiran siswa.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {records.map((item, index) => (
                      <div
                        key={item.id || index}
                        className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {index + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-extrabold text-xs text-slate-900 leading-tight truncate sm:whitespace-normal">
                              {item.nama}
                            </h4>
                            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-0.5 truncate sm:whitespace-normal">
                              <span className="font-semibold text-slate-700">
                                Kelas {item.kelas}
                              </span>
                              {item.nisn ? ` • NISN: ${item.nisn}` : ''} •{' '}
                              <span>
                                Masuk: <strong className="text-slate-800 font-bold">{item.waktu?.slice(0, 5)} WIB</strong>
                              </span>
                              {item.waktuPulang ? (
                                <>
                                  {' '}•{' '}
                                  <span>
                                    Pulang: <strong className="text-emerald-700 font-bold">{item.waktuPulang.slice(0, 5)} WIB</strong>
                                  </span>
                                </>
                              ) : (
                                <>
                                  {' '}•{' '}
                                  <span className="text-amber-600 font-medium italic">
                                    Belum Pulang
                                  </span>
                                </>
                              )}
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
                              : item.status === 'SAKIT'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                              : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 2. Siswa yang Belum Presensi Hari Ini */}
              {selectedStatus === 'ALL' && unrecordedStudents.length > 0 && (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-rose-50/50 px-4 py-3 border-b border-rose-100 flex items-center justify-between">
                    <span className="text-xs font-black text-rose-700 uppercase tracking-wide flex items-center gap-1.5">
                      <UserX className="w-4 h-4 text-rose-500" />
                      Belum Presensi Hari Ini ({unrecordedStudents.length} Siswa)
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      Kelas: {selectedKelas === 'ALL' ? 'Semua' : selectedKelas}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {unrecordedStudents.map((item, index) => (
                      <div
                        key={item.id || index}
                        className="p-3.5 px-4 flex items-center justify-between hover:bg-slate-50/50 transition gap-2"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {index + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-xs text-slate-800 leading-tight truncate">
                              {item.nama}
                            </h4>
                            <p className="text-[10px] text-slate-400 font-semibold mt-0.5 truncate">
                              Kelas {item.kelas} • NISN: {item.nisn}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="hidden sm:inline-block px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200">
                            Belum Absen
                          </span>
                          <button
                            type="button"
                            onClick={() => setStudentToExcuse(item)}
                            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 rounded-xl text-xs font-extrabold flex items-center gap-1 transition cursor-pointer"
                          >
                            <FileEdit className="w-3 h-3" />
                            <span>Catat Izin / Sakit</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* TAB GURU */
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

          {/* Konten Guru */}
          {isMonthly ? (
            viewMode === 'rekap' ? (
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
                          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-black text-xs flex-shrink-0">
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
                            Hadir: {item.hadir}x
                          </span>
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200/60">
                            Izin: {item.izin}x
                          </span>
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200/60">
                            Sakit: {item.sakit}x
                          </span>
                          {item.totalPresensi > 0 ? (
                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-700 text-white shadow-sm">
                              Aktif ({item.hadir} Hari)
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                              Tidak Ada Jadwal
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            ) : (
              /* Log Detail Bulanan Guru */
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="divide-y divide-slate-100">
                  {teacherRecords.map((item, index) => (
                    <div
                      key={item.id || index}
                      className="p-4 flex items-center justify-between hover:bg-slate-50/80 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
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
                            <span className="text-slate-600 font-semibold">{item.tanggal}</span> •{' '}
                            <span>
                              Masuk: <strong className="text-slate-800 font-bold">{item.waktu?.slice(0, 5)} WIB</strong>
                            </span>
                            {item.waktuPulang && (
                              <>
                                {' '}•{' '}
                                <span>
                                  Pulang: <strong className="text-emerald-700 font-bold">{item.waktuPulang.slice(0, 5)} WIB</strong>
                                </span>
                              </>
                            )}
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
            )
          ) : (
            /* Mode Harian Guru */
            <div className="space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-slate-50/80 px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Presensi Masuk Hari Ini ({teacherRecords.length} Guru)
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {formatTanggalIndo(tanggal)}
                  </span>
                </div>

                {teacherRecords.length === 0 ? (
                  <div className="p-8 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-3">
                      <UserCheck className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 mb-1">
                      Belum ada guru yang presensi pada tanggal ini
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Data otomatis tercatat saat guru memindai QR Code di layar Admin.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {teacherRecords.map((item, index) => (
                      <div
                        key={item.id || index}
                        className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {index + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-extrabold text-xs text-slate-900 leading-tight truncate sm:whitespace-normal">
                              {item.nama}
                            </h4>
                            <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-0.5 truncate sm:whitespace-normal">
                              <span className="font-semibold text-slate-700">
                                {item.role === 'kepala_sekolah'
                                  ? 'Kepala Sekolah'
                                  : item.role === 'wali_kelas'
                                  ? 'Wali Kelas'
                                  : 'Guru Mapel'}
                              </span>
                              {item.username ? ` • NIP/ID: ${item.username}` : ''} •{' '}
                              <span>
                                Masuk: <strong className="text-slate-800 font-bold">{item.waktu?.slice(0, 5)} WIB</strong>
                              </span>
                              {item.waktuPulang ? (
                                <>
                                  {' '}•{' '}
                                  <span>
                                    Pulang: <strong className="text-emerald-700 font-bold">{item.waktuPulang.slice(0, 5)} WIB</strong>
                                  </span>
                                </>
                              ) : (
                                <>
                                  {' '}•{' '}
                                  <span className="text-amber-600 font-medium italic">
                                    Belum Pulang
                                  </span>
                                </>
                              )}
                            </p>
                            {item.keterangan && (
                              <p className="text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md inline-block mt-1 italic truncate max-w-full">
                                &quot;{item.keterangan}&quot;
                              </p>
                            )}
                          </div>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider whitespace-nowrap flex-shrink-0 ${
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
                )}
              </div>

              {/* Guru yang Lepas Piket / Tidak Ada Jadwal Hari Ini */}
              {unrecordedTeachers.length > 0 && (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="bg-slate-50/70 px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="text-xs font-black text-slate-700 uppercase tracking-wide flex items-center gap-1.5 flex-wrap">
                      <Clock className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      <span>Lepas Piket / Tidak Ada Jadwal ({unrecordedTeachers.length} Guru)</span>
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-slate-400 font-medium">
                      Guru pengabdi yang tidak terjadwal hari ini (klik Catat jika ada konfirmasi)
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {unrecordedTeachers.map((item, index) => (
                      <div
                        key={item.id || index}
                        className="p-3.5 px-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 transition"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center font-bold text-xs flex-shrink-0">
                            {index + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-xs text-slate-800 leading-tight truncate sm:whitespace-normal">
                              {item.nama}
                            </h4>
                            <p className="text-[10px] text-slate-400 font-semibold mt-0.5 truncate sm:whitespace-normal">
                              {item.role === 'kepala_sekolah'
                                ? 'Kepala Sekolah'
                                : item.role === 'wali_kelas'
                                ? 'Wali Kelas'
                                : 'Guru Mapel'}{' '}
                              • NIP/ID: {item.username}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                          <span className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap flex-shrink-0">
                            Tidak Ada Jadwal
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setTeacherToExcuse(item);
                              setExcuseStatus('IZIN');
                              setExcuseNote('');
                            }}
                            className="px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-full text-[9px] sm:text-[10px] font-extrabold text-blue-600 hover:text-blue-800 hover:bg-blue-50 border border-blue-200/80 transition flex items-center gap-1 cursor-pointer whitespace-nowrap flex-shrink-0"
                          >
                            <FileEdit className="w-3 h-3" />
                            <span className="hidden sm:inline">Catat Izin / Sakit</span>
                            <span className="sm:hidden">Catat</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Modal Cepat Catat Izin / Sakit Guru */}
      {teacherToExcuse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setTeacherToExcuse(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <FileEdit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 leading-tight">
                  Catat Keterangan Guru
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {teacherToExcuse.nama}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveTeacherExcuse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Pilih Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setExcuseStatus('IZIN')}
                    className={`py-2 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                      excuseStatus === 'IZIN'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    IZIN
                  </button>
                  <button
                    type="button"
                    onClick={() => setExcuseStatus('SAKIT')}
                    className={`py-2 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                      excuseStatus === 'SAKIT'
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    SAKIT
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Keterangan / Alasan (Opsional)
                </label>
                <input
                  type="text"
                  value={excuseNote}
                  onChange={(e) => setExcuseNote(e.target.value)}
                  placeholder="Contoh: Izin acara dinas luar / Sakit flu..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTeacherToExcuse(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingExcuse}
                  className="px-5 py-2 rounded-xl text-xs font-black bg-slate-900 text-white hover:bg-slate-800 transition disabled:opacity-50 cursor-pointer"
                >
                  {isSavingExcuse ? 'Menyimpan...' : 'Simpan Keterangan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cepat Catat Izin / Sakit / Alpa Siswa */}
      {studentToExcuse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setStudentToExcuse(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <FileEdit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 leading-tight">
                  Catat Keterangan Siswa
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {studentToExcuse.nama} • Kelas {studentToExcuse.kelas} (NISN: {studentToExcuse.nisn})
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveStudentExcuse} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Pilih Status Kehadiran
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setStudentExcuseStatus('IZIN')}
                    className={`py-2 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                      studentExcuseStatus === 'IZIN'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    IZIN
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentExcuseStatus('SAKIT')}
                    className={`py-2 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                      studentExcuseStatus === 'SAKIT'
                        ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    SAKIT
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudentExcuseStatus('ALPA')}
                    className={`py-2 px-3 rounded-xl text-xs font-black border transition cursor-pointer ${
                      studentExcuseStatus === 'ALPA'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    ALPA
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Keterangan / Alasan (Opsional)
                </label>
                <input
                  type="text"
                  value={studentExcuseNote}
                  onChange={(e) => setStudentExcuseNote(e.target.value)}
                  placeholder="Contoh: Surat dokter / Ada keperluan keluarga mendadak..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStudentToExcuse(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingStudentExcuse}
                  className="px-5 py-2 rounded-xl text-xs font-black bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-50 cursor-pointer shadow-md shadow-blue-500/20"
                >
                  {isSavingStudentExcuse ? 'Menyimpan...' : 'Simpan Keterangan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cetak PDF Laporan Rekap Berkop Resmi */}
      <PrintRekapOfficialModal
        isOpen={isPrintOfficialModalOpen}
        onClose={() => setIsPrintOfficialModalOpen(false)}
        currentUser={user}
        periodeLabel={periodeText}
        kelasLabel={selectedKelas === 'ALL' ? 'Semua Kelas' : `Kelas ${selectedKelas}`}
        bulan={bulan}
        listSiswa={allSiswaList}
        records={records}
      />
    </div>
  );
}

// Icon helper jika CalendarRange tidak langsung ditemukan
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

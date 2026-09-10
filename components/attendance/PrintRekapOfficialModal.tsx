'use client';

import React from 'react';
import { Siswa, AttendanceRecord, User } from '@/types';
import { Printer, X, FileText, Download } from 'lucide-react';
import { formatTanggalIndo } from '@/lib/utils/helper';

interface PrintRekapOfficialModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  periodeLabel: string;
  kelasLabel: string;
  bulan: string; // YYYY-MM
  listSiswa: Siswa[];
  records: AttendanceRecord[];
}

export default function PrintRekapOfficialModal({
  isOpen,
  onClose,
  currentUser,
  periodeLabel,
  kelasLabel,
  bulan,
  listSiswa,
  records,
}: PrintRekapOfficialModalProps) {
  if (!isOpen) return null;

  // Hitung jumlah hari dalam bulan terpilih
  const [yearStr, monthStr] = (bulan || '2026-09').split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  // Buat mapping catatan presensi: key = `${siswaId}_${YYYY-MM-DD}` => status
  const attendanceMap = new Map<string, 'HADIR' | 'IZIN' | 'SAKIT' | 'ALPA'>();
  records.forEach((r) => {
    attendanceMap.set(`${r.siswaId}_${r.tanggal}`, r.status);
  });

  // Hitung agregasi per siswa untuk tabel
  const matrixRows = listSiswa.map((siswa, idx) => {
    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alpa = 0;

    const dayStatuses: { [day: number]: string } = {};

    daysArray.forEach((d) => {
      const dayFormatted = d < 10 ? `0${d}` : `${d}`;
      const dateKey = `${yearStr}-${monthStr}-${dayFormatted}`;
      const status = attendanceMap.get(`${siswa.id}_${dateKey}`);

      if (status === 'HADIR') {
        hadir++;
        dayStatuses[d] = 'H';
      } else if (status === 'IZIN') {
        izin++;
        dayStatuses[d] = 'I';
      } else if (status === 'SAKIT') {
        sakit++;
        dayStatuses[d] = 'S';
      } else if (status === 'ALPA') {
        alpa++;
        dayStatuses[d] = 'A';
      } else {
        // Cek apakah hari Minggu
        const dayOfWeek = new Date(year, month - 1, d).getDay();
        dayStatuses[d] = dayOfWeek === 0 ? 'M' : '-';
      }
    });

    const totalRecorded = hadir + izin + sakit + alpa;
    const persentase = totalRecorded > 0 ? Math.round((hadir / totalRecorded) * 100) : 0;

    return {
      no: idx + 1,
      siswa,
      dayStatuses,
      hadir,
      izin,
      sakit,
      alpa,
      persentase,
    };
  });

  const handlePrint = () => {
    window.print();
  };

  const todayDateFormatted = formatTanggalIndo(new Date().toISOString().split('T')[0]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in print:p-0 print:m-0 print:static print:bg-white print:backdrop-blur-none">
      <div className="bg-white rounded-3xl p-4 sm:p-8 max-w-6xl w-full shadow-2xl border border-slate-200 max-h-[95vh] flex flex-col print:max-w-none print:max-h-none print:shadow-none print:border-none print:rounded-none print:p-4">
        {/* Modal Action Bar (Hidden during print) */}
        <div className="no-print flex items-center justify-between pb-4 border-b border-slate-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Pratinjau Cetak Laporan PDF Berkop Resmi
              </h3>
              <p className="text-xs text-slate-500">
                Format resmi SMP PGRI 1 Japah dengan Kop Surat & Lembar Pengesahan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-2xl flex items-center gap-2 shadow-md transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Sekarang (Ctrl + P)</span>
            </button>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* =========================================================================
            DOKUMEN RESMI BERKOP (PRINTABLE AREA)
            ========================================================================= */}
        <div className="overflow-y-auto overflow-x-auto py-6 flex-1 print:overflow-visible print:p-0">
          <div className="max-w-5xl mx-auto bg-white p-2 sm:p-6 print:p-0 text-slate-900 text-xs">
            {/* KOP SURAT RESMI */}
            <div className="flex items-center gap-4 border-b-4 border-double border-black pb-3 mb-4">
              <div className="w-20 h-20 flex-shrink-0 flex items-center justify-center">
                <img
                  src="/icons/logo.png"
                  alt="Logo PGRI"
                  className="w-18 h-18 object-contain"
                />
              </div>

              <div className="text-center flex-1 pr-12">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 leading-tight">
                  YAYASAN PEMBINA LEMBAGA PENDIDIKAN DASAR DAN MENENGAH PERSATUAN GURU REPUBLIK INDONESIA
                </h4>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800 leading-tight">
                  YPLP DASMEN PGRI KABUPATEN BLORA
                </h3>
                <h1 className="text-xl font-black uppercase tracking-widest text-black my-0.5 leading-tight font-serif">
                  SMP PGRI 1 JAPAH
                </h1>
                <p className="text-[10px] font-semibold text-slate-600 leading-tight">
                  NPSN: 20314902 • Status Akreditasi: B
                </p>
                <p className="text-[10px] text-slate-600 leading-tight mt-0.5">
                  Alamat: Jl. Raya Japah - Ngawen KM 1, Kec. Japah, Kab. Blora, Jawa Tengah 58257
                </p>
              </div>
            </div>

            {/* JUDUL DOKUMEN & PARAMETER */}
            <div className="text-center mb-5">
              <h2 className="text-sm font-black uppercase tracking-wider underline">
                LAPORAN REKAPITULASI PRESENSI SISWA (BULANAN)
              </h2>
              <div className="flex justify-center items-center gap-4 text-xs font-semibold text-slate-700 mt-1">
                <span>Periode: <strong>{periodeLabel}</strong></span>
                <span>•</span>
                <span>Kelas: <strong>{kelasLabel}</strong></span>
                <span>•</span>
                <span>Tahun Pelajaran: <strong>2026/2027</strong></span>
              </div>
            </div>

            {/* TABEL MATRIX 1 - 31 */}
            <div className="overflow-x-auto border border-black mb-6">
              <table className="w-full text-left border-collapse text-[10px]">
                <thead>
                  <tr className="bg-slate-100 text-center font-bold border-b border-black">
                    <th rowSpan={2} className="border-r border-black p-1 w-6">No</th>
                    <th rowSpan={2} className="border-r border-black p-1 text-left min-w-[70px]">NISN</th>
                    <th rowSpan={2} className="border-r border-black p-1 text-left min-w-[130px]">Nama Siswa</th>
                    <th rowSpan={2} className="border-r border-black p-1 w-7">L/P</th>
                    <th colSpan={daysInMonth} className="border-r border-black p-1">
                      Tanggal Presensi ({periodeLabel})
                    </th>
                    <th colSpan={4} className="border-r border-black p-1">Rekap</th>
                    <th rowSpan={2} className="p-1 w-10">%</th>
                  </tr>
                  <tr className="bg-slate-50 text-center font-bold border-b border-black text-[9px]">
                    {daysArray.map((d) => {
                      const isSunday = new Date(year, month - 1, d).getDay() === 0;
                      return (
                        <th
                          key={d}
                          className={`border-r border-black p-0.5 w-5 ${
                            isSunday ? 'bg-slate-200 font-extrabold text-red-600' : ''
                          }`}
                        >
                          {d}
                        </th>
                      );
                    })}
                    <th className="border-r border-black p-0.5 w-5 text-emerald-800">H</th>
                    <th className="border-r border-black p-0.5 w-5 text-blue-800">I</th>
                    <th className="border-r border-black p-0.5 w-5 text-amber-800">S</th>
                    <th className="border-r border-black p-0.5 w-5 text-red-800">A</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black">
                  {matrixRows.length === 0 ? (
                    <tr>
                      <td colSpan={daysInMonth + 9} className="p-4 text-center text-slate-500">
                        Tidak ada data siswa untuk ditampilkan
                      </td>
                    </tr>
                  ) : (
                    matrixRows.map((row) => (
                      <tr key={row.siswa.id} className="text-center hover:bg-slate-50">
                        <td className="border-r border-black p-1 font-mono">{row.no}</td>
                        <td className="border-r border-black p-1 text-left font-mono font-semibold">
                          {row.siswa.nisn}
                        </td>
                        <td className="border-r border-black p-1 text-left font-bold truncate max-w-[140px]">
                          {row.siswa.nama}
                        </td>
                        <td className="border-r border-black p-1">{row.siswa.jenisKelamin}</td>

                        {/* Tanggal 1..daysInMonth */}
                        {daysArray.map((d) => {
                          const status = row.dayStatuses[d];
                          const isSunday = status === 'M';
                          return (
                            <td
                              key={d}
                              className={`border-r border-black p-0.5 font-bold ${
                                isSunday
                                  ? 'bg-slate-200 text-red-600'
                                  : status === 'H'
                                  ? 'text-emerald-700'
                                  : status === 'I'
                                  ? 'text-blue-700 bg-blue-50/50'
                                  : status === 'S'
                                  ? 'text-amber-700 bg-amber-50/50'
                                  : status === 'A'
                                  ? 'text-red-700 bg-red-50/50 font-black'
                                  : 'text-slate-300'
                              }`}
                            >
                              {isSunday ? '•' : status === '-' ? '' : status}
                            </td>
                          );
                        })}

                        {/* Rekap H, I, S, A, % */}
                        <td className="border-r border-black p-1 font-bold text-emerald-800">
                          {row.hadir || '-'}
                        </td>
                        <td className="border-r border-black p-1 font-bold text-blue-800">
                          {row.izin || '-'}
                        </td>
                        <td className="border-r border-black p-1 font-bold text-amber-800">
                          {row.sakit || '-'}
                        </td>
                        <td className="border-r border-black p-1 font-bold text-red-800">
                          {row.alpa || '-'}
                        </td>
                        <td className="p-1 font-extrabold">{row.persentase}%</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* KETERANGAN KODE */}
            <div className="flex items-center gap-4 text-[10px] text-slate-600 mb-8 border-b border-dashed border-slate-300 pb-2">
              <span className="font-bold">Keterangan:</span>
              <span className="flex items-center gap-1">
                <strong className="text-emerald-700">H</strong> = Hadir
              </span>
              <span className="flex items-center gap-1">
                <strong className="text-blue-700">I</strong> = Izin
              </span>
              <span className="flex items-center gap-1">
                <strong className="text-amber-700">S</strong> = Sakit
              </span>
              <span className="flex items-center gap-1">
                <strong className="text-red-700">A</strong> = Alpa / Tanpa Keterangan
              </span>
              <span className="flex items-center gap-1">
                <strong className="text-slate-500">•</strong> = Libur / Akhir Pekan
              </span>
            </div>

            {/* LEMBAR PENGESAHAN / TANDA TANGAN */}
            <div className="grid grid-cols-2 gap-8 text-center pt-2 print:break-inside-avoid">
              <div>
                <p className="font-medium text-slate-700">Mengetahui,</p>
                <p className="font-bold text-slate-900">Kepala SMP PGRI 1 Japah</p>
                <div className="h-20" /> {/* Ruang tanda tangan & cap */}
                <p className="font-black text-slate-900 underline uppercase">
                  SUJATMIKO, S.Pd.
                </p>
                <p className="text-[10px] text-slate-600 font-mono">
                  NIP. 197501012000121001
                </p>
              </div>

              <div>
                <p className="font-medium text-slate-700">Japah, {todayDateFormatted}</p>
                <p className="font-bold text-slate-900">
                  Wali Kelas {kelasLabel !== 'Semua Kelas' ? kelasLabel : ' / Guru Pembina'}
                </p>
                <div className="h-20" /> {/* Ruang tanda tangan */}
                <p className="font-black text-slate-900 underline uppercase">
                  {currentUser?.nama || 'GURU WALI KELAS'}
                </p>
                <p className="text-[10px] text-slate-600 font-mono">
                  NIP. {currentUser?.username || '-'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

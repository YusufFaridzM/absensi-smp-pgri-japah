import * as XLSX from 'xlsx';
import { AttendanceRecord, TeacherAttendanceRecord } from '@/types';

export interface StudentAggregation {
  siswaId: string;
  nisn: string;
  nama: string;
  kelas: string;
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
  totalHadir: number;
  totalPresensi: number;
  persentase: number;
}

export interface TeacherAggregation {
  userId: string;
  nama: string;
  username: string;
  role: string;
  hadir: number;
  izin: number;
  sakit: number;
  totalHadir: number;
  totalPresensi: number;
  persentase: number;
}

// Helper untuk men-download file CSV dengan BOM UTF-8 dan pemisah titik koma (;)
export function downloadCsvWithBom(filename: string, headers: string[], rows: (string | number)[][]) {
  // Gunakan pemisah semicolon (;) yang merupakan standar Windows/Excel di Indonesia
  // dan tambahkan penanda sep=; di awal agar Excel langsung mengenali pemisah kolom
  const formatCell = (val: string | number) => {
    const str = String(val ?? '');
    // Jika mengandung semicolon, kutip, atau newline, bungkus dengan tanda kutip ganda
    if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map(formatCell).join(';');
  const dataLines = rows.map((row) => row.map(formatCell).join(';'));
  const csvText = 'sep=;\r\n' + [headerLine, ...dataLines].join('\r\n');

  // Tambahkan UTF-8 BOM (\uFEFF)
  const blob = new Blob(['\uFEFF' + csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Ekspor Rekap Siswa ke Excel (.xlsx)
export function exportRekapSiswaToExcel({
  records,
  aggregations,
  periodeLabel,
  kelasLabel,
  isMonthly,
}: {
  records: AttendanceRecord[];
  aggregations?: StudentAggregation[];
  periodeLabel: string;
  kelasLabel: string;
  isMonthly: boolean;
}) {
  const wb = XLSX.utils.book_new();

  if (isMonthly && aggregations && aggregations.length > 0) {
    // 1. Sheet Rekapitulasi Bulanan
    const summarySheetData: any[][] = [
      ['SMP PGRI 1 JAPAH'],
      ['LAPORAN REKAPITULASI PRESENSI SISWA'],
      [`Periode: ${periodeLabel} | Kelas: ${kelasLabel}`],
      [], // Baris kosong pemisah
      [
        'No',
        'NISN',
        'Nama Siswa',
        'Kelas',
        'Hadir (H)',
        'Izin (I)',
        'Sakit (S)',
        'Alpa (A)',
        'Total Kehadiran',
        '% Kehadiran',
      ],
    ];

    aggregations.forEach((item, index) => {
      summarySheetData.push([
        index + 1,
        item.nisn,
        item.nama,
        item.kelas,
        item.hadir,
        item.izin,
        item.sakit,
        item.alpa,
        item.hadir,
        `${item.persentase}%`,
      ]);
    });

    const wsSummary = XLSX.utils.aoa_to_sheet(summarySheetData);
    wsSummary['!cols'] = [
      { wch: 6 },  // No
      { wch: 16 }, // NISN
      { wch: 32 }, // Nama Siswa
      { wch: 10 }, // Kelas
      { wch: 12 }, // Hadir
      { wch: 10 }, // Izin
      { wch: 10 }, // Sakit
      { wch: 10 }, // Alpa
      { wch: 16 }, // Total Kehadiran
      { wch: 14 }, // % Kehadiran
    ];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekap Bulanan Siswa');

    // 2. Sheet Log Detail Harian
    const detailSheetData: any[][] = [
      ['SMP PGRI 1 JAPAH'],
      ['LOG DETAIL CATATAN PRESENSI SISWA'],
      [`Periode: ${periodeLabel} | Kelas: ${kelasLabel}`],
      [],
      [
        'No',
        'Tanggal',
        'Waktu',
        'NISN',
        'Nama Siswa',
        'Kelas',
        'Status',
        'Keterangan',
        'Dicatat Oleh',
      ],
    ];

    records.forEach((r, idx) => {
      detailSheetData.push([
        idx + 1,
        r.tanggal,
        r.waktu,
        r.nisn,
        r.nama,
        r.kelas,
        r.status,
        r.keterangan || '-',
        r.recordedBy || 'Sistem',
      ]);
    });

    const wsDetail = XLSX.utils.aoa_to_sheet(detailSheetData);
    wsDetail['!cols'] = [
      { wch: 6 },  // No
      { wch: 14 }, // Tanggal
      { wch: 10 }, // Waktu
      { wch: 16 }, // NISN
      { wch: 32 }, // Nama
      { wch: 10 }, // Kelas
      { wch: 12 }, // Status
      { wch: 25 }, // Keterangan
      { wch: 22 }, // Dicatat Oleh
    ];
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Log Harian');
  } else {
    // Mode Harian: 1 Sheet Presensi Harian
    const dailySheetData: any[][] = [
      ['SMP PGRI 1 JAPAH'],
      ['DAFTAR PRESENSI SISWA'],
      [`Tanggal: ${periodeLabel} | Kelas: ${kelasLabel}`],
      [],
      [
        'No',
        'Tanggal',
        'Waktu',
        'NISN',
        'Nama Siswa',
        'Kelas',
        'Status',
        'Keterangan',
        'Dicatat Oleh',
      ],
    ];

    records.forEach((r, idx) => {
      dailySheetData.push([
        idx + 1,
        r.tanggal,
        r.waktu,
        r.nisn,
        r.nama,
        r.kelas,
        r.status,
        r.keterangan || '-',
        r.recordedBy || 'Sistem',
      ]);
    });

    const wsDaily = XLSX.utils.aoa_to_sheet(dailySheetData);
    wsDaily['!cols'] = [
      { wch: 6 },
      { wch: 14 },
      { wch: 10 },
      { wch: 16 },
      { wch: 32 },
      { wch: 10 },
      { wch: 12 },
      { wch: 25 },
      { wch: 22 },
    ];
    XLSX.utils.book_append_sheet(wb, wsDaily, 'Presensi Siswa');
  }

  const safePeriode = periodeLabel.replace(/[/\\?%*:|"<>]/g, '_').trim();
  const safeKelas = kelasLabel.replace(/[/\\?%*:|"<>]/g, '_').trim();
  const fileName = `Rekap_Presensi_Siswa_SMP_PGRI_Japah_${safePeriode}_${safeKelas}.xlsx`;

  XLSX.writeFile(wb, fileName);
}

// Ekspor Rekap Guru & Staf ke Excel (.xlsx)
export function exportRekapGuruToExcel({
  records,
  aggregations,
  periodeLabel,
  isMonthly,
}: {
  records: TeacherAttendanceRecord[];
  aggregations?: TeacherAggregation[];
  periodeLabel: string;
  isMonthly: boolean;
}) {
  const wb = XLSX.utils.book_new();

  if (isMonthly && aggregations && aggregations.length > 0) {
    // 1. Sheet Rekap Bulanan Guru
    const summarySheetData: any[][] = [
      ['SMP PGRI 1 JAPAH'],
      ['LAPORAN REKAPITULASI PRESENSI GURU & STAF'],
      [`Periode: ${periodeLabel}`],
      [],
      [
        'No',
        'Nama Guru / Staf',
        'NIP / Username',
        'Jabatan / Peran',
        'Hadir (H)',
        'Izin (I)',
        'Sakit (S)',
        'Total Hadir',
        '% Kehadiran',
      ],
    ];

    aggregations.forEach((item, index) => {
      summarySheetData.push([
        index + 1,
        item.nama,
        item.username,
        item.role === 'kepala_sekolah'
          ? 'Kepala Sekolah'
          : item.role === 'wali_kelas'
          ? 'Wali Kelas'
          : 'Guru Mapel',
        item.hadir,
        item.izin,
        item.sakit,
        item.hadir,
        `${item.persentase}%`,
      ]);
    });

    const wsSummary = XLSX.utils.aoa_to_sheet(summarySheetData);
    wsSummary['!cols'] = [
      { wch: 6 },  // No
      { wch: 32 }, // Nama
      { wch: 18 }, // NIP
      { wch: 18 }, // Jabatan
      { wch: 12 }, // Hadir
      { wch: 10 }, // Izin
      { wch: 10 }, // Sakit
      { wch: 14 }, // Total Hadir
      { wch: 14 }, // % Kehadiran
    ];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekap Bulanan Guru');

    // 2. Sheet Log Detail Harian
    const detailSheetData: any[][] = [
      ['SMP PGRI 1 JAPAH'],
      ['LOG DETAIL PRESENSI GURU & STAF'],
      [`Periode: ${periodeLabel}`],
      [],
      [
        'No',
        'Tanggal',
        'Jam Masuk',
        'Nama Guru / Staf',
        'NIP / Username',
        'Jabatan / Peran',
        'Status',
        'Keterangan',
      ],
    ];

    records.forEach((r, idx) => {
      detailSheetData.push([
        idx + 1,
        r.tanggal,
        r.waktu,
        r.nama,
        r.username,
        r.role === 'kepala_sekolah'
          ? 'Kepala Sekolah'
          : r.role === 'wali_kelas'
          ? 'Wali Kelas'
          : 'Guru Mapel',
        r.status,
        r.keterangan || '-',
      ]);
    });

    const wsDetail = XLSX.utils.aoa_to_sheet(detailSheetData);
    wsDetail['!cols'] = [
      { wch: 6 },
      { wch: 14 },
      { wch: 12 },
      { wch: 32 },
      { wch: 18 },
      { wch: 18 },
      { wch: 12 },
      { wch: 25 },
    ];
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Detail Log Harian');
  } else {
    // Mode Harian
    const dailySheetData: any[][] = [
      ['SMP PGRI 1 JAPAH'],
      ['DAFTAR PRESENSI GURU & STAF'],
      [`Tanggal: ${periodeLabel}`],
      [],
      [
        'No',
        'Tanggal',
        'Jam Masuk',
        'Nama Guru / Staf',
        'NIP / Username',
        'Jabatan / Peran',
        'Status',
        'Keterangan',
      ],
    ];

    records.forEach((r, idx) => {
      dailySheetData.push([
        idx + 1,
        r.tanggal,
        r.waktu,
        r.nama,
        r.username,
        r.role === 'kepala_sekolah'
          ? 'Kepala Sekolah'
          : r.role === 'wali_kelas'
          ? 'Wali Kelas'
          : 'Guru Mapel',
        r.status,
        r.keterangan || '-',
      ]);
    });

    const wsDaily = XLSX.utils.aoa_to_sheet(dailySheetData);
    wsDaily['!cols'] = [
      { wch: 6 },
      { wch: 14 },
      { wch: 12 },
      { wch: 32 },
      { wch: 18 },
      { wch: 18 },
      { wch: 12 },
      { wch: 25 },
    ];
    XLSX.utils.book_append_sheet(wb, wsDaily, 'Presensi Guru');
  }

  const safePeriode = periodeLabel.replace(/[/\\?%*:|"<>]/g, '_').trim();
  const fileName = `Rekap_Presensi_Guru_SMP_PGRI_Japah_${safePeriode}.xlsx`;

  XLSX.writeFile(wb, fileName);
}

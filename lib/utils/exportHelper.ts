import * as XLSX from 'xlsx';
import { AttendanceRecord, TeacherAttendanceRecord, Siswa } from '@/types';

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

export function exportRekapSiswaToExcel({
  records,
  aggregations,
  listSiswa,
  unrecordedStudents,
  bulanString,
  periodeLabel,
  kelasLabel,
  isMonthly,
}: {
  records: AttendanceRecord[];
  aggregations?: StudentAggregation[];
  listSiswa?: Siswa[];
  unrecordedStudents?: Siswa[];
  bulanString?: string; // YYYY-MM
  periodeLabel: string;
  kelasLabel: string;
  isMonthly: boolean;
}) {
  const wb = XLSX.utils.book_new();

  if (isMonthly && aggregations && aggregations.length > 0) {
    // 1. Sheet Rekapitulasi Bulanan (Format Ringkasan Agregasi)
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
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Rekap Bulanan');

    // 2. Sheet Matrix Presensi 1-31 Hari (Buku Induk Absensi Siswa)
    if (bulanString) {
      const [yearStr, monthStr] = bulanString.split('-');
      const y = parseInt(yearStr, 10);
      const m = parseInt(monthStr, 10);
      const daysCount = new Date(y, m, 0).getDate();

      // Mapping status presensi
      const attMap = new Map<string, string>();
      records.forEach((r) => {
        attMap.set(`${r.siswaId}_${r.tanggal}`, r.status);
      });

      const dayHeaders: string[] = [];
      for (let d = 1; d <= daysCount; d++) {
        dayHeaders.push(String(d));
      }

      const matrixSheetData: any[][] = [
        ['SMP PGRI 1 JAPAH'],
        ['BUKU REKAPITULASI PRESENSI SISWA MATRIX (1 - 31)'],
        [`Periode: ${periodeLabel} | Kelas: ${kelasLabel}`],
        [],
        [
          'No',
          'NISN',
          'Nama Siswa',
          'Kelas',
          ...dayHeaders,
          'Total H',
          'Total I',
          'Total S',
          'Total A',
          '% Kehadiran',
        ],
      ];

      const studentsSource = listSiswa && listSiswa.length > 0 
        ? listSiswa 
        : aggregations.map(a => ({ id: a.siswaId, nisn: a.nisn, nama: a.nama, kelas: a.kelas }));

      studentsSource.forEach((st, idx) => {
        let h = 0, i = 0, s = 0, a = 0;
        const daysValues: string[] = [];

        for (let d = 1; d <= daysCount; d++) {
          const dayFormatted = d < 10 ? `0${d}` : `${d}`;
          const dateKey = `${yearStr}-${monthStr}-${dayFormatted}`;
          const status = attMap.get(`${st.id}_${dateKey}`);

          if (status === 'HADIR') {
            h++;
            daysValues.push('H');
          } else if (status === 'IZIN') {
            i++;
            daysValues.push('I');
          } else if (status === 'SAKIT') {
            s++;
            daysValues.push('S');
          } else if (status === 'ALPA') {
            a++;
            daysValues.push('A');
          } else {
            const isSunday = new Date(y, m - 1, d).getDay() === 0;
            daysValues.push(isSunday ? 'M' : '-');
          }
        }

        const totalPres = h + i + s + a;
        const pct = totalPres > 0 ? `${Math.round((h / totalPres) * 100)}%` : '0%';

        matrixSheetData.push([
          idx + 1,
          st.nisn,
          st.nama,
          st.kelas,
          ...daysValues,
          h,
          i,
          s,
          a,
          pct,
        ]);
      });

      const wsMatrix = XLSX.utils.aoa_to_sheet(matrixSheetData);
      XLSX.utils.book_append_sheet(wb, wsMatrix, 'Matrix Presensi 1-31');
    }

    // 2. Sheet Log Detail Harian
    const detailSheetData: any[][] = [
      ['SMP PGRI 1 JAPAH'],
      ['LOG DETAIL CATATAN PRESENSI SISWA'],
      [`Periode: ${periodeLabel} | Kelas: ${kelasLabel}`],
      [],
      [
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
      ],
    ];

    records.forEach((r, idx) => {
      detailSheetData.push([
        idx + 1,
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
    });

    const wsDetail = XLSX.utils.aoa_to_sheet(detailSheetData);
    wsDetail['!cols'] = [
      { wch: 6 },  // No
      { wch: 14 }, // Tanggal
      { wch: 12 }, // Jam Masuk
      { wch: 12 }, // Jam Pulang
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
        'Jam Masuk',
        'Jam Pulang',
        'NISN',
        'Nama Siswa',
        'Kelas',
        'Status',
        'Keterangan',
        'Dicatat Oleh',
      ],
    ];

    let rowNum = 1;
    records.forEach((r) => {
      dailySheetData.push([
        rowNum++,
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
    });

    // Tambahkan siswa yang belum presensi pada hari tersebut
    if (unrecordedStudents && unrecordedStudents.length > 0) {
      unrecordedStudents.forEach((s) => {
        dailySheetData.push([
          rowNum++,
          periodeLabel,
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

    const wsDaily = XLSX.utils.aoa_to_sheet(dailySheetData);
    wsDaily['!cols'] = [
      { wch: 6 },  // No
      { wch: 14 }, // Tanggal
      { wch: 12 }, // Jam Masuk
      { wch: 12 }, // Jam Pulang
      { wch: 16 }, // NISN
      { wch: 32 }, // Nama
      { wch: 10 }, // Kelas
      { wch: 12 }, // Status
      { wch: 25 }, // Keterangan
      { wch: 22 }, // Dicatat Oleh
    ];
    XLSX.utils.book_append_sheet(wb, wsDaily, 'Presensi Harian');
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
  unrecordedTeachers,
  periodeLabel,
  isMonthly,
}: {
  records: TeacherAttendanceRecord[];
  aggregations?: TeacherAggregation[];
  unrecordedTeachers?: any[];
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
        'Total Kehadiran',
        'Status / Keterangan',
      ],
    ];

    aggregations.forEach((item, index) => {
      const statusLabel =
        item.hadir > 0
          ? `Aktif Mengajar (${item.hadir} Hari)`
          : item.izin > 0 || item.sakit > 0
          ? `Izin/Sakit (${item.izin + item.sakit}x)`
          : 'Tidak Ada Jadwal Bulan Ini';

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
        statusLabel,
      ]);
    });

    const wsSummary = XLSX.utils.aoa_to_sheet(summarySheetData);
    wsSummary['!cols'] = [
      { wch: 6 },  // No
      { wch: 34 }, // Nama
      { wch: 18 }, // NIP
      { wch: 18 }, // Jabatan
      { wch: 12 }, // Hadir
      { wch: 10 }, // Izin
      { wch: 10 }, // Sakit
      { wch: 16 }, // Total Kehadiran
      { wch: 28 }, // Status / Keterangan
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
        'Jam Pulang',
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
        r.waktuPulang || '-',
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
      { wch: 6 },  // No
      { wch: 14 }, // Tanggal
      { wch: 12 }, // Jam Masuk
      { wch: 12 }, // Jam Pulang
      { wch: 34 }, // Nama Guru
      { wch: 18 }, // NIP / Username
      { wch: 18 }, // Jabatan
      { wch: 12 }, // Status
      { wch: 28 }, // Keterangan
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
        'Jam Pulang',
        'Nama Guru / Staf',
        'NIP / Username',
        'Jabatan / Peran',
        'Status',
        'Keterangan',
      ],
    ];

    let rowNum = 1;
    records.forEach((r) => {
      dailySheetData.push([
        rowNum++,
        r.tanggal,
        r.waktu,
        r.waktuPulang || '-',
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

    // Tambahkan guru yang lepas piket / tidak ada jadwal hari ini
    if (unrecordedTeachers && unrecordedTeachers.length > 0) {
      unrecordedTeachers.forEach((g) => {
        dailySheetData.push([
          rowNum++,
          periodeLabel,
          '-',
          '-',
          g.nama,
          g.username || '-',
          g.role === 'kepala_sekolah'
            ? 'Kepala Sekolah'
            : g.role === 'wali_kelas'
            ? 'Wali Kelas'
            : 'Guru Mapel',
          'TIDAK ADA JADWAL',
          'Lepas Piket / Bebas Jam',
        ]);
      });
    }

    const wsDaily = XLSX.utils.aoa_to_sheet(dailySheetData);
    wsDaily['!cols'] = [
      { wch: 6 },  // No
      { wch: 14 }, // Tanggal
      { wch: 12 }, // Jam Masuk
      { wch: 12 }, // Jam Pulang
      { wch: 34 }, // Nama Guru
      { wch: 18 }, // NIP / Username
      { wch: 18 }, // Jabatan
      { wch: 20 }, // Status
      { wch: 28 }, // Keterangan
    ];
    XLSX.utils.book_append_sheet(wb, wsDaily, 'Presensi Guru');
  }

  const safePeriode = periodeLabel.replace(/[/\\?%*:|"<>]/g, '_').trim();
  const fileName = `Rekap_Presensi_Guru_SMP_PGRI_Japah_${safePeriode}.xlsx`;

  XLSX.writeFile(wb, fileName);
}

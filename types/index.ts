export type UserRole = 'admin' | 'kepala_sekolah' | 'guru' | 'wali_kelas';

export interface User {
  id: string;
  username: string; // NIP atau Username
  nama: string;
  mapel?: string;
  noHp?: string;
  role: UserRole;
  kelasWali?: string; // e.g. "7", "8", "9", "7A", "8B", etc.
  isAdmin: boolean;
  fotoUrl?: string;
  createdAt: string;
}

export interface Siswa {
  id: string;
  nisn: string;
  nama: string;
  kelas: string;
  jenisKelamin: 'L' | 'P';
  qrCode: string;
  status: 'AKTIF' | 'NONAKTIF';
}

export type AttendanceStatus = 'HADIR' | 'IZIN' | 'SAKIT' | 'ALPA';

export interface AttendanceRecord {
  id: string;
  siswaId: string;
  nisn: string;
  nama: string;
  kelas: string;
  tanggal: string; // YYYY-MM-DD
  waktu: string;   // HH:mm:ss (Jam Masuk)
  waktuPulang?: string; // HH:mm:ss (Jam Pulang)
  status: AttendanceStatus;
  keterangan?: string;
  recordedBy: string;
}

export interface AttendanceSummary {
  totalSiswa: number;
  totalHadir: number;
  totalIzin: number;
  totalSakit: number;
  totalAlpa: number;
  totalBelumAbsen?: number;
  persentaseKehadiran: number;
}

export interface TeacherAttendanceRecord {
  id: string;
  userId: string;
  nama: string;
  username: string;
  role: string;
  mapel?: string;
  tanggal: string; // YYYY-MM-DD
  waktu: string;   // HH:mm:ss (Jam Masuk)
  waktuPulang?: string; // HH:mm:ss (Jam Pulang)
  status: AttendanceStatus;
  keterangan?: string;
}

export interface TeacherAttendanceSummary {
  totalGuru: number;
  totalHadir: number;
  totalIzin: number;
  totalSakit: number;
  totalBelumAbsen?: number;
  guruHadirUnik?: number;
  persentaseKehadiran: number;
}

export interface SchoolSettings {
  namaSekolah: string;
  npsn: string;
  alamat: string;
  jamMasuk: string; // e.g. "07:00"
  toleransiMenit: number; // e.g. 15
  jamPulang: string; // e.g. "13:30"
  hariLibur: string[]; // e.g. ["2026-08-17", "2026-12-25"]
  liburAkhirPekan: boolean; // Minggu / Sabtu
}


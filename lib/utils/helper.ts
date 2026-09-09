import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getTodayDateString(): string {
  // Selalu gunakan zona waktu Asia/Jakarta (WIB, UTC+7) agar reset presensi tepat jam 00:00:00 WIB
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}

export function getMonthDateRange(yearMonth: string): { startDate: string; endDate: string } {
  if (!yearMonth) {
    const today = getTodayDateString();
    return { startDate: today, endDate: today };
  }
  const parts = yearMonth.split('-');
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  // new Date(y, m, 0) menghasilkan tanggal terakhir bulan m (misal: 30 untuk Sept, 28/29 untuk Feb)
  const lastDay = new Date(y, m, 0).getDate();
  const startDate = `${yearMonth}-01`;
  const endDate = `${yearMonth}-${String(lastDay).padStart(2, '0')}`;
  return { startDate, endDate };
}

export function getCurrentMonthString(): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
    }).format(new Date());
    // en-CA format is YYYY-MM
    return formatted.slice(0, 7);
  } catch {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }
}

export function formatBulanIndo(yearMonthStr: string): string {
  if (!yearMonthStr) return '-';
  const parts = yearMonthStr.split('-');
  if (parts.length < 2) return yearMonthStr;
  const year = parts[0];
  const month = parseInt(parts[1], 10);

  const namaBulan = [
    '',
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];

  return `${namaBulan[month] || ''} ${year}`;
}

export function getCurrentTimeString(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }
}

export function formatTanggalIndo(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);

  const namaBulan = [
    '',
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];

  return `${day} ${namaBulan[month] || ''} ${year}`;
}

import { SchoolSettings } from '@/types';

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  namaSekolah: 'SMP PGRI 1 JAPAH',
  npsn: '20315201',
  alamat: 'Jl. Raya Japah - Todanan, Japah, Kabupaten Blora',
  jamMasuk: '07:00',
  toleransiMenit: 15,
  jamPulang: '13:30',
  hariLibur: ['2026-08-17', '2026-12-25', '2026-01-01'],
  liburAkhirPekan: true,
};

export function getSchoolSettings(): SchoolSettings {
  if (typeof window === 'undefined') return DEFAULT_SCHOOL_SETTINGS;
  try {
    const saved = localStorage.getItem('school_settings_config');
    if (!saved) return DEFAULT_SCHOOL_SETTINGS;
    return { ...DEFAULT_SCHOOL_SETTINGS, ...JSON.parse(saved) };
  } catch {
    return DEFAULT_SCHOOL_SETTINGS;
  }
}

export function saveSchoolSettings(settings: SchoolSettings) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('school_settings_config', JSON.stringify(settings));
  } catch (e) {
    console.warn('Gagal menyimpan pengaturan sekolah:', e);
  }
}

export function checkIsLate(timeStr: string, settings?: SchoolSettings): boolean {
  const cfg = settings || getSchoolSettings();
  if (!timeStr) return false;

  const [hStr, mStr] = timeStr.split(':');
  const actualMinutes = parseInt(hStr, 10) * 60 + parseInt(mStr, 10);

  const [masukH, masukM] = cfg.jamMasuk.split(':');
  const limitMinutes = parseInt(masukH, 10) * 60 + parseInt(masukM, 10) + (cfg.toleransiMenit || 0);

  return actualMinutes > limitMinutes;
}


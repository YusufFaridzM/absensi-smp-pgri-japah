'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  QrCode,
  Barcode,
  Users,
  FileSpreadsheet,
  UserCircle,
  UserCheck,
  Users2,
  Settings,
} from 'lucide-react';
import { getAuthSession } from '@/lib/auth/session';
import { UserRole } from '@/types';

export default function BottomNav() {
  const pathname = usePathname();
  const [role, setRole] = useState<UserRole | null>(null);

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (session) {
        setRole(session.role);
      }
    }
    loadSession();
  }, [pathname]);

  // Sembunyikan navbar di halaman login & register & cetak-qr
  if (pathname === '/login' || pathname === '/register' || pathname === '/cetak-qr') {
    return null;
  }

  const getNavItems = () => {
    if (role === 'kepala_sekolah') {
      return [
        { label: 'Beranda', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Presensi', href: '/scan-guru', icon: UserCheck },
        { label: 'Rekap Guru', href: '/rekap-guru', icon: Users2 },
        { label: 'Rekap Siswa', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Data Murid', href: '/siswa', icon: Users },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    if (role === 'guru') {
      return [
        { label: 'Beranda', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Presensi', href: '/scan-guru', icon: UserCheck },
        { label: 'Scan Siswa', href: '/scan', icon: QrCode },
        { label: 'Rekap Siswa', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    if (role === 'wali_kelas') {
      return [
        { label: 'Beranda', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Presensi', href: '/scan-guru', icon: UserCheck },
        { label: 'Scan Siswa', href: '/scan', icon: QrCode },
        { label: 'Data Murid', href: '/siswa', icon: Users },
        { label: 'Rekap Siswa', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    // Role admin / default (6 Menu Ringkas & Proporsional)
    return [
      { label: 'Beranda', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Layar QR', href: '/qr-guru', icon: QrCode },
      { label: 'Rekap Siswa', href: '/rekap', icon: FileSpreadsheet },
      { label: 'Data Guru', href: '/guru', icon: Users2 },
      { label: 'Data Siswa', href: '/siswa', icon: Users },
      { label: 'Profil', href: '/profile', icon: UserCircle },
    ];
  };

  const navItems = getNavItems();

  return (
    <div className="fixed bottom-3 left-0 right-0 z-40 px-3 pointer-events-none no-print">
      <nav className="max-w-md md:max-w-xl mx-auto bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-2xl shadow-slate-900/15 rounded-3xl p-1.5 flex items-center justify-between gap-1 pointer-events-auto transition-all">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all duration-200 ease-out select-none active:scale-95 min-w-0 group ${
                isActive
                  ? 'bg-[#0f172a] text-white shadow-md shadow-slate-900/20'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100/70'
              }`}
            >
              <Icon
                className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 flex-shrink-0 ${
                  isActive ? 'scale-110 text-blue-400 stroke-[2.4]' : 'scale-100 stroke-[1.8]'
                }`}
              />
              <span
                className={`text-[9.5px] sm:text-[10.5px] font-black tracking-tight mt-1 truncate max-w-full leading-none transition-colors ${
                  isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-800'
                }`}
              >
                {item.label}
              </span>
              {isActive && (
                <span className="w-1 h-1 rounded-full bg-blue-400 mt-0.5" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

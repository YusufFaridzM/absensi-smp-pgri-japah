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
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Presensi', href: '/scan-guru', icon: UserCheck },
        { label: 'Rekap Guru', href: '/rekap-guru', icon: UserCheck },
        { label: 'Rekap Siswa', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Data Murid', href: '/siswa', icon: Users },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    if (role === 'guru') {
      return [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Presensi', href: '/scan-guru', icon: UserCheck },
        { label: 'Scan Siswa', href: '/scan', icon: QrCode },
        { label: 'Rekap', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    if (role === 'wali_kelas') {
      return [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Presensi', href: '/scan-guru', icon: UserCheck },
        { label: 'Scan Siswa', href: '/scan', icon: QrCode },
        { label: 'Data Murid', href: '/siswa', icon: Users },
        { label: 'Rekap', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    // Role admin / default
    return [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'QR Presensi', href: '/qr-guru', icon: QrCode },
      { label: 'Rekap Guru', href: '/rekap-guru', icon: UserCheck },
      { label: 'Rekap Siswa', href: '/rekap', icon: FileSpreadsheet },
      { label: 'Kelola Guru', href: '/guru', icon: Users2 },
      { label: 'Data Murid', href: '/siswa', icon: Users },
      { label: 'Profil', href: '/profile', icon: UserCircle },
    ];
  };

  const navItems = getNavItems();

  return (
    <div className="fixed bottom-4 left-0 right-0 z-40 px-3 pointer-events-none no-print">
      <nav className="max-w-md md:max-w-xl mx-auto bg-white/90 backdrop-blur-2xl border border-slate-200/90 shadow-2xl shadow-slate-900/15 rounded-full p-1.5 flex items-center justify-between pointer-events-auto transition-all">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex items-center justify-center h-10 px-3 rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-90 select-none ${
                isActive
                  ? 'bg-[#0f172a] text-white shadow-md shadow-slate-900/25'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100/70'
              }`}
            >
              <Icon
                className={`w-4 h-4 flex-shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isActive ? 'scale-110 stroke-[2.5]' : 'scale-100 stroke-2'
                }`}
              />
              <span
                className={`text-xs font-black whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isActive ? 'max-w-28 opacity-100 ml-1.5' : 'max-w-0 opacity-0 ml-0'
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

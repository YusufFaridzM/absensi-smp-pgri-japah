'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, QrCode, Users, FileSpreadsheet, UserCircle, UserCheck, Users2 } from 'lucide-react';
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

  // Sembunyikan navbar di halaman login & register
  if (pathname === '/login' || pathname === '/register' || pathname === '/cetak-qr') {
    return null;
  }

  const getNavItems = () => {
    if (role === 'kepala_sekolah') {
      return [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'QR Guru', href: '/qr-guru', icon: QrCode },
        { label: 'Data Murid', href: '/siswa', icon: Users },
        { label: 'Rekap', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    if (role === 'guru') {
      return [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Absen Guru', href: '/scan-guru', icon: UserCheck },
        { label: 'Scan Siswa', href: '/scan', icon: QrCode },
        { label: 'Riwayat', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    if (role === 'wali_kelas') {
      return [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Absen Guru', href: '/scan-guru', icon: UserCheck },
        { label: 'Scan Siswa', href: '/scan', icon: QrCode },
        { label: 'Data Murid', href: '/siswa', icon: Users },
        { label: 'Rekap', href: '/rekap', icon: FileSpreadsheet },
        { label: 'Profil', href: '/profile', icon: UserCircle },
      ];
    }

    // Role admin / default
    return [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Kelola Guru', href: '/guru', icon: Users2 },
      { label: 'Data Murid', href: '/siswa', icon: Users },
      { label: 'QR Guru', href: '/qr-guru', icon: QrCode },
      { label: 'Rekap', href: '/rekap', icon: FileSpreadsheet },
      { label: 'Profil', href: '/profile', icon: UserCircle },
    ];
  };

  const navItems = getNavItems();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg pb-[env(safe-area-inset-bottom)] no-print">
      <div className="max-w-md md:max-w-xl mx-auto flex justify-around items-center h-16 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center flex-1 min-w-[56px] min-h-[48px] px-1 py-1 rounded-2xl transition-all duration-200 ${
                isActive
                  ? 'text-blue-600 font-bold scale-105'
                  : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
            >
              <Icon className={`w-5 h-5 mb-1 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
              <span className="text-[11px] whitespace-nowrap overflow-hidden text-ellipsis">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

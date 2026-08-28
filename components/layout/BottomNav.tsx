'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  QrCode,
  Users,
  FileSpreadsheet,
  UserCircle,
  UserCheck,
  Users2,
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
    <div className="fixed bottom-4 left-0 right-0 z-40 px-3 pointer-events-none no-print">
      <nav className="max-w-md md:max-w-xl mx-auto bg-white/90 backdrop-blur-xl border border-slate-200/90 shadow-2xl shadow-slate-900/10 rounded-full px-2 py-1.5 flex items-center justify-around pointer-events-auto transition-all">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center justify-center gap-1.5 transition-all duration-300 ${
                isActive
                  ? 'bg-[#0f172a] text-white font-extrabold px-3.5 py-2 rounded-full shadow-md scale-105'
                  : 'text-slate-500 hover:text-slate-900 font-bold px-2.5 py-2 rounded-full hover:bg-slate-100/80'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
              {isActive && (
                <span className="text-xs whitespace-nowrap animate-fade-in">
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

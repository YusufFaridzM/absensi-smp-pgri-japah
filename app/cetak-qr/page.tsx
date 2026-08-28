'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { Siswa } from '@/types';
import CardPrintA4 from '@/components/qr/CardPrintA4';

export default function CetakQrPage() {
  const router = useRouter();
  const [listSiswa, setListSiswa] = useState<Siswa[]>([]);
  const [kelas, setKelas] = useState<string>('ALL');

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }

      const defaultKelas = session.role === 'wali_kelas' && session.kelasWali ? session.kelasWali : 'ALL';
      setKelas(defaultKelas);
      loadSiswa(defaultKelas);
    }
    loadSession();
  }, [router]);

  const loadSiswa = async (k: string) => {
    const data = await dbRepository.getAllSiswa(k);
    setListSiswa(data);
  };

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <CardPrintA4 listSiswa={listSiswa} filterKelas={kelas} />
    </div>
  );
}

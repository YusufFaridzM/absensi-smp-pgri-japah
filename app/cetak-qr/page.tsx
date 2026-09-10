'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { Siswa, User } from '@/types';
import CardPrintA4 from '@/components/qr/CardPrintA4';

function CetakQrContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<User | null>(null);
  const [listSiswa, setListSiswa] = useState<Siswa[]>([]);
  const [kelas, setKelas] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }

      setUser(session);

      // Prioritas query param ?kelas=...
      const paramKelas = searchParams.get('kelas');
      let initialKelas = 'ALL';

      if (paramKelas) {
        initialKelas = paramKelas;
      } else if (session.role === 'wali_kelas' && session.kelasWali) {
        initialKelas = session.kelasWali;
      }

      setKelas(initialKelas);
      await loadSiswa(initialKelas);
      setLoading(false);
    }
    loadSession();
  }, [router, searchParams]);

  const loadSiswa = async (k: string) => {
    setLoading(true);
    const data = await dbRepository.getAllSiswa(k);
    setListSiswa(data);
    setLoading(false);
  };

  const handleFilterKelasChange = async (newKelas: string) => {
    setKelas(newKelas);
    await loadSiswa(newKelas);
  };

  if (loading && listSiswa.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-100 p-6 text-center">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Menyiapkan Kartu & Barcode Siswa...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <CardPrintA4
        listSiswa={listSiswa}
        filterKelas={kelas}
        onFilterKelasChange={handleFilterKelasChange}
      />
    </div>
  );
}

export default function CetakQrPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-100">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <CetakQrContent />
    </Suspense>
  );
}

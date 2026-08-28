'use client';

import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Siswa } from '@/types';
import { Printer, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface CardPrintA4Props {
  listSiswa: Siswa[];
  filterKelas?: string;
}

export default function CardPrintA4({ listSiswa, filterKelas }: CardPrintA4Props) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="no-print mb-6 flex items-center justify-between bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/siswa"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="font-extrabold text-base text-slate-900">
              Cetak Kartu QR Siswa (A4)
            </h2>
            <p className="text-xs text-slate-500">
              {filterKelas && filterKelas !== 'ALL' ? `Kelas ${filterKelas} • ` : 'Semua Kelas • '}
              {listSiswa.length} Siswa Siap Cetak
            </p>
          </div>
        </div>

        <button
          onClick={handlePrint}
          className="min-h-[44px] px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-2xl flex items-center gap-2 shadow-sm transition"
        >
          <Printer className="w-4 h-4" />
          Cetak Dokumen
        </button>
      </div>

      {/* Grid Kartu Format A4 */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 print:grid-cols-2 print:gap-4 print:m-0 print:p-0">
        {listSiswa.map((siswa) => (
          <div
            key={siswa.id}
            className="border-2 border-slate-300 rounded-3xl p-5 bg-white flex flex-col items-center text-center shadow-sm print:border-black print:rounded-2xl print:shadow-none print:break-inside-avoid"
          >
            <div className="text-[11px] font-black tracking-wider uppercase text-blue-700 print:text-black">
              SMP PGRI JAPAH
            </div>
            <div className="text-[9px] font-bold text-slate-400 mb-3 print:text-gray-600">
              KARTU PRESENSI SISWA DIGITAL
            </div>

            <div className="p-2.5 bg-white rounded-2xl border-2 border-slate-200 mb-3 shadow-inner print:border-black">
              <QRCodeSVG value={siswa.qrCode} size={120} level="M" />
            </div>

            <div className="text-sm font-extrabold text-slate-900 leading-tight mb-1">
              {siswa.nama}
            </div>
            <div className="text-xs font-semibold text-slate-600">NISN: {siswa.nisn}</div>
            <div className="mt-2 text-xs font-black text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-xl uppercase tracking-wider print:border-black print:text-black print:bg-transparent">
              KELAS {siswa.kelas}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

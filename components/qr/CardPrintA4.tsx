'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Siswa } from '@/types';
import { Printer, ArrowLeft, CreditCard, LayoutGrid } from 'lucide-react';
import Link from 'next/link';

interface CardPrintA4Props {
  listSiswa: Siswa[];
  filterKelas?: string;
}

export default function CardPrintA4({ listSiswa, filterKelas }: CardPrintA4Props) {
  const [mode, setMode] = useState<'CARD' | 'QR_GRID'>('CARD');

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-4 max-w-5xl mx-auto">
      {/* Navigation & Action Bar */}
      <div className="no-print mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Link
            href="/siswa"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition flex-shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="font-extrabold text-base text-slate-900">
              Cetak Kartu Siswa & QR Code
            </h2>
            <p className="text-xs text-slate-500">
              {filterKelas && filterKelas !== 'ALL' ? `Kelas ${filterKelas} • ` : 'Semua Kelas • '}
              {listSiswa.length} Siswa Siap Cetak
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          {/* Toggle Mode Display */}
          <div className="bg-slate-100 p-1 rounded-2xl flex gap-1">
            <button
              type="button"
              onClick={() => setMode('CARD')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                mode === 'CARD'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Kartu Pelajar</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('QR_GRID')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                mode === 'QR_GRID'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid QR Saja</span>
            </button>
          </div>

          <button
            onClick={handlePrint}
            className="min-h-[44px] px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-2xl flex items-center gap-2 shadow-sm transition flex-shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak (PDF)
          </button>
        </div>
      </div>

      {/* MODE 1: KARTU PELAJAR FORMAL */}
      {mode === 'CARD' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-2 print:gap-4 print:m-0 print:p-0">
          {listSiswa.map((siswa) => (
            <div
              key={siswa.id}
              className="bg-white rounded-3xl border-2 border-slate-300 shadow-md overflow-hidden flex flex-col justify-between print:border-black print:rounded-2xl print:shadow-none print:break-inside-avoid relative"
            >
              {/* Header Kartu */}
              <div className="bg-[#0f172a] text-white p-3.5 flex items-center gap-3 border-b-2 border-amber-400 print:bg-slate-900">
                <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center flex-shrink-0">
                  <img
                    src="/icons/logo.png"
                    alt="Logo PGRI"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-[11px] font-black uppercase tracking-widest leading-tight text-amber-300">
                    SMP PGRI 1 JAPAH
                  </h3>
                  <p className="text-[9px] font-bold text-slate-300">
                    KARTU TANDA PELAJAR & PRESENSI DIGITAL
                  </p>
                </div>
              </div>

              {/* Body Kartu */}
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="space-y-1 text-xs flex-1">
                  <div>
                    <span className="text-[9px] font-bold uppercase text-slate-400 block leading-none">
                      Nama Lengkap Siswa
                    </span>
                    <span className="font-black text-slate-900 text-sm leading-tight block">
                      {siswa.nama}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-[9px] font-bold uppercase text-slate-400 block leading-none">
                        NISN / NIS
                      </span>
                      <span className="font-mono font-extrabold text-slate-800 text-xs">
                        {siswa.nisn}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold uppercase text-slate-400 block leading-none">
                        Kelas & Gender
                      </span>
                      <span className="font-extrabold text-blue-700 text-xs">
                        Kelas {siswa.kelas} ({siswa.jenisKelamin === 'L' ? 'Laki-Laki' : 'Perempuan'})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Barcode QR Code */}
                <div className="p-2 bg-white rounded-2xl border-2 border-slate-200 shadow-inner flex flex-col items-center flex-shrink-0 print:border-black">
                  <QRCodeSVG value={siswa.qrCode} size={92} level="M" />
                  <span className="text-[8px] font-mono font-bold text-slate-500 mt-1">
                    {siswa.qrCode}
                  </span>
                </div>
              </div>

              {/* Footer Kartu & Stempel Sekolah */}
              <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 flex items-center justify-between text-[9px] text-slate-500 font-semibold print:bg-white print:border-black">
                <span>Berlaku Selama Menjadi Siswa</span>
                <span className="font-bold text-slate-700">Kepala Sekolah SMP PGRI 1 Japah</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* MODE 2: GRID QR SIMPLE */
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
      )}
    </div>
  );
}


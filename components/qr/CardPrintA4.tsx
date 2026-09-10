'use client';

import React, { useState, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Siswa } from '@/types';
import {
  Printer,
  ArrowLeft,
  CreditCard,
  LayoutGrid,
  CheckSquare,
  Square,
  Search,
  Scissors,
  Layers,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';

export type PrintLayoutMode = 'CARD_FORMAL' | 'CARD_COMPACT' | 'MINI_STICKER';

interface CardPrintA4Props {
  listSiswa: Siswa[];
  filterKelas?: string;
  onFilterKelasChange?: (kelas: string) => void;
}

export default function CardPrintA4({
  listSiswa,
  filterKelas = 'ALL',
  onFilterKelasChange,
}: CardPrintA4Props) {
  const [layoutMode, setLayoutMode] = useState<PrintLayoutMode>('CARD_COMPACT');
  const [selectedKelas, setSelectedKelas] = useState<string>(filterKelas);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(
    () => new Set(listSiswa.map((s) => s.id))
  );

  // Update selected IDs jika listSiswa berubah pertama kali
  React.useEffect(() => {
    setSelectedStudentIds(new Set(listSiswa.map((s) => s.id)));
  }, [listSiswa]);

  // Handler Kelas Change
  const handleKelasChange = (k: string) => {
    setSelectedKelas(k);
    if (onFilterKelasChange) {
      onFilterKelasChange(k);
    }
  };

  // Filtered Students
  const displayedStudents = useMemo(() => {
    return listSiswa.filter((s) => {
      const matchKelas =
        selectedKelas === 'ALL' ? true : String(s.kelas) === String(selectedKelas);
      const matchSearch =
        !searchQuery.trim() ||
        s.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.nisn.includes(searchQuery);
      return matchKelas && matchSearch;
    });
  }, [listSiswa, selectedKelas, searchQuery]);

  // Students that are selected to print
  const printableStudents = useMemo(() => {
    return displayedStudents.filter((s) => selectedStudentIds.has(s.id));
  }, [displayedStudents, selectedStudentIds]);

  const toggleSelectStudent = (id: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    const next = new Set(selectedStudentIds);
    displayedStudents.forEach((s) => next.add(s.id));
    setSelectedStudentIds(next);
  };

  const handleDeselectAll = () => {
    const next = new Set(selectedStudentIds);
    displayedStudents.forEach((s) => next.delete(s.id));
    setSelectedStudentIds(next);
  };

  const handlePrint = () => {
    window.print();
  };

  // Estimasi jumlah lembar A4
  const cardsPerPage =
    layoutMode === 'CARD_FORMAL' ? 4 : layoutMode === 'CARD_COMPACT' ? 8 : 12;
  const estimatedPages = Math.ceil(printableStudents.length / cardsPerPage);

  return (
    <div className="p-3 sm:p-6 max-w-6xl mx-auto print:p-0 print:m-0 print:max-w-none">
      {/* Control Panel (Hidden during print) */}
      <div className="no-print mb-6 space-y-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
        {/* Top bar: Back, Title & Print CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <Link
              href="/siswa"
              className="w-10 h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition flex-shrink-0"
              title="Kembali ke Data Murid"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-black text-lg text-slate-900 tracking-tight flex items-center gap-2">
                <span>Cetak Barcode / QR Massal</span>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  SMP PGRI Japah
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Pilih kelas dan layout hemat kertas untuk mencetak beberapa kode sekaligus
              </p>
            </div>
          </div>

          <button
            onClick={handlePrint}
            disabled={printableStudents.length === 0}
            className="min-h-[46px] px-6 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-sm rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-blue-500/25 transition flex-shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak {printableStudents.length} Siswa (PDF)</span>
          </button>
        </div>

        {/* Middle row: Filter Kelas & Search */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {/* Filter Kelas */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600 flex-shrink-0">
              Pilih Kelas:
            </span>
            <div className="flex gap-1.5 flex-wrap">
              {['ALL', '7', '8', '9'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleKelasChange(k)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    selectedKelas === k
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {k === 'ALL' ? 'Semua Kelas' : `Kelas ${k}`}
                </button>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama siswa / NISN..."
              className="w-full h-10 pl-9 pr-3 bg-slate-50 rounded-xl border border-slate-200 focus:border-blue-600 focus:bg-white text-xs font-medium text-slate-900 outline-none transition"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>
        </div>

        {/* Bottom row: Layout Presets & Checklist Selection */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-3 border-t border-slate-100">
          {/* Preset Layout Selection */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              <span>Layout Kertas:</span>
            </span>
            <div className="bg-slate-100 p-1 rounded-2xl flex gap-1 flex-wrap">
              <button
                type="button"
                onClick={() => setLayoutMode('CARD_COMPACT')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                  layoutMode === 'CARD_COMPACT'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Kartu Saku (8/Lembar)</span>
              </button>

              <button
                type="button"
                onClick={() => setLayoutMode('MINI_STICKER')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                  layoutMode === 'MINI_STICKER'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Stiker Mini (12/Lembar)</span>
              </button>

              <button
                type="button"
                onClick={() => setLayoutMode('CARD_FORMAL')}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                  layoutMode === 'CARD_FORMAL'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Kartu Pelajar (4-6/Lembar)</span>
              </button>
            </div>
          </div>

          {/* Checklist Batch Actions */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 font-semibold">
              <strong className="text-blue-700 font-extrabold">
                {printableStudents.length}
              </strong>{' '}
              dari {displayedStudents.length} terpilih (~{estimatedPages} lembar A4)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:bg-blue-50 rounded-lg transition"
              >
                Pilih Semua
              </button>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="px-2.5 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 rounded-lg transition"
              >
                Kosongkan
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {printableStudents.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm no-print">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-base text-slate-800 mb-1">
            Tidak ada siswa yang dipilih
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Silakan pilih siswa atau ubah filter kelas untuk mulai mencetak barcode
          </p>
          <button
            type="button"
            onClick={handleSelectAll}
            className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-blue-700 transition"
          >
            Pilih Semua Siswa
          </button>
        </div>
      ) : null}

      {/* =========================================================================
          PRINTABLE CONTAINER (Optimized for Screen & Physical A4 Print)
          ========================================================================= */}

      {/* LAYOUT 1: KARTU SAKU KOMPAK (8 KARTU PER LEMBAR A4 - GRID 2x4) */}
      {layoutMode === 'CARD_COMPACT' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-3 print:grid-cols-2 print:gap-2 print:m-0 print:p-0">
          {printableStudents.map((siswa) => {
            const isChecked = selectedStudentIds.has(siswa.id);
            return (
              <div
                key={siswa.id}
                className="relative group bg-white border-2 border-dashed border-slate-300 print:border-black rounded-2xl p-3 flex items-center justify-between gap-3 shadow-sm hover:border-blue-400 print:shadow-none print:break-inside-avoid print:rounded-xl transition"
              >
                {/* Checkbox (Screen Only) */}
                <button
                  type="button"
                  onClick={() => toggleSelectStudent(siswa.id)}
                  className="no-print absolute -top-2 -left-2 w-6 h-6 rounded-lg bg-white border border-slate-300 shadow-sm flex items-center justify-center text-blue-600 hover:scale-110 transition z-10"
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 fill-blue-600 text-white" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {/* Cutting Guide Corner Icon (Print Only) */}
                <div className="hidden print:block absolute top-1 right-1 text-[8px] font-mono text-gray-400">
                  ✂
                </div>

                {/* Left: Info Siswa & School Branding */}
                <div className="flex-1 min-w-0 pr-1">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-5 h-5 rounded-md bg-slate-900 text-amber-400 flex items-center justify-center font-black text-[9px] flex-shrink-0">
                      PGRI
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-800 print:text-black truncate">
                      SMP PGRI 1 JAPAH
                    </span>
                  </div>

                  <h3 className="font-extrabold text-sm text-slate-900 print:text-black leading-tight truncate mb-1">
                    {siswa.nama}
                  </h3>

                  <div className="space-y-0.5 text-[11px]">
                    <div className="flex items-center gap-1 text-slate-600 print:text-black">
                      <span className="font-medium text-[10px] text-slate-400 print:text-gray-600 uppercase">
                        NISN:
                      </span>
                      <span className="font-mono font-bold text-xs">{siswa.nisn}</span>
                    </div>

                    <div className="flex items-center gap-1.5 pt-0.5">
                      <span className="inline-block font-extrabold text-[10px] px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 print:bg-transparent print:border print:border-black print:text-black">
                        KELAS {siswa.kelas}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 print:text-black">
                        {siswa.jenisKelamin === 'L' ? 'Laki-Laki' : 'Perempuan'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Barcode QR Code */}
                <div className="flex flex-col items-center justify-center p-1.5 bg-white rounded-xl border border-slate-200 print:border-black flex-shrink-0">
                  <QRCodeSVG value={siswa.qrCode} size={84} level="M" />
                  <span className="text-[8px] font-mono font-bold text-slate-500 print:text-black mt-0.5">
                    {siswa.qrCode}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LAYOUT 2: STIKER MINI QR (12 KODE PER LEMBAR A4 - GRID 3x4) */}
      {layoutMode === 'MINI_STICKER' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 gap-2.5 print:grid-cols-3 print:gap-2 print:m-0 print:p-0">
          {printableStudents.map((siswa) => {
            const isChecked = selectedStudentIds.has(siswa.id);
            return (
              <div
                key={siswa.id}
                className="relative group bg-white border border-dashed border-slate-300 print:border-black rounded-xl p-2.5 flex flex-col items-center text-center shadow-sm print:shadow-none print:break-inside-avoid transition"
              >
                {/* Checkbox (Screen Only) */}
                <button
                  type="button"
                  onClick={() => toggleSelectStudent(siswa.id)}
                  className="no-print absolute top-1.5 left-1.5 w-5 h-5 rounded-md bg-white border border-slate-300 shadow-sm flex items-center justify-center text-blue-600 hover:scale-110 transition z-10"
                >
                  {isChecked ? (
                    <CheckSquare className="w-3.5 h-3.5 fill-blue-600 text-white" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>

                <div className="text-[9px] font-black tracking-wider uppercase text-blue-700 print:text-black leading-tight">
                  SMP PGRI JAPAH
                </div>

                <div className="my-1.5 p-1 bg-white rounded-lg border border-slate-200 print:border-black">
                  <QRCodeSVG value={siswa.qrCode} size={92} level="M" />
                </div>

                <div className="text-xs font-extrabold text-slate-900 print:text-black leading-tight truncate w-full px-1">
                  {siswa.nama}
                </div>
                <div className="text-[10px] font-mono font-bold text-slate-600 print:text-black mt-0.5">
                  NISN: {siswa.nisn}
                </div>
                <div className="mt-1 text-[9px] font-black text-slate-700 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 print:bg-transparent print:border-black print:text-black">
                  KELAS {siswa.kelas}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LAYOUT 3: KARTU PELAJAR FORMAL (4–6 KARTU PER LEMBAR A4 - GRID 2x2 / 2x3) */}
      {layoutMode === 'CARD_FORMAL' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-2 print:gap-3 print:m-0 print:p-0">
          {printableStudents.map((siswa) => {
            const isChecked = selectedStudentIds.has(siswa.id);
            return (
              <div
                key={siswa.id}
                className="relative group bg-white rounded-3xl border-2 border-slate-300 shadow-md overflow-hidden flex flex-col justify-between print:border-black print:rounded-2xl print:shadow-none print:break-inside-avoid"
              >
                {/* Checkbox (Screen Only) */}
                <button
                  type="button"
                  onClick={() => toggleSelectStudent(siswa.id)}
                  className="no-print absolute top-2 right-2 w-7 h-7 rounded-xl bg-white/90 backdrop-blur-sm border border-slate-300 shadow-sm flex items-center justify-center text-blue-600 hover:scale-110 transition z-20"
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 fill-blue-600 text-white" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                </button>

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
                          Kelas {siswa.kelas} (
                          {siswa.jenisKelamin === 'L' ? 'Laki-Laki' : 'Perempuan'})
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

                {/* Footer Kartu & Pengesahan */}
                <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 flex items-center justify-between text-[9px] text-slate-500 font-semibold print:bg-white print:border-black">
                  <span>Berlaku Selama Menjadi Siswa</span>
                  <span className="font-bold text-slate-700">
                    Kepala Sekolah SMP PGRI 1 Japah
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

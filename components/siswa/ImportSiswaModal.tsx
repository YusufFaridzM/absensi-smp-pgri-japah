'use client';

import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { dbRepository } from '@/lib/database/repository';
import { Siswa } from '@/types';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';

interface ParsedStudentRow {
  nisn: string;
  nama: string;
  kelas: string;
  jenisKelamin: 'L' | 'P';
  isValid: boolean;
  errorReason?: string;
}

interface ImportSiswaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (count: number) => void;
}

export default function ImportSiswaModal({
  isOpen,
  onClose,
  onSuccess,
}: ImportSiswaModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // 1. Download Template Excel
  const handleDownloadTemplate = () => {
    const templateData = [
      ['NISN', 'Nama Siswa', 'Kelas', 'Jenis Kelamin (L/P)'],
      ['0091234561', 'Ahmad Rizki Maulana', '7', 'L'],
      ['0091234562', 'Dewi Lestari Ningrum', '7', 'P'],
      ['0081234563', 'Fajar Pratama', '8', 'L'],
      ['0071234564', 'Siti Rahmawati', '9', 'P'],
    ];

    const ws = XLSX.utils.aoa_to_sheet(templateData);
    ws['!cols'] = [
      { wch: 18 }, // NISN
      { wch: 30 }, // Nama Siswa
      { wch: 10 }, // Kelas
      { wch: 22 }, // Jenis Kelamin
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Siswa');
    XLSX.writeFile(wb, 'Template_Import_Siswa_SMP_PGRI_Japah.xlsx');
  };

  // 2. Parse Uploaded Excel File
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const firstSheetName = wb.SheetNames[0];
        const ws = wb.Sheets[firstSheetName];

        const rawData: any[] = XLSX.utils.sheet_to_json(ws, { header: 1 });

        if (!rawData || rawData.length < 2) {
          setErrorMessage('File Excel kosong atau tidak memiliki baris data.');
          setParsedRows([]);
          return;
        }

        // Cari header index
        const headers = (rawData[0] || []).map((h: any) =>
          String(h || '').trim().toLowerCase()
        );

        let colNisn = headers.findIndex((h: string) => h.includes('nis'));
        let colNama = headers.findIndex((h: string) => h.includes('nama'));
        let colKelas = headers.findIndex((h: string) => h.includes('kelas'));
        let colGender = headers.findIndex(
          (h: string) => h.includes('kelamin') || h.includes('gender') || h.includes('l/p')
        );

        // Fallback urutan kolom jika header tidak teridentifikasi
        if (colNisn === -1) colNisn = 0;
        if (colNama === -1) colNama = 1;
        if (colKelas === -1) colKelas = 2;
        if (colGender === -1) colGender = 3;

        const results: ParsedStudentRow[] = [];
        const seenNisns = new Set<string>();

        for (let i = 1; i < rawData.length; i++) {
          const row = rawData[i];
          if (!row || row.length === 0) continue;

          const rawNisn = String(row[colNisn] ?? '').trim();
          const rawNama = String(row[colNama] ?? '').trim();
          const rawKelas = String(row[colKelas] ?? '7').trim();
          const rawGender = String(row[colGender] ?? 'L').trim().toUpperCase();

          // Skip completely empty rows
          if (!rawNisn && !rawNama) continue;

          let isValid = true;
          let errorReason = '';

          if (!rawNisn) {
            isValid = false;
            errorReason = 'NISN kosong';
          } else if (!rawNama) {
            isValid = false;
            errorReason = 'Nama kosong';
          } else if (seenNisns.has(rawNisn)) {
            isValid = false;
            errorReason = 'NISN duplikat di file ini';
          }

          if (rawNisn) seenNisns.add(rawNisn);

          const genderClean: 'L' | 'P' =
            rawGender.startsWith('P') || rawGender === 'PEREMPUAN' ? 'P' : 'L';

          results.push({
            nisn: rawNisn,
            nama: rawNama,
            kelas: rawKelas || '7',
            jenisKelamin: genderClean,
            isValid,
            errorReason: errorReason || undefined,
          });
        }

        if (results.length === 0) {
          setErrorMessage('Tidak ditemukan baris data siswa yang valid pada file ini.');
        }

        setParsedRows(results);
      } catch (err: any) {
        setErrorMessage('Gagal membaca file Excel: ' + (err.message || 'Format tidak didukung'));
      }
    };

    reader.readAsBinaryString(file);
  };

  const handleClear = () => {
    setFileName('');
    setParsedRows([]);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // 3. Simpan ke Database
  const handleSaveToDatabase = async () => {
    const validRows = parsedRows.filter((r) => r.isValid);
    if (validRows.length === 0) {
      alert('Tidak ada baris data valid yang dapat disimpan.');
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const payload: Array<Omit<Siswa, 'id' | 'qrCode'>> = validRows.map((r) => ({
        nisn: r.nisn,
        nama: r.nama,
        kelas: r.kelas,
        jenisKelamin: r.jenisKelamin,
        status: 'AKTIF',
      }));

      const res = await dbRepository.bulkCreateSiswa(payload);

      if (res.success > 0) {
        onSuccess(res.success);
        handleClear();
        onClose();
      } else {
        setErrorMessage(
          `Gagal mengimpor siswa: ${res.errors.slice(0, 3).join(', ')}`
        );
      }
    } catch (err: any) {
      setErrorMessage('Terjadi kesalahan saat menyimpan: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const invalidCount = parsedRows.length - validCount;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl p-5 md:p-6 max-w-2xl w-full shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 leading-tight">
                Import Data Siswa Massal
              </h3>
              <p className="text-xs text-slate-500">
                Unggah file Excel (Dapodik) untuk menambahkan puluhan siswa sekaligus
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Scrollable */}
        <div className="overflow-y-auto py-4 space-y-4 flex-1 pr-1">
          {/* Template Download Banner */}
          <div className="bg-blue-50/80 border border-blue-200/70 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-blue-900 block">
                Belum punya format Excel?
              </span>
              <span className="text-[11px] text-blue-700 block">
                Unduh template resmi kami dengan susunan kolom NISN, Nama, Kelas, & Gender.
              </span>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition flex-shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Template</span>
            </button>
          </div>

          {/* Upload Dropzone */}
          {parsedRows.length === 0 ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/50 hover:bg-emerald-50/20 rounded-3xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-2xl bg-white group-hover:bg-emerald-100 text-slate-400 group-hover:text-emerald-600 flex items-center justify-center mb-3 shadow-sm transition">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-800 mb-1">
                Pilih atau Tarik File Excel ke Sini
              </p>
              <p className="text-[11px] text-slate-400">
                Mendukung format .xlsx, .xls, dan .csv (Maks. 500 baris per file)
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* File Info & Stats */}
              <div className="flex items-center justify-between bg-slate-100/70 p-3 rounded-2xl border border-slate-200">
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="text-xs font-bold text-slate-800 truncate">
                    {fileName}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {validCount} Siap
                  </span>
                  {invalidCount > 0 && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-red-100 text-red-800 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {invalidCount} Tidak Valid
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Ganti File"
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-200 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Preview Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-inner max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 sticky top-0 border-b border-slate-200 text-slate-600 font-extrabold text-[11px]">
                    <tr>
                      <th className="p-2.5">No</th>
                      <th className="p-2.5">NISN</th>
                      <th className="p-2.5">Nama Siswa</th>
                      <th className="p-2.5">Kelas</th>
                      <th className="p-2.5">L/P</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedRows.map((row, idx) => (
                      <tr
                        key={idx}
                        className={
                          row.isValid
                            ? 'hover:bg-slate-50/50'
                            : 'bg-red-50/50 text-red-900'
                        }
                      >
                        <td className="p-2.5 text-slate-400 font-mono text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="p-2.5 font-mono font-bold">{row.nisn || '-'}</td>
                        <td className="p-2.5 font-bold text-slate-800">{row.nama || '-'}</td>
                        <td className="p-2.5">{row.kelas}</td>
                        <td className="p-2.5">{row.jenisKelamin}</td>
                        <td className="p-2.5">
                          {row.isValid ? (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">
                              Valid
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-md">
                              {row.errorReason}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2 text-xs text-red-700 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSaveToDatabase}
            disabled={isProcessing || parsedRows.length === 0 || validCount === 0}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-xs rounded-2xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyimpan ({validCount} Siswa)...</span>
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4" />
                <span>Simpan {validCount > 0 ? `${validCount} Siswa` : ''}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

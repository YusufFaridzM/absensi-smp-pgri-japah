'use client';

import React from 'react';
import { Siswa } from '@/types';
import { Edit2, Trash2, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface SiswaTableProps {
  listSiswa: Siswa[];
  userRole?: string;
  onEdit: (siswa: Siswa) => void;
  onDelete: (siswa: Siswa) => void;
  onShowQr: (siswa: Siswa) => void;
}

export default function SiswaTable({
  listSiswa,
  userRole,
  onEdit,
  onDelete,
  onShowQr,
}: SiswaTableProps) {
  if (listSiswa.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
        <p className="text-sm font-semibold text-slate-500">
          Belum ada data siswa untuk filter ini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {listSiswa.map((siswa, idx) => (
        <div
          key={siswa.id}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3 hover:border-blue-200 transition"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 font-extrabold text-sm flex items-center justify-center flex-shrink-0">
              {idx + 1}
            </div>
            <div className="min-w-0">
              <h4 className="font-extrabold text-sm text-slate-900 truncate">{siswa.nama}</h4>
              <p className="text-xs text-slate-500 font-medium">
                NISN: {siswa.nisn} • Kelas {siswa.kelas} ({siswa.jenisKelamin})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            {userRole !== 'admin' && (
              <button
                onClick={() => onShowQr(siswa)}
                title="Lihat QR Code"
                className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 flex items-center justify-center transition"
              >
                <QrCode className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => onEdit(siswa)}
              title="Edit Siswa"
              className="w-9 h-9 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 flex items-center justify-center transition"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDelete(siswa)}
              title="Hapus Siswa"
              className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

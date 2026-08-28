'use client';

import React from 'react';
import { AttendanceRecord } from '@/types';
import { CheckCircle, Clock, AlertCircle, HelpCircle } from 'lucide-react';

interface AttendanceTableProps {
  records: AttendanceRecord[];
}

export default function AttendanceTable({ records }: AttendanceTableProps) {
  if (records.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
        <p className="text-sm font-semibold text-slate-500">
          Belum ada catatan presensi yang sesuai kriteria pencarian.
        </p>
      </div>
    );
  }

  const badgeStyle = {
    HADIR: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    IZIN: 'bg-blue-50 text-blue-700 border-blue-200',
    SAKIT: 'bg-amber-50 text-amber-700 border-amber-200',
    ALPA: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  const statusIcons = {
    HADIR: <CheckCircle className="w-3.5 h-3.5" />,
    IZIN: <Clock className="w-3.5 h-3.5" />,
    SAKIT: <AlertCircle className="w-3.5 h-3.5" />,
    ALPA: <HelpCircle className="w-3.5 h-3.5" />,
  };

  return (
    <div className="space-y-3">
      {records.map((item) => (
        <div
          key={item.id}
          className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <h4 className="font-extrabold text-sm text-slate-900 truncate">{item.nama}</h4>
            <p className="text-xs text-slate-500 font-medium">
              NISN: {item.nisn} • Kelas {item.kelas}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Dicatat: {item.waktu} • oleh {item.recordedBy}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <span
              className={`px-3 py-1 rounded-full text-xs font-black border flex items-center gap-1.5 ${badgeStyle[item.status]}`}
            >
              {statusIcons[item.status]}
              {item.status}
            </span>
            {item.keterangan && (
              <span className="text-[10px] text-slate-500 font-medium italic">
                {item.keterangan}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

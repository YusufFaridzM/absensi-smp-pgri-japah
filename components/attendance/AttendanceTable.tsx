'use client';

import React from 'react';
import { AttendanceRecord } from '@/types';
import { CheckCircle, Clock, AlertCircle, HelpCircle, LogOut, LogIn } from 'lucide-react';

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

            {/* Detail Waktu: Jam Masuk & Jam Pulang */}
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                <LogIn className="w-3 h-3 text-emerald-600" />
                <span>Masuk: {item.waktu}</span>
              </span>

              {item.waktuPulang ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-md">
                  <LogOut className="w-3 h-3 text-amber-600" />
                  <span>Pulang: {item.waktuPulang}</span>
                </span>
              ) : item.status === 'HADIR' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md">
                  <Clock className="w-2.5 h-2.5" />
                  <span>Belum Absen Pulang</span>
                </span>
              ) : null}
            </div>

            <p className="text-[10px] text-slate-400 mt-1">
              Dicatat oleh: {item.recordedBy}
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

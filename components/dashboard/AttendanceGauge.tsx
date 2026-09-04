'use client';

import React from 'react';
import { AttendanceSummary } from '@/types';

interface AttendanceGaugeProps {
  summary: AttendanceSummary | null;
}

export default function AttendanceGauge({ summary }: AttendanceGaugeProps) {
  const total = summary?.totalSiswa || 0;
  const hadir = summary?.totalHadir || 0;
  const izin = summary?.totalIzin || 0;
  const sakit = summary?.totalSakit || 0;
  const alpa = summary?.totalAlpa || 0;

  const percentage = total > 0 ? Math.round((hadir / total) * 100) : 0;

  // Kalkulasi busur semi-lingkaran (180 derajat / PI radians)
  // Radius = 85, Center = (110, 105), StrokeWidth = 18
  const radius = 80;
  const circumference = Math.PI * radius; // Keliling setengah lingkaran

  const hadirRatio = total > 0 ? hadir / total : 0;
  const izinRatio = total > 0 ? izin / total : 0;
  const sakitRatio = total > 0 ? sakit / total : 0;
  const alpaRatio = total > 0 ? alpa / total : 0;

  const hadirLength = hadirRatio * circumference;
  const izinLength = izinRatio * circumference;
  const sakitLength = sakitRatio * circumference;
  const alpaLength = alpaRatio * circumference;

  const isResetDay = hadir === 0 && izin === 0 && sakit === 0 && alpa === 0;

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm relative overflow-hidden">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
          Attendance Progress
        </h3>
        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
          !isResetDay
            ? 'text-emerald-700 bg-emerald-50 border border-emerald-200/60'
            : 'text-slate-500 bg-slate-100 border border-slate-200/60'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${!isResetDay ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
          <span>{!isResetDay ? 'Hari Ini' : 'Hari Ini (Reset)'}</span>
        </span>
      </div>

      {/* SVG Semi-Circular Speedometer Gauge */}
      <div className="relative flex flex-col items-center justify-center my-2">
        <svg
          viewBox="0 0 220 125"
          className="w-56 h-32 transform drop-shadow-sm"
        >
          {/* Background Track Arc */}
          <path
            d="M 25 110 A 85 85 0 0 1 195 110"
            fill="none"
            stroke="#f1f5f9"
            strokeWidth="18"
            strokeLinecap="round"
          />

          {/* Segment Hadir (Royal Navy Blue) */}
          {hadirLength > 0 && (
            <path
              d="M 25 110 A 85 85 0 0 1 195 110"
              fill="none"
              stroke="#1e3a8a"
              strokeWidth="18"
              strokeDasharray={`${hadirLength} ${circumference}`}
              strokeDashoffset="0"
              strokeLinecap={izinLength === 0 && sakitLength === 0 && alpaLength === 0 ? 'round' : 'butt'}
              className="transition-all duration-700 ease-out"
            />
          )}

          {/* Segment Izin (Amber Yellow) */}
          {izinLength > 0 && (
            <path
              d="M 25 110 A 85 85 0 0 1 195 110"
              fill="none"
              stroke="#eab308"
              strokeWidth="18"
              strokeDasharray={`${izinLength} ${circumference}`}
              strokeDashoffset={-hadirLength}
              className="transition-all duration-700 ease-out"
            />
          )}

          {/* Segment Sakit (Coral Orange) */}
          {sakitLength > 0 && (
            <path
              d="M 25 110 A 85 85 0 0 1 195 110"
              fill="none"
              stroke="#f97316"
              strokeWidth="18"
              strokeDasharray={`${sakitLength} ${circumference}`}
              strokeDashoffset={-(hadirLength + izinLength)}
              className="transition-all duration-700 ease-out"
            />
          )}

          {/* Segment Alpa (Crimson Red) */}
          {alpaLength > 0 && (
            <path
              d="M 25 110 A 85 85 0 0 1 195 110"
              fill="none"
              stroke="#dc2626"
              strokeWidth="18"
              strokeDasharray={`${alpaLength} ${circumference}`}
              strokeDashoffset={-(hadirLength + izinLength + sakitLength)}
              strokeLinecap="round"
              className="transition-all duration-700 ease-out"
            />
          )}
        </svg>

        {/* Center Text (Percentage) */}
        <div className="absolute top-[52px] flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-black text-slate-900 tracking-tight leading-none">
            {percentage}%
          </span>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-1">
            Persentase Hadir
          </span>
        </div>
      </div>

      {/* Legend Row */}
      <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 text-center">
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1e3a8a]" />
            <span className="text-xs font-bold text-slate-800">Hadir</span>
          </div>
          <span className="text-sm font-black text-slate-900">{hadir}</span>
          <span className="text-[9px] text-slate-400">Present</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#eab308]" />
            <span className="text-xs font-bold text-slate-800">Izin</span>
          </div>
          <span className="text-sm font-black text-slate-900">{izin}</span>
          <span className="text-[9px] text-slate-400">Excused</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#f97316]" />
            <span className="text-xs font-bold text-slate-800">Sakit</span>
          </div>
          <span className="text-sm font-black text-slate-900">{sakit}</span>
          <span className="text-[9px] text-slate-400">Sick</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#dc2626]" />
            <span className="text-xs font-bold text-slate-800">Alpa</span>
          </div>
          <span className="text-sm font-black text-slate-900">{alpa}</span>
          <span className="text-[9px] text-slate-400">Absent</span>
        </div>
      </div>
    </div>
  );
}

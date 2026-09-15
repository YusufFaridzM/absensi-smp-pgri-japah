'use client';

import React from 'react';
import { AttendanceSummary } from '@/types';
import { TrendingUp, Users, CheckCircle2, AlertTriangle, FileText, XCircle } from 'lucide-react';

interface AttendanceChartProps {
  summary: AttendanceSummary;
  classSummaries?: {
    k7?: AttendanceSummary;
    k8?: AttendanceSummary;
    k9?: AttendanceSummary;
  };
  weeklyData?: { day: string; date?: string; hadir: number; isToday: boolean }[];
}

export default function AttendanceChart({ summary, classSummaries, weeklyData: propWeeklyData }: AttendanceChartProps) {
  const percentage = Math.round(summary.persentaseKehadiran || 0);
  const isResetDay = summary.totalHadir === 0 && summary.totalIzin === 0 && summary.totalSakit === 0 && summary.totalAlpa === 0;

  // Dapatkan indeks hari ini (0: Min, 1: Sen, 2: Sel, 3: Rab, 4: Kam, 5: Jum, 6: Sab)
  const todayDayIdx = new Date().getDay();
  const daysMap = [
    { day: 'Sen', dayNum: 1 },
    { day: 'Sel', dayNum: 2 },
    { day: 'Rab', dayNum: 3 },
    { day: 'Kam', dayNum: 4 },
    { day: 'Jum', dayNum: 5 },
    { day: 'Sab', dayNum: 6 },
  ];

  // Gunakan data mingguan dari database jika tersedia, atau fallback ke kalkulasi hari ini
  const weeklyData = propWeeklyData && propWeeklyData.length > 0
    ? propWeeklyData
    : daysMap.map((d) => {
        if (d.dayNum === todayDayIdx) {
          return { day: d.day, hadir: percentage, isToday: true };
        }
        return { day: d.day, hadir: 0, isToday: false };
      });

  // Data per kelas aktual
  const p7 = classSummaries?.k7 ? Math.round(classSummaries.k7.persentaseKehadiran || 0) : (isResetDay ? 0 : percentage);
  const h7 = classSummaries?.k7 ? classSummaries.k7.totalHadir : (isResetDay ? 0 : summary.totalHadir);

  const p8 = classSummaries?.k8 ? Math.round(classSummaries.k8.persentaseKehadiran || 0) : (isResetDay ? 0 : percentage);
  const h8 = classSummaries?.k8 ? classSummaries.k8.totalHadir : (isResetDay ? 0 : summary.totalHadir);

  const p9 = classSummaries?.k9 ? Math.round(classSummaries.k9.persentaseKehadiran || 0) : (isResetDay ? 0 : percentage);
  const h9 = classSummaries?.k9 ? classSummaries.k9.totalHadir : (isResetDay ? 0 : summary.totalHadir);

  const classBreakdown = [
    { class: 'Kelas 7', percent: p7, count: `${h7} Hadir`, color: 'bg-emerald-500' },
    { class: 'Kelas 8', percent: p8, count: `${h8} Hadir`, color: 'bg-blue-500' },
    { class: 'Kelas 9', percent: p9, count: `${h9} Hadir`, color: 'bg-indigo-500' },
  ];

  // SVG Donut calculation
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="space-y-4 my-4 animate-fade-in">
      {/* Kartu Grafik Utama: Donut Chart + Summary */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          {/* SVG Donut Chart */}
          <div className="relative w-28 h-28 flex items-center justify-center flex-shrink-0">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="text-slate-100"
                strokeWidth="10"
                stroke="currentColor"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="text-blue-600 transition-all duration-1000 ease-out"
                strokeWidth="10"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-black text-slate-900 leading-none">{percentage}%</span>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Kehadiran</span>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100 inline-block mb-1">
              {!isResetDay ? 'Statistik Hari Ini' : 'Statistik Hari Ini (Reset)'}
            </span>
            <h4 className="text-sm font-black text-slate-900 leading-tight">
              Tingkat Kehadiran Sekolah
            </h4>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Total <b>{summary.totalHadir}</b> dari <b>{summary.totalSiswa}</b> siswa hadir di sekolah.
            </p>
          </div>
        </div>

        {/* Mini Badges Status */}
        <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
          <div className="bg-emerald-50 border border-emerald-100 p-2.5 rounded-2xl text-center">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
            <span className="block text-sm font-black text-emerald-700">{summary.totalHadir}</span>
            <span className="text-[9px] font-bold text-emerald-600 uppercase">Hadir</span>
          </div>

          <div className="bg-amber-50 border border-amber-100 p-2.5 rounded-2xl text-center">
            <FileText className="w-4 h-4 text-amber-600 mx-auto mb-1" />
            <span className="block text-sm font-black text-amber-700">{summary.totalIzin + summary.totalSakit}</span>
            <span className="text-[9px] font-bold text-amber-600 uppercase">Izin/Sakit</span>
          </div>

          <div className="bg-rose-50 border border-rose-100 p-2.5 rounded-2xl text-center">
            <XCircle className="w-4 h-4 text-rose-600 mx-auto mb-1" />
            <span className="block text-sm font-black text-rose-700">{summary.totalAlpa}</span>
            <span className="text-[9px] font-bold text-rose-600 uppercase">Alpa</span>
          </div>
        </div>
      </div>

      {/* Kartu Grafik Tren Mingguan & Perbandingan Kelas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Visual Bar Chart Tren Mingguan */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              <span>Tren Mingguan (%)</span>
            </h4>
            <span className="text-[10px] text-slate-400 font-bold">Senin - Sabtu</span>
          </div>

          <div className="flex items-end justify-between gap-2 h-32 pt-4 px-2 border-b border-slate-100">
            {weeklyData.map((item, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                <div className="w-full bg-slate-100 rounded-t-xl relative overflow-hidden flex flex-col justify-end" style={{ height: '100%' }}>
                  <div
                    className="w-full bg-blue-600 rounded-t-xl transition-all duration-700 group-hover:bg-blue-700"
                    style={{ height: `${item.hadir}%` }}
                  >
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-black text-slate-700 opacity-0 group-hover:opacity-100 transition">
                      {item.hadir}%
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-extrabold text-slate-500">{item.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Perbandingan Kehadiran Per Kelas */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>Kehadiran Per Kelas</span>
            </h4>
            <span className="text-[10px] text-slate-400 font-bold">Hari Ini</span>
          </div>

          <div className="space-y-3">
            {classBreakdown.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>{item.class}</span>
                  <span className="text-slate-500 text-[11px] font-medium">
                    {item.count} <b className="text-slate-900 font-black">({item.percent}%)</b>
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${item.color}`}
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

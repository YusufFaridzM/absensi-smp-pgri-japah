'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';
import { User, SchoolSettings } from '@/types';
import Header from '@/components/layout/Header';
import Toast from '@/components/ui/Toast';
import {
  Settings,
  Clock,
  Calendar,
  Building2,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import {
  getSchoolSettings,
  saveSchoolSettings,
  formatTanggalIndo,
  DEFAULT_SCHOOL_SETTINGS,
} from '@/lib/utils/helper';

export default function PengaturanPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [newLiburDate, setNewLiburDate] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      if (session.role !== 'admin' && session.role !== 'kepala_sekolah') {
        router.replace('/dashboard');
        return;
      }
      setCurrentUser(session);
      setSettings(getSchoolSettings());
    }
    load();
  }, [router]);

  if (!currentUser) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Pengaturan Sekolah...</p>
      </div>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      saveSchoolSettings(settings);
      setToastMsg({
        message: 'Pengaturan sekolah berhasil diperbarui!',
        type: 'success',
      });
    } catch {
      setToastMsg({
        message: 'Gagal menyimpan pengaturan sekolah.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddLiburDate = () => {
    if (!newLiburDate) return;
    if (settings.hariLibur.includes(newLiburDate)) {
      setToastMsg({
        message: 'Tanggal libur ini sudah ada di daftar.',
        type: 'error',
      });
      return;
    }
    setSettings({
      ...settings,
      hariLibur: [...settings.hariLibur, newLiburDate].sort(),
    });
    setNewLiburDate('');
  };

  const handleRemoveLiburDate = (dateStr: string) => {
    setSettings({
      ...settings,
      hariLibur: settings.hariLibur.filter((d) => d !== dateStr),
    });
  };

  return (
    <div className="py-4 px-4 max-w-md md:max-w-2xl mx-auto animate-fade-in pb-24">
      {toastMsg && (
        <Toast
          show={true}
          type={toastMsg.type}
          message={toastMsg.message}
          onClose={() => setToastMsg(null)}
        />
      )}

      <Header
        user={currentUser}
        title="Pengaturan Sekolah"
        subtitle="Kelola Jam Operasional, Jam Masuk & Tanggal Libur"
      />

      <form onSubmit={handleSave} className="space-y-4">
        {/* Seksi 1: Profil Sekolah */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Profil Identitas Sekolah
              </h3>
              <p className="text-[11px] text-slate-400">Informasi nama dan alamat resmi sekolah</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nama Sekolah
            </label>
            <input
              type="text"
              required
              value={settings.namaSekolah}
              onChange={(e) => setSettings({ ...settings, namaSekolah: e.target.value })}
              className="w-full h-11 px-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">NPSN</label>
              <input
                type="text"
                required
                value={settings.npsn}
                onChange={(e) => setSettings({ ...settings, npsn: e.target.value })}
                className="w-full h-11 px-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kabupaten / Kota</label>
              <input
                type="text"
                value="Blora, Jawa Tengah"
                disabled
                className="w-full h-11 px-3.5 bg-slate-100 rounded-xl border border-slate-200 text-xs font-semibold text-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Alamat Sekolah</label>
            <input
              type="text"
              required
              value={settings.alamat}
              onChange={(e) => setSettings({ ...settings, alamat: e.target.value })}
              className="w-full h-11 px-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none"
            />
          </div>
        </div>

        {/* Seksi 2: Jam Operasional & Toleransi Keterlambatan */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Jam Masuk & Toleransi Keterlambatan
              </h3>
              <p className="text-[11px] text-slate-400">Atur batas waktu scan QR untuk status Hadir vs Terlambat</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Jam Masuk (HH:mm)
              </label>
              <input
                type="time"
                required
                value={settings.jamMasuk}
                onChange={(e) => setSettings({ ...settings, jamMasuk: e.target.value })}
                className="w-full h-11 px-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Toleransi (Menit)
              </label>
              <input
                type="number"
                min={0}
                max={120}
                required
                value={settings.toleransiMenit}
                onChange={(e) => setSettings({ ...settings, toleransiMenit: parseInt(e.target.value, 10) || 0 })}
                className="w-full h-11 px-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Jam Pulang (HH:mm)
              </label>
              <input
                type="time"
                required
                value={settings.jamPulang}
                onChange={(e) => setSettings({ ...settings, jamPulang: e.target.value })}
                className="w-full h-11 px-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl text-[11px] text-indigo-900 leading-relaxed font-medium">
            💡 <b>Logika Keterlambatan:</b> Scan QR hingga pukul{' '}
            <span className="font-bold text-indigo-700">
              {settings.jamMasuk} + {settings.toleransiMenit} menit
            </span>{' '}
            dicatat sebagai <span className="font-bold text-emerald-700">HADIR</span>. Lewat dari waktu tersebut dicatat sebagai <span className="font-bold text-amber-700">TERLAMBAT</span>.
          </div>
        </div>

        {/* Seksi 3: Kalender Hari Libur */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Hari Libur Nasional & Tanggal Merah
              </h3>
              <p className="text-[11px] text-slate-400">Daftar tanggal libur yang diabaikan dari rekap Alpa</p>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="date"
              value={newLiburDate}
              onChange={(e) => setNewLiburDate(e.target.value)}
              className="flex-1 h-11 px-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none"
            />
            <button
              type="button"
              onClick={handleAddLiburDate}
              className="px-4 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center gap-1 cursor-pointer transition"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Libur</span>
            </button>
          </div>

          <div className="space-y-1.5 pt-1 max-h-48 overflow-y-auto pr-1">
            {settings.hariLibur.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-2">
                Belum ada tanggal libur khusus yang ditambahkan.
              </p>
            ) : (
              settings.hariLibur.map((d) => (
                <div
                  key={d}
                  className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs"
                >
                  <span className="font-bold text-slate-800 flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-rose-500" />
                    {formatTanggalIndo(d)} <span className="text-[10px] text-slate-400 font-mono">({d})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveLiburDate(d)}
                    className="p-1 text-rose-500 hover:bg-rose-100 rounded-lg transition cursor-pointer"
                    title="Hapus Tanggal Libur"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Tombol Simpan */}
        <button
          type="submit"
          disabled={isSaving}
          className="w-full min-h-[48px] bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 transition cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'Menyimpan Pengaturan...' : 'Simpan Seluruh Pengaturan'}
        </button>
      </form>
    </div>
  );
}

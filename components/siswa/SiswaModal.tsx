'use client';

import React, { useState, useEffect } from 'react';
import { Siswa } from '@/types';
import { X, Save, UserPlus } from 'lucide-react';

interface SiswaModalProps {
  isOpen: boolean;
  siswa?: Siswa | null;
  onClose: () => void;
  onSave: (data: Omit<Siswa, 'id' | 'qrCode'>) => void;
}

export default function SiswaModal({ isOpen, siswa, onClose, onSave }: SiswaModalProps) {
  const [nisn, setNisn] = useState('');
  const [nama, setNama] = useState('');
  const [kelas, setKelas] = useState('7');
  const [jenisKelamin, setJenisKelamin] = useState<'L' | 'P'>('L');
  const [status, setStatus] = useState<'AKTIF' | 'NONAKTIF'>('AKTIF');

  useEffect(() => {
    if (siswa) {
      setNisn(siswa.nisn);
      setNama(siswa.nama);
      setKelas(siswa.kelas);
      setJenisKelamin(siswa.jenisKelamin);
      setStatus(siswa.status);
    } else {
      setNisn('');
      setNama('');
      setKelas('7');
      setJenisKelamin('L');
      setStatus('AKTIF');
    }
  }, [siswa, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nisn.trim() || !nama.trim()) {
      alert('NISN dan Nama Siswa wajib diisi.');
      return;
    }
    onSave({
      nisn: nisn.trim(),
      nama: nama.trim(),
      kelas,
      jenisKelamin,
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                {siswa ? 'Edit Data Siswa' : 'Tambah Siswa Baru'}
              </h3>
              <p className="text-xs text-slate-500">Isi kelengkapan biodata murid</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              NISN (Nomor Induk Siswa Nasional)
            </label>
            <input
              type="text"
              required
              value={nisn}
              onChange={(e) => setNisn(e.target.value)}
              placeholder="Contoh: 0081234001"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nama Lengkap Siswa
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Nama lengkap..."
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kelas</label>
              <select
                value={kelas}
                onChange={(e) => setKelas(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none bg-white transition"
              >
                <option value="7">Kelas 7</option>
                <option value="8">Kelas 8</option>
                <option value="9">Kelas 9</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Kelamin</label>
              <select
                value={jenisKelamin}
                onChange={(e) => setJenisKelamin(e.target.value as 'L' | 'P')}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none bg-white transition"
              >
                <option value="L">Laki-laki (L)</option>
                <option value="P">Perempuan (P)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Status Siswa</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'AKTIF' | 'NONAKTIF')}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-sm font-semibold text-slate-900 outline-none bg-white transition"
            >
              <option value="AKTIF">Aktif</option>
              <option value="NONAKTIF">Non-Aktif</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded-xl transition"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[44px] bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              Simpan Data
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

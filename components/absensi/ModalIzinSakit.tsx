'use client';

import React, { useState } from 'react';
import { Siswa } from '@/types';
import { dbRepository } from '@/lib/database/repository';
import { FileText, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { getTodayDateString } from '@/lib/utils/helper';

interface ModalIzinSakitProps {
  isOpen: boolean;
  onClose: () => void;
  siswaList: Siswa[];
  onSuccess: (message: string) => void;
}

export default function ModalIzinSakit({
  isOpen,
  onClose,
  siswaList,
  onSuccess,
}: ModalIzinSakitProps) {
  const [selectedSiswaId, setSelectedSiswaId] = useState<string>('');
  const [status, setStatus] = useState<'IZIN' | 'SAKIT'>('IZIN');
  const [tanggal, setTanggal] = useState<string>(getTodayDateString());
  const [keterangan, setKeterangan] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedSiswaId) {
      setErrorMsg('Pilih siswa yang akan diajukan izin/sakit.');
      return;
    }

    if (!keterangan.trim()) {
      setErrorMsg('Alasan / keterangan izin/sakit wajib diisi.');
      return;
    }

    setIsSubmitting(true);

    try {
      const targetSiswa = siswaList.find((s) => s.id === selectedSiswaId);
      await dbRepository.recordAttendance(
        selectedSiswaId,
        status,
        'Wali Kelas / Admin',
        keterangan.trim(),
        tanggal
      );

      onSuccess(
        `Keterangan ${status} untuk ${targetSiswa?.nama || 'Siswa'} berhasil dicatat!`
      );
      onClose();
      // Reset form
      setSelectedSiswaId('');
      setKeterangan('');
      setStatus('IZIN');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mencatat izin/sakit.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 leading-tight">
              Catat Izin / Sakit Siswa
            </h3>
            <p className="text-xs text-slate-500">
              Input keterangan izin atau sakit tanpa perlu scan QR
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-3.5 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Pilih Siswa <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={selectedSiswaId}
              onChange={(e) => setSelectedSiswaId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-amber-600 text-xs font-bold text-slate-900 outline-none bg-white"
            >
              <option value="">-- Pilih Nama Siswa --</option>
              {siswaList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nama} ({s.nisn}) - Kelas {s.kelas}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Status Presensi
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-amber-600 text-xs font-bold text-slate-900 outline-none bg-white"
              >
                <option value="IZIN">IZIN</option>
                <option value="SAKIT">SAKIT</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tanggal Presensi
              </label>
              <input
                type="date"
                required
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-amber-600 text-xs font-bold text-slate-900 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Alasan / Keterangan (Dokter/Orang Tua){' '}
              <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Contoh: Sakit demam tinggi, ada surat keterangan dokter."
              className="w-full p-3 rounded-xl border border-slate-200 focus:border-amber-600 text-xs font-bold text-slate-900 outline-none resize-none"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSubmitting ? 'Simpan...' : 'Simpan Keterangan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

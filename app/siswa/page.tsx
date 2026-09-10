'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User, Siswa } from '@/types';
import Header from '@/components/layout/Header';
import SiswaTable from '@/components/siswa/SiswaTable';
import SiswaModal from '@/components/siswa/SiswaModal';
import ImportSiswaModal from '@/components/siswa/ImportSiswaModal';
import ModalIzinSakit from '@/components/absensi/ModalIzinSakit';
import Dialog from '@/components/ui/Dialog';
import Toast from '@/components/ui/Toast';
import { Plus, Search, Printer, QrCode, X, FileText, FileSpreadsheet } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function SiswaPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [listSiswa, setListSiswa] = useState<Siswa[]>([]);
  const [filteredSiswa, setFilteredSiswa] = useState<Siswa[]>([]);
  const [selectedKelas, setSelectedKelas] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingSiswa, setEditingSiswa] = useState<Siswa | null>(null);
  const [isIzinModalOpen, setIsIzinModalOpen] = useState(false);

  // Delete Dialog State
  const [deletingSiswa, setDeletingSiswa] = useState<Siswa | null>(null);

  // QR Preview Modal State
  const [previewQrSiswa, setPreviewQrSiswa] = useState<Siswa | null>(null);

  // Toast State
  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);

      if (session.role === 'wali_kelas' && session.kelasWali) {
        setSelectedKelas(session.kelasWali);
        loadSiswa(session.kelasWali);
      } else {
        loadSiswa('ALL');
      }
    }
    loadSession();
  }, [router]);

  const loadSiswa = async (kelas: string) => {
    const data = await dbRepository.getAllSiswa(kelas);
    setListSiswa(data);
    applySearch(data, searchQuery);
  };

  const handleKelasFilter = (kelas: string) => {
    setSelectedKelas(kelas);
    loadSiswa(kelas);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    applySearch(listSiswa, query);
  };

  const applySearch = (data: Siswa[], query: string) => {
    if (!query.trim()) {
      setFilteredSiswa(data);
      return;
    }
    const q = query.toLowerCase();
    const result = data.filter(
      (s) => s.nama.toLowerCase().includes(q) || s.nisn.includes(q)
    );
    setFilteredSiswa(result);
  };

  const handleOpenAdd = () => {
    setEditingSiswa(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (siswa: Siswa) => {
    setEditingSiswa(siswa);
    setIsModalOpen(true);
  };

  const handleSaveSiswa = async (data: Omit<Siswa, 'id' | 'qrCode'>) => {
    try {
      if (editingSiswa) {
        await dbRepository.updateSiswa(editingSiswa.id, data);
        setToastMsg({ message: 'Data siswa berhasil diperbarui.', type: 'success' });
      } else {
        await dbRepository.createSiswa(data);
        setToastMsg({ message: 'Siswa baru berhasil ditambahkan.', type: 'success' });
      }
      setIsModalOpen(false);
      loadSiswa(selectedKelas);
    } catch (err: any) {
      setToastMsg({ message: err.message || 'Gagal menyimpan siswa.', type: 'error' });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingSiswa) return;
    try {
      await dbRepository.deleteSiswa(deletingSiswa.id);
      setToastMsg({ message: `Data siswa ${deletingSiswa.nama} berhasil dihapus.`, type: 'success' });
      setDeletingSiswa(null);
      loadSiswa(selectedKelas);
    } catch (err: any) {
      setToastMsg({ message: 'Gagal menghapus data siswa.', type: 'error' });
    }
  };

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Data Murid...</p>
      </div>
    );
  }

  return (
    <div className="py-4 px-4 max-w-md md:max-w-2xl mx-auto animate-fade-in">
      {toastMsg && (
        <Toast
          show={true}
          type={toastMsg.type}
          message={toastMsg.message}
          onClose={() => setToastMsg(null)}
        />
      )}

      <Header
        user={user}
        title="Data Murid"
        subtitle="Manajemen Siswa & Pembuatan QR Code"
      />

      {/* Action Bar: Search & Buttons */}
      <div className="space-y-3 mb-5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Cari nama siswa / NISN..."
              className="w-full h-11 pl-10 pr-4 bg-white rounded-2xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 text-xs font-semibold text-slate-900 outline-none transition"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          </div>

          <button
            type="button"
            onClick={() => setIsIzinModalOpen(true)}
            className="min-h-[44px] px-3.5 bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs rounded-2xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">+ Izin / Sakit</span>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="min-h-[44px] px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            title="Import Siswa via File Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden sm:inline">Import Excel</span>
          </button>

          <button
            onClick={handleOpenAdd}
            className="min-h-[44px] px-3.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-2xl flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Tambah</span>
          </button>

          <Link
            href={`/cetak-qr${selectedKelas !== 'ALL' ? `?kelas=${selectedKelas}` : ''}`}
            className="min-h-[44px] px-3.5 bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs rounded-2xl flex items-center gap-1.5 shadow-sm transition"
            title="Cetak Barcode / Kartu QR Siswa"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Cetak QR {selectedKelas !== 'ALL' ? `Kls ${selectedKelas}` : ''}</span>
          </Link>
        </div>

        {/* Filter Kelas (Bisa dipilih jika Developer atau Wali melihat kelas lain) */}
        <div className="flex items-center justify-between bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-600 pl-1">Kelas:</span>
          <div className="flex gap-1">
            {['ALL', '7', '8', '9'].map((k) => (
              <button
                key={k}
                onClick={() => handleKelasFilter(k)}
                className={`px-3 py-1 text-xs font-bold rounded-xl transition ${
                  selectedKelas === k
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {k === 'ALL' ? 'Semua' : `Kelas ${k}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* List Siswa */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-3 px-1">
          <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
            Daftar Siswa ({filteredSiswa.length})
          </span>
        </div>

        <SiswaTable
          listSiswa={filteredSiswa}
          userRole={user.role}
          onEdit={handleOpenEdit}
          onDelete={(s) => setDeletingSiswa(s)}
          onShowQr={(s) => setPreviewQrSiswa(s)}
        />
      </div>

      {/* Modal Tambah / Edit Siswa */}
      <SiswaModal
        isOpen={isModalOpen}
        siswa={editingSiswa}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveSiswa}
      />

      {/* Dialog Konfirmasi Hapus Data Siswa */}
      <Dialog
        isOpen={!!deletingSiswa}
        title="Hapus Data Siswa"
        description={`Apakah Anda yakin ingin menghapus data siswa ${deletingSiswa?.nama} (NISN: ${deletingSiswa?.nisn})? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Hapus Data"
        cancelLabel="Batal"
        isDestructive={true}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingSiswa(null)}
      />

      {/* Modal Preview QR Siswa */}
      {previewQrSiswa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl border border-slate-100 text-center flex flex-col items-center">
            <div className="w-full flex justify-end">
              <button
                onClick={() => setPreviewQrSiswa(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-[10px] font-black tracking-widest text-blue-700 uppercase mb-1">
              SMP PGRI JAPAH
            </div>
            <h4 className="text-base font-black text-slate-900 mb-0.5">
              {previewQrSiswa.nama}
            </h4>
            <p className="text-xs text-slate-500 font-semibold mb-4">
              NISN: {previewQrSiswa.nisn} • Kelas {previewQrSiswa.kelas}
            </p>

            <div className="p-3 bg-white rounded-2xl border-2 border-slate-200 shadow-inner mb-4">
              <QRCodeSVG value={previewQrSiswa.qrCode} size={160} level="M" />
            </div>

            <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-600 px-3 py-1 rounded-full mb-4">
              {previewQrSiswa.qrCode}
            </span>

            <button
              onClick={() => setPreviewQrSiswa(null)}
              className="w-full min-h-[44px] bg-slate-900 text-white font-bold text-xs rounded-xl"
            >
              Tutup Preview
            </button>
          </div>
        </div>
      )}

      {/* Modal Input Izin / Sakit */}
      <ModalIzinSakit
        isOpen={isIzinModalOpen}
        onClose={() => setIsIzinModalOpen(false)}
        siswaList={listSiswa}
        onSuccess={(msg) => {
          setToastMsg({ message: msg, type: 'success' });
          loadSiswa(selectedKelas);
        }}
      />

      {/* Modal Import Siswa via Excel */}
      <ImportSiswaModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={(count) => {
          setToastMsg({
            message: `Berhasil mengimpor ${count} data siswa baru!`,
            type: 'success',
          });
          loadSiswa(selectedKelas);
        }}
      />
    </div>
  );
}

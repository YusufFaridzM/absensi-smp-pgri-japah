'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getAuthSession } from '@/lib/auth/session';
import { dbRepository } from '@/lib/database/repository';
import { User, UserRole } from '@/types';
import Header from '@/components/layout/Header';
import Toast from '@/components/ui/Toast';
import Dialog from '@/components/ui/Dialog';
import {
  Users2,
  UserPlus,
  Search,
  Filter,
  Edit3,
  Trash2,
  KeyRound,
  Shield,
  BookOpen,
  Phone,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  UserCheck,
  Save,
  Mail,
} from 'lucide-react';

export default function KelolaGuruPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Filter & Search
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal State: Tambah Pengguna
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [addUsername, setAddUsername] = useState<string>('');
  const [addEmail, setAddEmail] = useState<string>('');
  const [addNama, setAddNama] = useState<string>('');
  const [addRole, setAddRole] = useState<'guru' | 'wali_kelas' | 'kepala_sekolah'>('guru');
  const [addKelasWali, setAddKelasWali] = useState<string>('7');
  const [addMapel, setAddMapel] = useState<string>('');
  const [addNoHp, setAddNoHp] = useState<string>('');
  const [addPassword, setAddPassword] = useState<string>('');
  const [showAddPassword, setShowAddPassword] = useState<boolean>(false);
  const [isSubmittingAdd, setIsSubmittingAdd] = useState<boolean>(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Modal State: Edit Pengguna
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [editNama, setEditNama] = useState<string>('');
  const [editRole, setEditRole] = useState<'guru' | 'wali_kelas' | 'kepala_sekolah'>('guru');
  const [editKelasWali, setEditKelasWali] = useState<string>('7');
  const [editMapel, setEditMapel] = useState<string>('');
  const [editNoHp, setEditNoHp] = useState<string>('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState<boolean>(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Modal State: Reset Sandi
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);
  const [resetTargetUser, setResetTargetUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmNewPassword, setConfirmNewPassword] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [isSubmittingReset, setIsSubmittingReset] = useState<boolean>(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // Dialog State: Hapus Pengguna
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState<boolean>(false);
  const [deleteTargetUser, setDeleteTargetUser] = useState<User | null>(null);

  // Inisialisasi Auth & Proteksi Khusus Admin
  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      if (session.role !== 'admin') {
        router.replace('/dashboard');
        return;
      }
      setCurrentUser(session);
      loadUsers('ALL', '');
    }
    loadSession();
  }, [router]);

  const loadUsers = async (roleFilter: string, search: string) => {
    setIsLoading(true);
    try {
      const data = await dbRepository.getAllUsers({
        role: roleFilter,
        search: search,
      });
      setUsersList(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  // Handler Tambah Pengguna Baru
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);

    if (addPassword.length < 6) {
      setAddError('Kata sandi minimal 6 karakter.');
      return;
    }

    setIsSubmittingAdd(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: addUsername.trim(),
          email: addEmail.trim() || undefined,
          nama: addNama.trim(),
          role: addRole,
          mapel: addMapel.trim(),
          noHp: addNoHp.trim(),
          kelasWali: addRole === 'wali_kelas' ? addKelasWali : undefined,
          password: addPassword,
        }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(data.error || 'Gagal menambahkan akun.');
      }

      setToastMsg({
        message: data.message || 'Akun pengguna berhasil dibuat!',
        type: 'success',
      });

      setIsAddModalOpen(false);
      // Reset form
      setAddUsername('');
      setAddEmail('');
      setAddNama('');
      setAddMapel('');
      setAddNoHp('');
      setAddPassword('');
      loadUsers(selectedRole, searchQuery);
    } catch (err: any) {
      setAddError(err.message || 'Gagal membuat akun pengguna.');
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  // Handler Buka Edit Modal
  const openEditModal = (target: User) => {
    setEditUser(target);
    setEditNama(target.nama);
    setEditRole(target.role as any);
    setEditKelasWali(target.kelasWali || '7');
    setEditMapel(target.mapel || '');
    setEditNoHp(target.noHp || '');
    setEditError(null);
    setIsEditModalOpen(true);
  };

  // Handler Simpan Edit Pengguna
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setEditError(null);
    setIsSubmittingEdit(true);

    try {
      await dbRepository.updateUser(editUser.id, {
        nama: editNama,
        role: editRole,
        kelasWali: editRole === 'wali_kelas' ? editKelasWali : undefined,
        mapel: editMapel,
        noHp: editNoHp,
      });

      setToastMsg({
        message: `Data ${editNama} berhasil diperbarui!`,
        type: 'success',
      });

      setIsEditModalOpen(false);
      loadUsers(selectedRole, searchQuery);
    } catch (err: any) {
      setEditError(err.message || 'Gagal memperbarui data pengguna.');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  // Handler Buka Modal Reset Sandi
  const openResetModal = (target: User) => {
    setResetTargetUser(target);
    setNewPassword('');
    setConfirmNewPassword('');
    setResetError(null);
    setIsResetModalOpen(true);
  };

  // Handler Simpan Reset Sandi
  const handleSaveResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    setResetError(null);

    if (newPassword.length < 6) {
      setResetError('Kata sandi minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setResetError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsSubmittingReset(true);

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: resetTargetUser.id,
          newPassword: newPassword,
        }),
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        throw new Error(data.error || 'Gagal mereset kata sandi.');
      }

      setToastMsg({
        message: `Kata sandi untuk ${resetTargetUser.nama} berhasil direset!`,
        type: 'success',
      });

      setIsResetModalOpen(false);
    } catch (err: any) {
      setResetError(err.message || 'Gagal mereset kata sandi.');
    } finally {
      setIsSubmittingReset(false);
    }
  };

  // Handler Konfirmasi Hapus Pengguna
  const handleDeleteConfirm = async () => {
    if (!deleteTargetUser) return;

    try {
      const res = await fetch(`/api/admin/users?id=${deleteTargetUser.id}`, {
        method: 'DELETE',
      });

      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        // Fallback ke repository jika API route gagal
        await dbRepository.deleteUser(deleteTargetUser.id);
      }

      setToastMsg({
        message: data.message || `Akun ${deleteTargetUser.nama} telah berhasil dihapus secara permanen.`,
        type: 'success',
      });
      setIsDeleteDialogOpen(false);
      setDeleteTargetUser(null);
      loadUsers(selectedRole, searchQuery);
    } catch (err: any) {
      setToastMsg({
        message: err.message || 'Gagal menghapus akun pengguna.',
        type: 'error',
      });
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Data Pengguna...</p>
      </div>
    );
  }

  // Hitung statistik pengguna
  const totalGuru = usersList.filter((u) => u.role === 'guru').length;
  const totalWali = usersList.filter((u) => u.role === 'wali_kelas').length;
  const totalKepsek = usersList.filter((u) => u.role === 'kepala_sekolah').length;

  return (
    <div className="py-4 px-4 max-w-md md:max-w-3xl mx-auto animate-fade-in pb-24">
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
        title="Manajemen Pengguna"
        subtitle="Kelola Data Guru, Wali Kelas & Kepala Sekolah"
      />

      {/* Ringkasan Statistik */}
      <div className="grid grid-cols-3 gap-2.5 mb-5">
        <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm text-center">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
            Guru
          </span>
          <span className="text-lg font-black text-blue-600">{totalGuru}</span>
        </div>
        <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm text-center">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
            Wali Kelas
          </span>
          <span className="text-lg font-black text-indigo-600">{totalWali}</span>
        </div>
        <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm text-center">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
            Kepala Sekolah
          </span>
          <span className="text-lg font-black text-emerald-600">{totalKepsek}</span>
        </div>
      </div>

      {/* Bar Aksi: Filter, Search & Tambah */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm mb-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Users2 className="w-4 h-4 text-blue-600" />
            <span>Daftar Pengguna ({usersList.length})</span>
          </h3>

          <div className="flex items-center gap-2">
            <Link
              href="/rekap?tab=guru"
              className="py-2 px-3 bg-teal-50 hover:bg-teal-100 text-teal-700 font-extrabold text-xs rounded-xl flex items-center gap-1.5 border border-teal-200 transition cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Rekap Presensi</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setAddError(null);
                setIsAddModalOpen(true);
              }}
              className="py-2 px-3.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Tambah Akun</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {/* Filter Role */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Filter Peran / Role
            </label>
            <select
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                loadUsers(e.target.value, searchQuery);
              }}
              className="w-full h-11 px-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
            >
              <option value="ALL">Semua Peran (Kecuali Admin)</option>
              <option value="guru">Guru Biasa</option>
              <option value="wali_kelas">Wali Kelas</option>
              <option value="kepala_sekolah">Kepala Sekolah</option>
            </select>
          </div>

          {/* Cari Nama / NIP */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Cari Nama / NIP
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  loadUsers(selectedRole, e.target.value);
                }}
                placeholder="Ketik nama atau NIP..."
                className="w-full h-11 pl-9 pr-3 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-4" />
            </div>
          </div>
        </div>
      </div>

      {/* List / Cards Pengguna */}
      {isLoading ? (
        <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-slate-400 font-bold">Memuat data pengguna...</p>
        </div>
      ) : usersList.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200 shadow-sm">
          <Users2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-700 mb-1">Tidak ada data pengguna ditemukan</p>
          <p className="text-[11px] text-slate-400">
            Gunakan tombol "+ Tambah Akun" di atas untuk menambahkan guru baru.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {usersList.map((userItem) => (
            <div
              key={userItem.id}
              className="bg-white rounded-3xl p-4 border border-slate-200 shadow-sm hover:shadow-md transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-700 border border-blue-100 flex items-center justify-center font-black text-sm flex-shrink-0 shadow-sm">
                  {userItem.nama.charAt(0)}
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-extrabold text-sm text-slate-900 leading-tight">
                      {userItem.nama}
                    </h4>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        userItem.role === 'kepala_sekolah'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : userItem.role === 'wali_kelas'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {userItem.role === 'wali_kelas'
                        ? `Wali Kelas ${userItem.kelasWali || ''}`
                        : userItem.role.split('_').join(' ')}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                    NIP: <span className="font-bold text-slate-700">{userItem.username}</span>
                    {userItem.mapel ? ` • Mapel: ${userItem.mapel}` : ''}
                    {userItem.noHp ? ` • WA: ${userItem.noHp}` : ''}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 self-end sm:self-center border-t sm:border-t-0 pt-2 sm:pt-0 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => openResetModal(userItem)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                  title="Reset Kata Sandi"
                >
                  <KeyRound className="w-4 h-4 text-amber-600" />
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(userItem)}
                  className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer"
                  title="Edit Data Pengguna"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDeleteTargetUser(userItem);
                    setIsDeleteDialogOpen(true);
                  }}
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                  title="Hapus Akun"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL TAMBAH PENGGUNA BARU */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 leading-tight">
                  Tambah Akun Pengguna
                </h3>
                <p className="text-xs text-slate-500">Buat akun Guru / Wali Kelas / Kepala Sekolah</p>
              </div>
            </div>

            {addError && (
              <div className="mb-3.5 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleAddUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  NIP / Username <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addUsername}
                  onChange={(e) => setAddUsername(e.target.value)}
                  placeholder="Contoh: 19820515..."
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Lengkap & Gelar <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addNama}
                  onChange={(e) => setAddNama(e.target.value)}
                  placeholder="Contoh: Budi Santoso, S.Pd."
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alamat Email (Opsional)
                </label>
                <input
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="nama.guru@gmail.com"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Peran / Role <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={addRole}
                    onChange={(e) => setAddRole(e.target.value as any)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none bg-white"
                  >
                    <option value="guru">Guru Biasa</option>
                    <option value="wali_kelas">Wali Kelas</option>
                    <option value="kepala_sekolah">Kepala Sekolah</option>
                  </select>
                </div>

                {addRole === 'wali_kelas' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kelas Wali
                    </label>
                    <select
                      value={addKelasWali}
                      onChange={(e) => setAddKelasWali(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none bg-white"
                    >
                      <option value="7">Kelas 7</option>
                      <option value="8">Kelas 8</option>
                      <option value="9">Kelas 9</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Keterangan
                    </label>
                    <input
                      type="text"
                      disabled
                      value={addRole === 'kepala_sekolah' ? 'Kepala Sekolah' : 'Guru Mapel'}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-xs font-semibold"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    value={addMapel}
                    onChange={(e) => setAddMapel(e.target.value)}
                    placeholder="Matematika"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    No. WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={addNoHp}
                    onChange={(e) => setAddNoHp(e.target.value)}
                    placeholder="08123456789"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kata Sandi Awal <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showAddPassword ? 'text' : 'password'}
                    required
                    value={addPassword}
                    onChange={(e) => setAddPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAddPassword(!showAddPassword)}
                    className="absolute right-2.5 top-3 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showAddPassword ? <EyeOff className="w-4 h-4 text-blue-600" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAdd}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  {isSubmittingAdd ? 'Menyimpan...' : 'Simpan Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT PENGGUNA */}
      {isEditModalOpen && editUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 leading-tight">
                  Edit Data Pengguna
                </h3>
                <p className="text-xs text-slate-500">NIP: {editUser.username}</p>
              </div>
            </div>

            {editError && (
              <div className="mb-3.5 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Lengkap & Gelar
                </label>
                <input
                  type="text"
                  required
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  placeholder="Nama Lengkap"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Peran / Role
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as any)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none bg-white"
                  >
                    <option value="guru">Guru Biasa</option>
                    <option value="wali_kelas">Wali Kelas</option>
                    <option value="kepala_sekolah">Kepala Sekolah</option>
                  </select>
                </div>

                {editRole === 'wali_kelas' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Kelas Wali
                    </label>
                    <select
                      value={editKelasWali}
                      onChange={(e) => setEditKelasWali(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none bg-white"
                    >
                      <option value="7">Kelas 7</option>
                      <option value="8">Kelas 8</option>
                      <option value="9">Kelas 9</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Keterangan
                    </label>
                    <input
                      type="text"
                      disabled
                      value={editRole === 'kepala_sekolah' ? 'Kepala Sekolah' : 'Guru Mapel'}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-xs font-semibold"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    value={editMapel}
                    onChange={(e) => setEditMapel(e.target.value)}
                    placeholder="Matematika"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    No. WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={editNoHp}
                    onChange={(e) => setEditNoHp(e.target.value)}
                    placeholder="08123456789"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingEdit}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {isSubmittingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL RESET SANDI OLEH ADMIN */}
      {isResetModalOpen && resetTargetUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setIsResetModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 leading-tight">
                  Reset Sandi Akun
                </h3>
                <p className="text-xs text-slate-500">{resetTargetUser.nama}</p>
              </div>
            </div>

            {resetError && (
              <div className="mb-3.5 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            <form onSubmit={handleSaveResetPassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 focus:border-amber-600 text-xs font-bold text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2.5 top-3 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4 text-amber-600" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-amber-600 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReset}
                  className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 transition cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  {isSubmittingReset ? 'Mereset...' : 'Reset Sandi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DIALOG KONFIRMASI HAPUS PENGGUNA */}
      <Dialog
        isOpen={isDeleteDialogOpen}
        title="Hapus Akun Pengguna"
        description={`Apakah Anda yakin ingin menghapus akun ${deleteTargetUser?.nama || ''} (${deleteTargetUser?.username || ''})? Data presensi terkait akun ini akan disesuaikan.`}
        confirmLabel="Ya, Hapus Akun"
        cancelLabel="Batal"
        isDestructive={true}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setIsDeleteDialogOpen(false);
          setDeleteTargetUser(null);
        }}
      />
    </div>
  );
}

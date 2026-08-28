'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthSession, clearClientSession } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/client';
import { User } from '@/types';
import Header from '@/components/layout/Header';
import Toast from '@/components/ui/Toast';
import Dialog from '@/components/ui/Dialog';
import {
  UserCircle,
  Shield,
  BookOpen,
  Phone,
  LogOut,
  School,
  Edit3,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  Save,
} from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // State Modal Edit Profil
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editNama, setEditNama] = useState('');
  const [editMapel, setEditMapel] = useState('');
  const [editNoHp, setEditNoHp] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // State Modal Ubah Kata Sandi
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    async function loadSession() {
      const session = await getAuthSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session);
      setEditNama(session.nama || '');
      setEditMapel(session.mapel || '');
      setEditNoHp(session.noHp || '');
    }
    loadSession();
  }, [router]);

  const handleLogoutConfirm = async () => {
    await clearClientSession();
    router.replace('/login');
  };

  // Simpan Perubahan Profil ke Supabase
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSavingProfile(true);

    try {
      const supabase = createClient();

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: editNama.trim(),
          subject: editMapel.trim() || null,
          phone: editNoHp.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) {
        throw new Error(error.message);
      }

      // Update state lokal
      const updatedUser: User = {
        ...user,
        nama: editNama.trim(),
        mapel: editMapel.trim(),
        noHp: editNoHp.trim(),
      };
      setUser(updatedUser);
      setIsEditProfileOpen(false);

      setToastMsg({
        message: 'Profil berhasil diperbarui!',
        type: 'success',
      });
    } catch (err: any) {
      setToastMsg({
        message: err?.message || 'Gagal memperbarui profil.',
        type: 'error',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Simpan Kata Sandi Baru ke Supabase Auth
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 6) {
      setPasswordError('Kata sandi minimal 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setIsSavingPassword(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        throw new Error(error.message);
      }

      setIsChangePasswordOpen(false);
      setNewPassword('');
      setConfirmPassword('');

      setToastMsg({
        message: 'Kata sandi berhasil diperbarui!',
        type: 'success',
      });
    } catch (err: any) {
      setPasswordError(err?.message || 'Gagal mengubah kata sandi.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-600">Memuat Profil User...</p>
      </div>
    );
  }

  return (
    <div className="py-4 px-4 max-w-md mx-auto animate-fade-in pb-24">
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
        title="Profil Pengguna"
        subtitle="Informasi Akun & Pengaturan"
      />

      {/* Profile Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm mb-5 text-center flex flex-col items-center relative overflow-hidden">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center text-3xl font-black shadow-lg shadow-blue-500/20 mb-3">
          {user.nama.charAt(0)}
        </div>
        <h2 className="text-base font-extrabold text-slate-900 leading-tight">
          {user.nama}
        </h2>
        <span className="mt-1.5 text-[11px] font-black text-blue-700 bg-blue-50 px-3 py-1 rounded-full uppercase tracking-wider">
          {user.role.split('_').join(' ')}
        </span>

        {/* Tombol Aksi Cepat Edit Profil & Ubah Sandi */}
        <div className="grid grid-cols-2 gap-2.5 w-full mt-5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              setEditNama(user.nama);
              setEditMapel(user.mapel || '');
              setEditNoHp(user.noHp || '');
              setIsEditProfileOpen(true);
            }}
            className="py-2.5 px-3 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Profil</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPasswordError(null);
              setNewPassword('');
              setConfirmPassword('');
              setIsChangePasswordOpen(true);
            }}
            className="py-2.5 px-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-slate-600" />
            <span>Ubah Sandi</span>
          </button>
        </div>
      </div>

      {/* Detail Informasi Akun */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm mb-5 space-y-4">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
          Detail Informasi Akun
        </h3>

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <UserCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">NIP / Username</span>
            <span className="text-xs font-bold text-slate-800">{user.username}</span>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">Tugas / Mata Pelajaran</span>
            <span className="text-xs font-bold text-slate-800">{user.mapel || '-'}</span>
          </div>
        </div>

        {user.kelasWali && (
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-semibold block">Wali Kelas</span>
              <span className="text-xs font-bold text-slate-800">Kelas {user.kelasWali}</span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">No. Handphone (WhatsApp)</span>
            <span className="text-xs font-bold text-slate-800">{user.noHp || '-'}</span>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <School className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">Sekolah</span>
            <span className="text-xs font-bold text-slate-800">SMP PGRI Japah, Blora</span>
          </div>
        </div>
      </div>

      {/* Tombol Logout */}
      <button
        onClick={() => setIsLogoutDialogOpen(true)}
        className="w-full min-h-[48px] bg-rose-50 hover:bg-rose-100 text-rose-600 font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2 border border-rose-200 transition cursor-pointer shadow-sm"
      >
        <LogOut className="w-4 h-4" />
        Keluar dari Aplikasi
      </button>

      {/* DIALOG KONFIRMASI LOGOUT */}
      <Dialog
        isOpen={isLogoutDialogOpen}
        title="Konfirmasi Keluar"
        description="Apakah Anda yakin ingin keluar dari sistem presensi SMP PGRI Japah?"
        confirmLabel="Keluar"
        cancelLabel="Batal"
        isDestructive={true}
        onConfirm={handleLogoutConfirm}
        onCancel={() => setIsLogoutDialogOpen(false)}
      />

      {/* MODAL EDIT PROFIL */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(false)}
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
                  Edit Profil Guru
                </h3>
                <p className="text-xs text-slate-500">Perbarui data diri Anda</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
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

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mata Pelajaran yang Diampu
                </label>
                <input
                  type="text"
                  value={editMapel}
                  onChange={(e) => setEditMapel(e.target.value)}
                  placeholder="Contoh: Matematika / IPA"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  No. Handphone (WhatsApp)
                </label>
                <input
                  type="tel"
                  value={editNoHp}
                  onChange={(e) => setEditNoHp(e.target.value)}
                  placeholder="Contoh: 08123456789"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 focus:border-blue-600 text-xs font-bold text-slate-900 outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingProfile ? 'Menyimpan...' : 'Simpan Profil'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL UBAH KATA SANDI */}
      {isChangePasswordOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setIsChangePasswordOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 leading-tight">
                  Ubah Kata Sandi
                </h3>
                <p className="text-xs text-slate-500">Perbarui kata sandi login Anda</p>
              </div>
            </div>

            {passwordError && (
              <div className="mb-3.5 p-3 bg-rose-50 border border-rose-100 rounded-2xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleSavePassword} className="space-y-3.5">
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
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 focus:border-indigo-600 text-xs font-bold text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-2.5 top-3 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Konfirmasi Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl border border-slate-200 focus:border-indigo-600 text-xs font-bold text-slate-900 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-3 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingPassword}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/20 transition cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  {isSavingPassword ? 'Menyimpan...' : 'Perbarui Sandi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

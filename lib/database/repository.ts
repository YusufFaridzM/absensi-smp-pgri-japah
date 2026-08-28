import { Siswa, AttendanceRecord, User, AttendanceSummary } from '@/types';
import { getTodayDateString, getCurrentTimeString } from '../utils/helper';
import { createClient } from '../supabase/client';

// Helper to map DB Student to App Siswa
function mapDbStudentToSiswa(row: any): Siswa {
  return {
    id: row.id,
    nisn: row.nis,
    nama: row.name,
    kelas: row.grade,
    jenisKelamin: row.gender as 'L' | 'P',
    qrCode: row.qr_token_id,
    status: row.status as 'AKTIF' | 'NONAKTIF',
  };
}

export const dbRepository = {
  // SISWA METHODS
  async getAllSiswa(kelas?: string): Promise<Siswa[]> {
    const supabase = createClient();
    let query = supabase.from('students').select('*').order('name', { ascending: true });
    
    if (kelas && kelas !== 'ALL') {
      query = query.eq('grade', kelas);
    }
    
    const { data, error } = await query;
    if (error) {
      console.error('Error fetching students:', error);
      return [];
    }
    return data.map(mapDbStudentToSiswa);
  },

  async findSiswaById(id: string): Promise<Siswa | null> {
    const supabase = createClient();
    const { data, error } = await supabase.from('students').select('*').eq('id', id).single();
    if (error || !data) return null;
    return mapDbStudentToSiswa(data);
  },

  async findSiswaByQr(qrCode: string): Promise<Siswa | null> {
    const supabase = createClient();
    // Cari di kolom qr_token_id atau nis (untuk fallback)
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .or(`qr_token_id.eq.${qrCode},nis.eq.${qrCode}`)
      .single();
      
    if (error || !data) return null;
    return mapDbStudentToSiswa(data);
  },

  async createSiswa(siswaData: Omit<Siswa, 'id' | 'qrCode'>): Promise<Siswa> {
    const supabase = createClient();
    const qrToken = `QR-${siswaData.nisn}`;
    
    const { data, error } = await supabase.from('students').insert({
      nis: siswaData.nisn,
      name: siswaData.nama,
      grade: siswaData.kelas,
      gender: siswaData.jenisKelamin,
      status: siswaData.status,
      qr_token_id: qrToken
    }).select().single();

    if (error) {
      throw new Error(error.message);
    }
    return mapDbStudentToSiswa(data);
  },

  async updateSiswa(id: string, updateData: Partial<Siswa>): Promise<Siswa | null> {
    const supabase = createClient();
    
    const payload: any = {};
    if (updateData.nisn) payload.nis = updateData.nisn;
    if (updateData.nama) payload.name = updateData.nama;
    if (updateData.kelas) payload.grade = updateData.kelas;
    if (updateData.jenisKelamin) payload.gender = updateData.jenisKelamin;
    if (updateData.status) payload.status = updateData.status;

    const { data, error } = await supabase.from('students').update(payload).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data ? mapDbStudentToSiswa(data) : null;
  },

  async deleteSiswa(id: string): Promise<boolean> {
    const supabase = createClient();
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return true;
  },

  // ATTENDANCE METHODS
  async recordAttendance(
    siswaId: string,
    status: AttendanceRecord['status'],
    recordedBy: string, // Ini akan dilewati karena user_id diambil dari session di server, tapi fallback name
    keterangan?: string
  ): Promise<AttendanceRecord> {
    const supabase = createClient();
    
    // Check if record exists today
    const dateStr = getTodayDateString();
    
    // Ambil User ID
    const { data: { session } } = await supabase.auth.getSession();
    
    // Insert/Upsert
    const { data, error } = await supabase.from('attendance').upsert({
      student_id: siswaId,
      date: dateStr,
      time: getCurrentTimeString(),
      status: status,
      notes: keterangan || null,
      user_id: session?.user?.id || null
    }, {
      onConflict: 'student_id, date'
    }).select('*, students(nis, name, grade), profiles(full_name)').single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      siswaId: data.student_id,
      nisn: data.students.nis,
      nama: data.students.name,
      kelas: data.students.grade,
      tanggal: data.date,
      waktu: data.time,
      status: data.status as AttendanceRecord['status'],
      keterangan: data.notes,
      recordedBy: data.profiles?.full_name || recordedBy,
    };
  },

  // TEACHER ATTENDANCE METHODS
  validateTeacherQrToken(token: string): { valid: boolean; message?: string } {
    if (!token.startsWith('PRESENSI_GURU_SMP_PGRI_JAPAH_')) {
      return { valid: false, message: 'QR Code bukan token resmi presensi guru.' };
    }

    const parts = token.split('_');
    const timestamp = parseInt(parts[5], 10);
    if (!timestamp || isNaN(timestamp)) {
      return { valid: false, message: 'Format token QR guru tidak valid.' };
    }

    // Token berlaku maksimal 3 menit untuk mencegah screenshot basi
    const now = Date.now();
    const maxAgeMs = 3 * 60 * 1000;
    if (now - timestamp > maxAgeMs) {
      return { valid: false, message: 'Token QR guru telah kedaluwarsa. Silakan scan QR terbaru di layar.' };
    }

    return { valid: true };
  },

  async getTeacherTodayAttendance(userId: string): Promise<{ recorded: boolean; time?: string; status?: string } | null> {
    const supabase = createClient();
    const dateStr = getTodayDateString();

    try {
      const { data, error } = await supabase
        .from('teacher_attendance')
        .select('*')
        .eq('user_id', userId)
        .eq('date', dateStr)
        .single();

      if (!error && data) {
        return {
          recorded: true,
          time: data.time,
          status: data.status,
        };
      }
    } catch (e) {
      // Fallback
    }

    // Check localStorage fallback in browser
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`teacher_att_${userId}_${dateStr}`);
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          // ignore
        }
      }
    }

    return null;
  },

  async recordTeacherAttendance(user: User, status: 'HADIR' | 'IZIN' | 'SAKIT' = 'HADIR', keterangan?: string) {
    const supabase = createClient();
    const dateStr = getTodayDateString();
    const timeStr = getCurrentTimeString();

    // Simpan ke tabel teacher_attendance jika ada di Supabase
    try {
      const { data, error } = await supabase.from('teacher_attendance').upsert({
        user_id: user.id,
        date: dateStr,
        time: timeStr,
        status: status,
        notes: keterangan || null
      }, {
        onConflict: 'user_id, date'
      }).select().single();

      if (!error && data) {
        if (typeof window !== 'undefined') {
          localStorage.setItem(`teacher_att_${user.id}_${dateStr}`, JSON.stringify({
            recorded: true,
            time: timeStr,
            status: status
          }));
        }
        return data;
      }
    } catch (e) {
      console.warn('Teacher attendance table fallback:', e);
    }

    // Local fallback
    if (typeof window !== 'undefined') {
      localStorage.setItem(`teacher_att_${user.id}_${dateStr}`, JSON.stringify({
        recorded: true,
        time: timeStr,
        status: status
      }));
    }

    return {
      id: `teacher-${user.id}-${dateStr}`,
      userId: user.id,
      nama: user.nama,
      date: dateStr,
      time: timeStr,
      status,
    };
  },

  async getAttendanceRecords(filter?: {
    tanggal?: string;
    kelas?: string;
    status?: string;
    search?: string;
  }): Promise<AttendanceRecord[]> {
    const supabase = createClient();
    
    let query = supabase.from('attendance').select(`
      *,
      students!inner(nis, name, grade),
      profiles(full_name)
    `).order('time', { ascending: false });

    if (filter?.tanggal) {
      query = query.eq('date', filter.tanggal);
    }
    
    if (filter?.kelas && filter.kelas !== 'ALL') {
      query = query.eq('students.grade', filter.kelas);
    }
    
    if (filter?.status && filter.status !== 'ALL') {
      query = query.eq('status', filter.status);
    }

    if (filter?.search) {
      // Need a bit complex filtering since students table is joined
      query = query.ilike('students.name', `%${filter.search}%`);
    }

    const { data, error } = await query;
    if (error) return [];

    return data.map((row: any) => ({
      id: row.id,
      siswaId: row.student_id,
      nisn: row.students.nis,
      nama: row.students.name,
      kelas: row.students.grade,
      tanggal: row.date,
      waktu: row.time,
      status: row.status as AttendanceRecord['status'],
      keterangan: row.notes,
      recordedBy: row.profiles?.full_name || 'System',
    }));
  },

  async getSummary(tanggal?: string, kelas?: string): Promise<AttendanceSummary> {
    const targetDate = tanggal || getTodayDateString();
    
    const allStudents = await this.getAllSiswa(kelas);
    const records = await this.getAttendanceRecords({ tanggal: targetDate, kelas });

    const totalSiswa = allStudents.length;
    let totalHadir = 0;
    let totalIzin = 0;
    let totalSakit = 0;
    let totalAlpa = 0;

    records.forEach((r) => {
      if (r.status === 'HADIR') totalHadir++;
      else if (r.status === 'IZIN') totalIzin++;
      else if (r.status === 'SAKIT') totalSakit++;
      else if (r.status === 'ALPA') totalAlpa++;
    });

    const recordedCount = totalHadir + totalIzin + totalSakit + totalAlpa;
    const unrecorded = Math.max(0, totalSiswa - recordedCount);
    const effectiveAlpa = totalAlpa + unrecorded;

    const persentaseKehadiran = totalSiswa > 0 ? Math.round((totalHadir / totalSiswa) * 100) : 0;

    return {
      totalSiswa,
      totalHadir,
      totalIzin,
      totalSakit,
      totalAlpa: effectiveAlpa,
      persentaseKehadiran,
    };
  }
};

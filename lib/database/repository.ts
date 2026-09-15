import {
  Siswa,
  AttendanceRecord,
  User,
  AttendanceSummary,
  TeacherAttendanceRecord,
  TeacherAttendanceSummary,
} from '@/types';
import { getTodayDateString, getCurrentTimeString, getMonthDateRange } from '../utils/helper';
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

  async bulkCreateSiswa(siswaList: Array<Omit<Siswa, 'id' | 'qrCode'>>): Promise<{ success: number; failed: number; errors: string[] }> {
    const supabase = createClient();
    let success = 0;
    let failed = 0;
    const errors: string[] = [];

    // Lakukan insert per batch atau sequential agar jika ada 1 yang duplicate/error, yang lain tetap masuk
    for (const s of siswaList) {
      try {
        const qrToken = `QR-${s.nisn}`;
        const { error } = await supabase.from('students').insert({
          nis: s.nisn,
          name: s.nama,
          grade: s.kelas,
          gender: s.jenisKelamin || 'L',
          status: s.status || 'AKTIF',
          qr_token_id: qrToken,
        });

        if (error) {
          failed++;
          errors.push(`${s.nama} (${s.nisn}): ${error.message}`);
        } else {
          success++;
        }
      } catch (err: any) {
        failed++;
        errors.push(`${s.nama} (${s.nisn}): ${err.message || 'Error tidak diketahui'}`);
      }
    }

    return { success, failed, errors };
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
    keterangan?: string,
    targetDate?: string
  ): Promise<AttendanceRecord> {
    const supabase = createClient();
    
    // Check if record exists today or on target date
    const dateStr = targetDate || getTodayDateString();
    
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
      nisn: data.students?.nis,
      nama: data.students?.name,
      kelas: data.students?.grade,
      tanggal: data.date,
      waktu: data.time,
      status: data.status as AttendanceRecord['status'],
      keterangan: data.notes,
      recordedBy: data.profiles?.full_name || recordedBy,
    };
  },

  async recordStudentCheckout(
    siswaId: string,
    recordedBy: string,
    targetDate?: string
  ): Promise<{ success: boolean; waktuPulang: string; record: AttendanceRecord; message: string }> {
    const supabase = createClient();
    const dateStr = targetDate || getTodayDateString();
    const timeStr = getCurrentTimeString();

    // 1. Cek apakah sudah ada catatan presensi hari ini
    const { data: existing } = await supabase
      .from('attendance')
      .select('*, students(nis, name, grade), profiles(full_name)')
      .eq('student_id', siswaId)
      .eq('date', dateStr)
      .maybeSingle();

    const { data: { session } } = await supabase.auth.getSession();

    if (existing) {
      const rawNotes = existing.notes || '';
      const cleanNotes = rawNotes.replace(/\[PULANG:\s*[\d:]+\]/g, '').trim();
      const newNotes = cleanNotes ? `${cleanNotes} [PULANG: ${timeStr}]` : `[PULANG: ${timeStr}]`;

      let updatePayload: any = {
        notes: newNotes,
        status: existing.status === 'ALPA' ? 'HADIR' : existing.status,
      };

      try {
        const { data: updated, error: updateErr } = await supabase
          .from('attendance')
          .update({
            ...updatePayload,
            out_time: timeStr,
          })
          .eq('id', existing.id)
          .select('*, students(nis, name, grade), profiles(full_name)')
          .single();

        if (!updateErr && updated) {
          return {
            success: true,
            waktuPulang: timeStr,
            record: {
              id: updated.id,
              siswaId: updated.student_id,
              nisn: updated.students?.nis,
              nama: updated.students?.name,
              kelas: updated.students?.grade,
              tanggal: updated.date,
              waktu: updated.time,
              waktuPulang: timeStr,
              status: updated.status as AttendanceRecord['status'],
              keterangan: cleanNotes || undefined,
              recordedBy: updated.profiles?.full_name || recordedBy,
            },
            message: `Berhasil absen pulang pukul ${timeStr} WIB`,
          };
        }
      } catch (e) {
        // Fallback jika out_time belum ada di schema
      }

      const { data: fallbackUpdated, error: fbErr } = await supabase
        .from('attendance')
        .update(updatePayload)
        .eq('id', existing.id)
        .select('*, students(nis, name, grade), profiles(full_name)')
        .single();

      if (fbErr) throw new Error(fbErr.message);

      return {
        success: true,
        waktuPulang: timeStr,
        record: {
          id: fallbackUpdated.id,
          siswaId: fallbackUpdated.student_id,
          nisn: fallbackUpdated.students?.nis,
          nama: fallbackUpdated.students?.name,
          kelas: fallbackUpdated.students?.grade,
          tanggal: fallbackUpdated.date,
          waktu: fallbackUpdated.time,
          waktuPulang: timeStr,
          status: fallbackUpdated.status as AttendanceRecord['status'],
          keterangan: cleanNotes || undefined,
          recordedBy: fallbackUpdated.profiles?.full_name || recordedBy,
        },
        message: `Berhasil absen pulang pukul ${timeStr} WIB`,
      };
    } else {
      // Jika siswa belum absen masuk, otomatis buat record masuk sekaligus catat pulang
      const newNotes = `[PULANG: ${timeStr}] (Langsung Absen Pulang)`;
      const { data: inserted, error: insertErr } = await supabase
        .from('attendance')
        .insert({
          student_id: siswaId,
          date: dateStr,
          time: timeStr,
          status: 'HADIR',
          notes: newNotes,
          user_id: session?.user?.id || null,
        })
        .select('*, students(nis, name, grade), profiles(full_name)')
        .single();

      if (insertErr) throw new Error(insertErr.message);

      return {
        success: true,
        waktuPulang: timeStr,
        record: {
          id: inserted.id,
          siswaId: inserted.student_id,
          nisn: inserted.students?.nis,
          nama: inserted.students?.name,
          kelas: inserted.students?.grade,
          tanggal: inserted.date,
          waktu: inserted.time,
          waktuPulang: timeStr,
          status: 'HADIR',
          keterangan: 'Langsung Absen Pulang',
          recordedBy: inserted.profiles?.full_name || recordedBy,
        },
        message: `Presensi dicatat & langsung absen pulang pukul ${timeStr} WIB`,
      };
    }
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

    // Token berlaku dengan toleransi selisih jam perangkat (30 menit)
    // Ini mencegah penolakan jika jam laptop admin & HP guru berbeda beberapa menit
    const now = Date.now();
    const maxAgeMs = 30 * 60 * 1000;
    if (Math.abs(now - timestamp) > maxAgeMs) {
      return { valid: false, message: 'Token QR guru telah kedaluwarsa. Silakan scan QR terbaru di layar.' };
    }

    return { valid: true };
  },

  async getTeacherTodayAttendance(userId: string): Promise<{ recorded: boolean; time?: string; waktuPulang?: string; status?: string; keterangan?: string } | null> {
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
        let waktuPulang = data.out_time;
        if (!waktuPulang && data.notes) {
          const match = String(data.notes).match(/\[PULANG:\s*([\d:]+)\]/);
          if (match) waktuPulang = match[1];
        }

        return {
          recorded: true,
          time: data.time,
          waktuPulang,
          status: data.status,
          keterangan: data.notes ? String(data.notes).replace(/\[PULANG:\s*[\d:]+\]/g, '').trim() : undefined,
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
          const parsed = JSON.parse(stored);
          return {
            recorded: true,
            time: parsed.time,
            waktuPulang: parsed.waktuPulang,
            status: parsed.status,
            keterangan: parsed.keterangan,
          };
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
            status: status,
            keterangan: keterangan || '',
          }));
        }
        return data;
      }
    } catch (e) {
      console.warn('Teacher attendance table fallback:', e);
    }

    // Local fallback
    if (typeof window !== 'undefined') {
      const record = {
        id: `teacher-${user.id}-${dateStr}`,
        userId: user.id,
        nama: user.nama,
        username: user.username,
        role: user.role,
        mapel: user.mapel,
        tanggal: dateStr,
        waktu: timeStr,
        status: status,
        keterangan: keterangan || '',
      };
      localStorage.setItem(`teacher_att_${user.id}_${dateStr}`, JSON.stringify(record));
      
      // Simpan juga ke index list rekap lokal
      const listKey = `all_teacher_records_${dateStr}`;
      const existingList = JSON.parse(localStorage.getItem(listKey) || '[]');
      const filtered = existingList.filter((item: any) => item.userId !== user.id);
      filtered.push(record);
      localStorage.setItem(listKey, JSON.stringify(filtered));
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

  async recordTeacherCheckout(user: User, targetDate?: string): Promise<{ success: boolean; waktuPulang: string; message: string }> {
    const supabase = createClient();
    const dateStr = targetDate || getTodayDateString();
    const timeStr = getCurrentTimeString();

    // 1. Coba update di Supabase teacher_attendance
    try {
      const { data: existing } = await supabase
        .from('teacher_attendance')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', dateStr)
        .maybeSingle();

      const existingNotes = existing?.notes || '';
      const cleanNotes = existingNotes.replace(/\[PULANG:\s*[\d:]+\]/g, '').trim();
      const newNotes = cleanNotes ? `${cleanNotes} [PULANG: ${timeStr}]` : `[PULANG: ${timeStr}]`;

      try {
        await supabase
          .from('teacher_attendance')
          .upsert({
            user_id: user.id,
            date: dateStr,
            time: existing?.time || timeStr,
            out_time: timeStr,
            status: existing?.status || 'HADIR',
            notes: newNotes,
          }, { onConflict: 'user_id, date' });
      } catch {
        await supabase
          .from('teacher_attendance')
          .upsert({
            user_id: user.id,
            date: dateStr,
            time: existing?.time || timeStr,
            status: existing?.status || 'HADIR',
            notes: newNotes,
          }, { onConflict: 'user_id, date' });
      }
    } catch (err) {
      console.warn('Teacher checkout error in supabase:', err);
    }

    // 2. Simpan juga di localStorage fallback
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`teacher_att_${user.id}_${dateStr}`);
      let parsed = stored ? JSON.parse(stored) : { recorded: true, time: timeStr, status: 'HADIR' };
      parsed.waktuPulang = timeStr;
      localStorage.setItem(`teacher_att_${user.id}_${dateStr}`, JSON.stringify(parsed));

      // Update index list rekap
      const listKey = `all_teacher_records_${dateStr}`;
      const existingList: any[] = JSON.parse(localStorage.getItem(listKey) || '[]');
      const item = existingList.find((x) => x.userId === user.id && x.tanggal === dateStr);
      if (item) {
        item.waktuPulang = timeStr;
        localStorage.setItem(listKey, JSON.stringify(existingList));
      }
    }

    return {
      success: true,
      waktuPulang: timeStr,
      message: `Presensi Pulang Berhasil! Tercatat pukul ${timeStr} WIB`,
    };
  },

  async getAllTeacherAttendance(filter?: {
    tanggal?: string;
    bulan?: string;
    status?: string;
    search?: string;
  }): Promise<TeacherAttendanceRecord[]> {
    const supabase = createClient();
    let records: TeacherAttendanceRecord[] = [];

    // 1. Coba ambil dari Supabase
    try {
      let query = supabase
        .from('teacher_attendance')
        .select(`
          id,
          user_id,
          date,
          time,
          status,
          notes,
          profiles(id, full_name, username, role)
        `)
        .order('date', { ascending: false })
        .order('time', { ascending: false });

      if (filter?.tanggal) {
        query = query.eq('date', filter.tanggal);
      } else if (filter?.bulan) {
        const { startDate, endDate } = getMonthDateRange(filter.bulan);
        query = query.gte('date', startDate).lte('date', endDate);
      } else {
        query = query.eq('date', getTodayDateString());
      }

      if (filter?.status && filter.status !== 'ALL') {
        query = query.eq('status', filter.status);
      }

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        records = data.map((row: any) => {
          let waktuPulang = row.out_time;
          if (!waktuPulang && row.notes) {
            const match = String(row.notes).match(/\[PULANG:\s*([\d:]+)\]/);
            if (match) waktuPulang = match[1];
          }

          return {
            id: row.id,
            userId: row.user_id,
            nama: row.profiles?.full_name || 'Guru',
            username: row.profiles?.username || '-',
            role: row.profiles?.role || 'guru',
            mapel: '-',
            tanggal: row.date,
            waktu: row.time,
            waktuPulang,
            status: row.status,
            keterangan: row.notes ? String(row.notes).replace(/\[PULANG:\s*[\d:]+\]/g, '').trim() : undefined,
          };
        });
      } else if (error) {
        // Fallback jika foreign key join gagal: ambil data teacher_attendance lalu join profiles terpisah
        let rawQuery = supabase
          .from('teacher_attendance')
          .select('*')
          .order('date', { ascending: false })
          .order('time', { ascending: false });

        if (filter?.tanggal) {
          rawQuery = rawQuery.eq('date', filter.tanggal);
        } else if (filter?.bulan) {
          const { startDate, endDate } = getMonthDateRange(filter.bulan);
          rawQuery = rawQuery.gte('date', startDate).lte('date', endDate);
        } else {
          rawQuery = rawQuery.eq('date', getTodayDateString());
        }

        const { data: rawAtt, error: rawErr } = await rawQuery;

        if (!rawErr && rawAtt && rawAtt.length > 0) {
          const { data: allProfiles } = await supabase.from('profiles').select('id, full_name, username, role');
          const profileMap = new Map((allProfiles || []).map((p: any) => [p.id, p]));

          records = rawAtt.map((row: any) => {
            const p = profileMap.get(row.user_id);
            let waktuPulang = row.out_time;
            if (!waktuPulang && row.notes) {
              const match = String(row.notes).match(/\[PULANG:\s*([\d:]+)\]/);
              if (match) waktuPulang = match[1];
            }

            return {
              id: row.id,
              userId: row.user_id,
              nama: p?.full_name || 'Guru',
              username: p?.username || '-',
              role: p?.role || 'guru',
              mapel: '-',
              tanggal: row.date,
              waktu: row.time,
              waktuPulang,
              status: row.status,
              keterangan: row.notes ? String(row.notes).replace(/\[PULANG:\s*[\d:]+\]/g, '').trim() : undefined,
            };
          });
        }
      }
    } catch (e) {
      console.warn('Error querying teacher attendance:', e);
    }

    // 2. Gabungkan dengan data lokal jika belum ada di Supabase
    if (typeof window !== 'undefined') {
      try {
        const targetDate = filter?.tanggal;
        const targetMonth = filter?.bulan;

        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (!key || !key.startsWith('all_teacher_records_')) continue;
          const dateFromKey = key.replace('all_teacher_records_', '');

          let isMatch = false;
          if (targetDate && dateFromKey === targetDate) isMatch = true;
          else if (targetMonth && dateFromKey.startsWith(targetMonth)) isMatch = true;
          else if (!targetDate && !targetMonth && dateFromKey === getTodayDateString()) isMatch = true;

          if (isMatch) {
            const localList: TeacherAttendanceRecord[] = JSON.parse(localStorage.getItem(key) || '[]');
            localList.forEach((localItem) => {
              if (!records.some((r) => r.userId === localItem.userId && r.tanggal === localItem.tanggal)) {
                records.push(localItem);
              }
            });
          }
        }
      } catch (err) {
        // ignore
      }
    }

    // 3. Filter berdasarkan Status & Pencarian
    if (filter?.status && filter.status !== 'ALL') {
      records = records.filter((r) => r.status === filter.status);
    }

    if (filter?.search) {
      const q = filter.search.toLowerCase();
      records = records.filter(
        (r) =>
          r.nama.toLowerCase().includes(q) ||
          r.username.toLowerCase().includes(q) ||
          (r.mapel && r.mapel.toLowerCase().includes(q))
      );
    }

    return records;
  },

  async getTeacherSummary(arg?: string | { tanggal?: string; bulan?: string }): Promise<TeacherAttendanceSummary> {
    let queryFilter: { tanggal?: string; bulan?: string } = {};
    if (typeof arg === 'string') {
      queryFilter = { tanggal: arg };
    } else if (arg) {
      queryFilter = arg;
    } else {
      queryFilter = { tanggal: getTodayDateString() };
    }

    const allTeachers = await this.getAllUsers({ role: 'ALL' });
    const totalGuru = allTeachers.length > 0 ? allTeachers.length : 0;

    const records = await this.getAllTeacherAttendance(queryFilter);

    let totalHadir = 0;
    let totalIzin = 0;
    let totalSakit = 0;
    const uniquePresentUserIds = new Set<string>();

    records.forEach((r) => {
      if (r.status === 'HADIR') {
        totalHadir++;
        uniquePresentUserIds.add(r.userId);
      } else if (r.status === 'IZIN') {
        totalIzin++;
        uniquePresentUserIds.add(r.userId);
      } else if (r.status === 'SAKIT') {
        totalSakit++;
        uniquePresentUserIds.add(r.userId);
      }
    });

    const isDaily = !!queryFilter.tanggal;
    const recordedCount = uniquePresentUserIds.size;
    const totalBelumAbsen = isDaily ? Math.max(0, totalGuru - recordedCount) : 0;

    let persentaseKehadiran = 0;
    if (isDaily) {
      persentaseKehadiran = totalGuru > 0 ? Math.round((totalHadir / totalGuru) * 100) : 0;
    } else {
      const totalPresensi = totalHadir + totalIzin + totalSakit;
      persentaseKehadiran = totalPresensi > 0 ? Math.round((totalHadir / totalPresensi) * 100) : 0;
    }

    return {
      totalGuru,
      totalHadir,
      totalIzin,
      totalSakit,
      totalBelumAbsen,
      guruHadirUnik: recordedCount,
      persentaseKehadiran,
    };
  },

  async getAttendanceRecords(filter?: {
    tanggal?: string;
    bulan?: string;
    kelas?: string;
    status?: string;
    search?: string;
  }): Promise<AttendanceRecord[]> {
    const supabase = createClient();
    
    let query = supabase.from('attendance').select(`
      *,
      students!inner(nis, name, grade),
      profiles(full_name)
    `).order('date', { ascending: false }).order('time', { ascending: false });

    if (filter?.tanggal) {
      query = query.eq('date', filter.tanggal);
    } else if (filter?.bulan) {
      const { startDate, endDate } = getMonthDateRange(filter.bulan);
      query = query.gte('date', startDate).lte('date', endDate);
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

    return data.map((row: any) => {
      let waktuPulang: string | undefined = row.out_time;
      let notesClean = row.notes;
      if (row.notes) {
        const match = String(row.notes).match(/\[PULANG:\s*([\d:]+)\]/);
        if (match) {
          if (!waktuPulang) waktuPulang = match[1];
          notesClean = String(row.notes).replace(/\[PULANG:\s*[\d:]+\]/g, '').trim();
        }
      }

      // Otomasi jam pulang siswa: jika pagi hadir, jam pulang disamakan jam 1 siang (13:00:00)
      if (row.status === 'HADIR' && !waktuPulang) {
        waktuPulang = '13:00:00';
      }

      return {
        id: row.id,
        siswaId: row.student_id,
        nisn: row.students?.nis,
        nama: row.students?.name,
        kelas: row.students?.grade,
        tanggal: row.date,
        waktu: row.time,
        waktuPulang: waktuPulang,
        status: row.status as AttendanceRecord['status'],
        keterangan: notesClean || undefined,
        recordedBy: row.profiles?.full_name || 'System',
      };
    });
  },

  async getSummary(
    arg?: string | { tanggal?: string; bulan?: string; kelas?: string },
    kelasParam?: string
  ): Promise<AttendanceSummary> {
    let filter: { tanggal?: string; bulan?: string; kelas?: string } = {};
    if (typeof arg === 'string') {
      filter = { tanggal: arg, kelas: kelasParam };
    } else if (arg) {
      filter = arg;
    } else {
      filter = { tanggal: getTodayDateString(), kelas: kelasParam };
    }
    
    const allStudents = await this.getAllSiswa(filter.kelas);
    const records = await this.getAttendanceRecords(filter);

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
    const totalBelumAbsen = Math.max(0, totalSiswa - recordedCount);

    const divisor = filter.bulan ? recordedCount : totalSiswa;
    const persentaseKehadiran = divisor > 0 ? Math.round((totalHadir / divisor) * 100) : 0;

    return {
      totalSiswa,
      totalHadir,
      totalIzin,
      totalSakit,
      totalAlpa,
      totalBelumAbsen,
      persentaseKehadiran,
    };
  },

  async getWeeklyAttendance(filterKelas?: string): Promise<{ day: string; date: string; hadir: number; isToday: boolean }[]> {
    const supabase = createClient();
    const today = getTodayDateString();

    // Hitung tanggal Senin sampai Sabtu untuk minggu berjalan
    const now = new Date(today);
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);

    const dayNames = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const weekDates: string[] = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const dayStr = String(d.getDate()).padStart(2, '0');
      weekDates.push(`${y}-${m}-${dayStr}`);
    }

    const mondayStr = weekDates[0];
    const saturdayStr = weekDates[5];

    try {
      let query = supabase
        .from('attendance')
        .select('date, status, students!inner(grade)')
        .gte('date', mondayStr)
        .lte('date', saturdayStr);

      if (filterKelas && filterKelas !== 'ALL') {
        query = query.eq('students.grade', filterKelas);
      }

      const { data: records } = await query;
      const allStudents = await this.getAllSiswa(filterKelas);
      const totalSiswa = allStudents.length || 1;

      return weekDates.map((dStr, idx) => {
        const dayRecords = (records || []).filter((r: any) => r.date === dStr);
        const totalHadir = dayRecords.filter((r: any) => r.status === 'HADIR').length;
        const persentase = Math.min(100, Math.round((totalHadir / totalSiswa) * 100));
        return {
          day: dayNames[idx],
          date: dStr,
          hadir: persentase,
          isToday: dStr === today,
        };
      });
    } catch {
      return dayNames.map((day, idx) => ({
        day,
        date: weekDates[idx],
        hadir: 0,
        isToday: weekDates[idx] === today,
      }));
    }
  },

  // --- MANAJEMEN PENGGUNA (GURU, WALI KELAS, KEPALA SEKOLAH - KECUALI ADMIN) ---
  async getAllUsers(filter?: { role?: string; search?: string }): Promise<User[]> {
    const supabase = createClient();
    try {
      let query = supabase
        .from('profiles')
        .select('*')
        .neq('role', 'admin') // Saring/kecualikan role admin
        .order('created_at', { ascending: false });

      if (filter?.role && filter.role !== 'ALL') {
        query = query.eq('role', filter.role);
      }

      if (filter?.search) {
        const q = filter.search.trim();
        query = query.or(`full_name.ilike.%${q}%,username.ilike.%${q}%`);
      }

      const { data, error } = await query;
      if (error || !data) return [];

      return data.map((row: any) => ({
        id: row.id,
        username: row.username,
        nama: row.full_name || 'Tanpa Nama',
        role: row.role,
        mapel: row.subject || undefined,
        noHp: row.phone || undefined,
        kelasWali: row.homeroom_class || undefined,
        isAdmin: row.role === 'admin',
        createdAt: row.created_at || new Date().toISOString(),
      }));
    } catch (e) {
      console.warn('Error fetching all users:', e);
      return [];
    }
  },

  async updateUser(id: string, updateData: {
    nama?: string;
    role?: 'guru' | 'wali_kelas' | 'kepala_sekolah';
    mapel?: string;
    noHp?: string;
    kelasWali?: string;
  }): Promise<boolean> {
    try {
      if (typeof window !== 'undefined') {
        try {
          const res = await fetch('/api/profile/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: id,
              nama: updateData.nama,
              role: updateData.role,
              mapel: updateData.mapel,
              noHp: updateData.noHp,
              kelasWali: updateData.kelasWali,
            }),
          });
          if (res.ok) return true;
        } catch (apiErr) {
          console.warn('API updateUser warning:', apiErr);
        }
      }

      if (typeof window !== 'undefined' && updateData.noHp !== undefined) {
        localStorage.setItem(`profile_phone_${id}`, updateData.noHp.trim());
      }
      if (typeof window !== 'undefined' && updateData.mapel !== undefined) {
        localStorage.setItem(`profile_mapel_${id}`, updateData.mapel.trim());
      }

      const supabase = createClient();
      const payload: any = {
        updated_at: new Date().toISOString(),
      };

      if (updateData.nama !== undefined) payload.full_name = updateData.nama.trim();
      if (updateData.role !== undefined) payload.role = updateData.role;
      if (updateData.kelasWali !== undefined) {
        payload.homeroom_class = updateData.role === 'wali_kelas' ? updateData.kelasWali : null;
      }

      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', id);

      if (error) {
        console.warn('DB update warning:', error);
      }

      return true;
    } catch (e) {
      console.error('Error updating user profile:', e);
      throw e;
    }
  },

  async deleteUser(id: string): Promise<boolean> {
    const supabase = createClient();
    try {
      // Hapus data dari profiles (akan cascade ke relasi lainnya)
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', id)
        .neq('role', 'admin'); // Proteksi ekstra agar admin tidak bisa terhapus

      if (error) throw error;
      return true;
    } catch (e) {
      console.error('Error deleting user profile:', e);
      throw e;
    }
  },
};

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const { userId, nama, mapel, noHp, avatarUrl, role, kelasWali } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID wajib disertakan.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const supabase = serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey, {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        })
      : createClient(supabaseUrl, supabaseAnonKey);

    // 1. Ambil profil yang ada saat ini agar data lain tidak tertimpa
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    const updatePayload: Record<string, any> = {
      id: userId,
      updated_at: new Date().toISOString(),
    };

    if (nama !== undefined) updatePayload.full_name = nama.trim();
    if (role !== undefined) updatePayload.role = role;
    if (kelasWali !== undefined) {
      updatePayload.homeroom_class = role === 'wali_kelas' ? kelasWali : null;
    }

    if (existingProfile) {
      if (!updatePayload.username && existingProfile.username) {
        updatePayload.username = existingProfile.username;
      }
      if (!updatePayload.role && existingProfile.role) {
        updatePayload.role = existingProfile.role;
      }
      if (updatePayload.homeroom_class === undefined && existingProfile.homeroom_class !== undefined) {
        updatePayload.homeroom_class = existingProfile.homeroom_class;
      }
    }

    // 2. Upsert data dasar yang dijamin ada di tabel profiles
    let { error: profileError } = await supabase
      .from('profiles')
      .upsert(updatePayload, { onConflict: 'id' });

    if (profileError) {
      console.warn('Profile table upsert warning:', profileError);
    }

    // Coba simpan phone & subject jika kolom tersebut ada di database (abaikan jika kolom belum ada)
    if (noHp !== undefined || mapel !== undefined) {
      const extraPayload: Record<string, any> = { id: userId };
      if (noHp !== undefined) extraPayload.phone = noHp.trim() || null;
      if (mapel !== undefined) extraPayload.subject = mapel.trim() || null;
      try {
        await supabase.from('profiles').update(extraPayload).eq('id', userId);
      } catch (extraErr) {
        // Kolom belum ada di database, aman diabaikan karena data tersimpan di user_metadata
      }
    }

    // 3. Update metadata di Supabase Auth
    // PENTING: JANGAN PERNAH menyimpan base64 gambar ke user_metadata!
    // user_metadata dimasukkan ke dalam JWT token yang disimpan di cookie.
    // Menyimpan base64 (20KB+) di cookie akan melampaui batas header Vercel (16KB)
    // dan menyebabkan error fatal "494 REQUEST_HEADER_TOO_LARGE".
    const metadataUpdate: Record<string, any> = {
      avatar_url: null, // Selalu bersihkan avatar_url dari user_metadata agar JWT & cookie tetap ringkas
    };
    if (nama !== undefined) metadataUpdate.full_name = nama.trim();
    if (mapel !== undefined) {
      metadataUpdate.subject = mapel.trim() || null;
      metadataUpdate.mapel = mapel.trim() || null;
    }
    if (noHp !== undefined) {
      const cleanPhone = noHp.trim() || null;
      metadataUpdate.phone = cleanPhone;
      metadataUpdate.no_hp = cleanPhone;
      metadataUpdate.whatsapp = cleanPhone;
    }
    if (role !== undefined) metadataUpdate.role = role;

    if (serviceRoleKey) {
      try {
        await (supabase as any).auth.admin.updateUserById(userId, {
          user_metadata: metadataUpdate,
        });
      } catch (authErr) {
        console.warn('Admin updateUserById warning:', authErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Profil berhasil diperbarui!',
      profile: {
        nama: updatePayload.full_name || nama,
        mapel: updatePayload.subject || mapel,
        noHp: updatePayload.phone || noHp,
        avatarUrl: avatarUrl !== undefined ? avatarUrl : existingProfile?.avatar_url,
      },
    });
  } catch (error: any) {
    console.error('Error updating profile route:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal memperbarui profil pengguna.' },
      { status: 500 }
    );
  }
}

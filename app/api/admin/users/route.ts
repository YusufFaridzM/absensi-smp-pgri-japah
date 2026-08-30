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
    const { username, email, nama, role, mapel, noHp, kelasWali, password } = body;

    if (!username || !nama || !password) {
      return NextResponse.json(
        { error: 'Username/NIP, Nama Lengkap, dan Kata Sandi wajib diisi.' },
        { status: 400 }
      );
    }

    if (role === 'admin') {
      return NextResponse.json(
        { error: 'Pembuatan akun admin tambahan tidak diizinkan melalui form ini.' },
        { status: 403 }
      );
    }

    let cleanEmail = email?.trim() || `${username.trim()}@gmail.com`;
    if (!cleanEmail.includes('@')) {
      cleanEmail = `${cleanEmail}@gmail.com`;
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // 1. Buat User di Supabase Auth
    const authClient = serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey, {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        })
      : createClient(supabaseUrl, supabaseAnonKey);

    let createdUserId: string | null = null;

    if (serviceRoleKey) {
      try {
        const { data, error } = await (authClient as any).auth.admin.createUser({
          email: cleanEmail,
          password: password,
          email_confirm: true,
          user_metadata: {
            username: username.trim(),
            full_name: nama.trim(),
            role: role,
          },
        });

        if (error) throw error;
        createdUserId = data.user?.id || null;
      } catch (adminErr: any) {
        console.warn('Admin createUser error:', adminErr);
        if (adminErr?.message?.includes('Invalid API key') || adminErr?.message?.includes('JWT')) {
          throw new Error(
            'Kunci SUPABASE_SERVICE_ROLE_KEY tidak valid. Pastikan Anda menyalin kunci service_role (JWT yang berawalan eyJ...) dari Supabase Settings > JWT Keys / API Keys.'
          );
        }
        throw adminErr;
      }
    } else {
      const { data, error } = await authClient.auth.signUp({
        email: cleanEmail,
        password: password,
        options: {
          data: {
            username: username.trim(),
            full_name: nama.trim(),
            role: role,
          },
        },
      });

      if (error) throw error;
      createdUserId = data.user?.id || null;
    }

    // 2. Simpan / Update profil di tabel profiles
    if (createdUserId) {
      const { error: profileError } = await authClient
        .from('profiles')
        .upsert({
          id: createdUserId,
          username: username.trim(),
          full_name: nama.trim(),
          role: role,
          subject: mapel?.trim() || null,
          phone: noHp?.trim() || null,
          homeroom_class: role === 'wali_kelas' ? kelasWali : null,
          updated_at: new Date().toISOString(),
        });

      if (profileError) {
        console.warn('Profile upsert warning:', profileError);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Akun ${nama} (${role.toUpperCase()}) berhasil dibuat!`,
    });
  } catch (error: any) {
    console.error('Error creating user by admin:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal menambahkan akun pengguna.' },
      { status: 500 }
    );
  }
}

// Reset Password Pengguna oleh Admin
export async function PUT(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const { userId, newPassword } = body;

    if (!userId || !newPassword) {
      return NextResponse.json(
        { error: 'User ID dan Kata Sandi baru wajib diisi.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Kata sandi minimal 6 karakter.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (serviceRoleKey) {
      const adminClient = createClient(supabaseUrl, serviceRoleKey);
      const { error } = await adminClient.auth.admin.updateUserById(userId, {
        password: newPassword,
      });

      if (error) throw error;
    }

    return NextResponse.json({
      success: true,
      message: 'Kata sandi pengguna berhasil direset.',
    });
  } catch (error: any) {
    console.error('Error resetting password by admin:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal mereset kata sandi pengguna.' },
      { status: 500 }
    );
  }
}

// Hapus Pengguna oleh Admin (Dari Auth & Profiles)
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('id');

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID wajib diisi.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // 1. Hapus dari Supabase Auth jika Service Role Key tersedia
    if (serviceRoleKey) {
      try {
        const adminClient = createClient(supabaseUrl, serviceRoleKey);
        await (adminClient as any).auth.admin.deleteUser(userId);
      } catch (authErr) {
        console.warn('Auth admin delete user warning:', authErr);
      }
    }

    // 2. Hapus dari tabel profiles DB
    const authClient = serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey)
      : createClient(supabaseUrl, supabaseAnonKey);

    const { error: profileError } = await authClient
      .from('profiles')
      .delete()
      .eq('id', userId)
      .neq('role', 'admin');

    if (profileError) {
      throw profileError;
    }

    return NextResponse.json({
      success: true,
      message: 'Akun pengguna berhasil dihapus secara permanen.',
    });
  } catch (error: any) {
    console.error('Error deleting user by admin:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal menghapus akun pengguna.' },
      { status: 500 }
    );
  }
}

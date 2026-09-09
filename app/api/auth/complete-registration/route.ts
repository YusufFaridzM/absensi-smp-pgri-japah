import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyOtpCode } from '@/lib/auth/otp-store';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const {
      email,
      password,
      username,
      nama,
      role,
      mapel,
      noHp,
      kelasWali,
      otpToken,
      otpCode,
    } = body;

    if (!email || !password || !username || !nama) {
      return NextResponse.json(
        { error: 'Data pendaftaran tidak lengkap. Pastikan NIP, Email, Nama, dan Kata Sandi terisi.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim();

    // Verifikasi OTP jika disertakan (opsional)
    if (otpCode && otpToken) {
      const verification = verifyOtpCode(cleanEmail, otpCode, otpToken);
      if (!verification.valid) {
        return NextResponse.json(
          { error: verification.message || 'Kode verifikasi OTP tidak valid.' },
          { status: 400 }
        );
      }
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // 2. Periksa apakah akun aktif dengan NIP/Username ini sudah ada di tabel profiles
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, username, full_name')
      .or(`username.eq.${cleanUsername}`)
      .maybeSingle();

    if (existingProfile) {
      return NextResponse.json(
        {
          error: `NIP / Username '${cleanUsername}' sudah terdaftar dan aktif. Silakan langsung masuk di halaman Login.`,
        },
        { status: 400 }
      );
    }

    let userIdToProfile: string | null = null;

    // 3. Jika Service Role Key tersedia, periksa & bersihkan user yang dihapus Admin dari auth.users
    if (serviceRoleKey) {
      const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });
      try {
        const { data: userData } = await (adminClient as any).auth.admin.listUsers();
        if (userData?.users) {
          const orphanedUser = userData.users.find(
            (u: any) =>
              u.email?.toLowerCase() === cleanEmail ||
              u.user_metadata?.username === cleanUsername
          );
          if (orphanedUser) {
            console.log(`[RE-REGISTER] Deleting orphaned user: ${orphanedUser.id} (${cleanEmail})`);
            await (adminClient as any).auth.admin.deleteUser(orphanedUser.id);
          }
        }
      } catch (adminCheckErr) {
        console.warn('[RE-REGISTER ADMIN CHECK WARN]', adminCheckErr);
      }

      // Buat pengguna baru via Supabase Admin API
      const { data: newAuthUser, error: createAuthErr } = await (adminClient as any).auth.admin.createUser({
        email: cleanEmail,
        password: password,
        email_confirm: true,
        user_metadata: {
          username: cleanUsername,
          full_name: nama.trim(),
          role: role || 'guru',
          subject: mapel?.trim() || undefined,
          phone: noHp?.trim() || undefined,
        },
      });

      if (createAuthErr) throw createAuthErr;
      userIdToProfile = newAuthUser?.user?.id || null;
    } else {
      // Fallback tanpa Service Role Key: Coba signUp standar Supabase Auth
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            username: cleanUsername,
            full_name: nama.trim(),
            role: role || 'guru',
            subject: mapel?.trim() || undefined,
            phone: noHp?.trim() || undefined,
          },
        },
      });

      if (signUpError) {
        if (
          signUpError.message.includes('User already registered') ||
          signUpError.message.includes('already exists')
        ) {
          // Pengguna ada di auth.users tetapi profilnya di DB sudah dihapus oleh Admin
          // Coba login dengan kredensial untuk memulihkan ID & buat ulang profil
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });

          if (!signInError && signInData.user) {
            userIdToProfile = signInData.user.id;
          } else {
            throw new Error(
              'Email/NIP ini pernah terdaftar. Silakan gunakan kata sandi lama Anda atau gunakan fitur Lupa Kata Sandi di halaman Login.'
            );
          }
        } else {
          throw signUpError;
        }
      } else {
        userIdToProfile = signUpData.user?.id || null;
      }
    }

    // 4. Simpan / Buat Ulang Profil Pengguna di tabel profiles
    if (userIdToProfile) {
      const profileClient = serviceRoleKey
        ? createClient(supabaseUrl, serviceRoleKey)
        : supabase;

      const { error: profileErr } = await profileClient.from('profiles').upsert({
        id: userIdToProfile,
        username: cleanUsername,
        full_name: nama.trim(),
        role: role || 'guru',
        subject: mapel?.trim() || null,
        phone: noHp?.trim() || null,
        homeroom_class: role === 'wali_kelas' ? kelasWali : null,
        updated_at: new Date().toISOString(),
      });

      if (profileErr) {
        console.warn('Profile creation warning:', profileErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Pendaftaran dan verifikasi akun berhasil!',
    });
  } catch (error: any) {
    console.error('Error in complete-registration route:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal menyelesaikan pendaftaran akun.' },
      { status: 500 }
    );
  }
}

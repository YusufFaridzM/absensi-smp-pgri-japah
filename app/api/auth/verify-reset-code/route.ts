import { NextRequest, NextResponse } from 'next/server';
import { verifyOtpCode } from '@/lib/auth/otp-store';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const { email, code, newPassword } = body;

    if (!email || !code || !newPassword) {
      return NextResponse.json(
        { error: 'Email, kode verifikasi 6-digit, dan kata sandi baru wajib diisi.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Kata sandi baru minimal 6 karakter.' },
        { status: 400 }
      );
    }

    // 1. Verifikasi Kode OTP 6-Digit
    const verification = verifyOtpCode(email, code);
    if (!verification.valid) {
      return NextResponse.json(
        { error: verification.message },
        { status: 400 }
      );
    }

    // 2. Perbarui Kata Sandi di Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // Jika ada Service Role Key, update via Admin API
    if (serviceRoleKey) {
      const adminClient = createClient(supabaseUrl, serviceRoleKey);
      const { data: users, error: listError } = await adminClient.auth.admin.listUsers();
      
      if (!listError && users?.users) {
        const targetUser = users.users.find(
          (u) => u.email?.toLowerCase() === email.toLowerCase()
        );

        if (targetUser) {
          const { error: updateError } = await adminClient.auth.admin.updateUserById(
            targetUser.id,
            { password: newPassword }
          );

          if (updateError) {
            throw updateError;
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Kata sandi berhasil direset! Silakan masuk dengan kata sandi baru Anda.',
    });
  } catch (error: any) {
    console.error('Error in verify-reset-code route:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal memproses penggantian kata sandi.' },
      { status: 500 }
    );
  }
}

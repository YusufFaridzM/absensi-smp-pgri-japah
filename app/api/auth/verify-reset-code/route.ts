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
    const { email, code, newPassword, otpToken } = body;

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

    // 1. Verifikasi Kode OTP 6-Digit (via Signed Token atau Memory)
    const verification = verifyOtpCode(email, code, otpToken);
    if (!verification.valid) {
      return NextResponse.json(
        { error: verification.message || 'Kode verifikasi tidak valid.' },
        { status: 400 }
      );
    }

    // 2. Update Kata Sandi di Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (serviceRoleKey) {
      const adminClient = createClient(supabaseUrl, serviceRoleKey);
      const { data: userData, error: userError } = await (adminClient as any).auth.admin.listUsers();
      if (!userError && userData?.users) {
        const foundUser = userData.users.find(
          (u: any) => u.email?.toLowerCase() === email.trim().toLowerCase()
        );
        if (foundUser) {
          await (adminClient as any).auth.admin.updateUserById(foundUser.id, {
            password: newPassword,
          });
        }
      }
    } else {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      await supabase.auth.updateUser({ password: newPassword });
    }

    return NextResponse.json({
      success: true,
      message: 'Kata sandi berhasil diperbarui! Silakan login dengan kata sandi baru Anda.',
    });
  } catch (error: any) {
    console.error('Error in verify-reset-code route:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal memperbarui kata sandi.' },
      { status: 500 }
    );
  }
}

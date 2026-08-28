import { NextRequest, NextResponse } from 'next/server';
import { verifyOtpCode } from '@/lib/auth/otp-store';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const { email, code, otpToken } = body;

    if (!email || !code) {
      return NextResponse.json(
        { error: 'Email dan kode verifikasi 6-digit wajib diisi.' },
        { status: 400 }
      );
    }

    const verification = verifyOtpCode(email, code, otpToken);
    if (!verification.valid) {
      return NextResponse.json(
        { error: verification.message || 'Kode verifikasi tidak valid atau sudah kedaluwarsa.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Kode verifikasi OTP valid.',
    });
  } catch (error: any) {
    console.error('Error verifying registration OTP:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal memverifikasi kode OTP.' },
      { status: 500 }
    );
  }
}

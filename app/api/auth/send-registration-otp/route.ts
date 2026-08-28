import { NextRequest, NextResponse } from 'next/server';
import { sendMailtrapEmail, generateRegistrationOtpEmailHtml } from '@/lib/mailtrap/client';
import { generateSignedOtp } from '@/lib/auth/otp-store';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const { email, nama } = body;

    if (!email || !email.trim()) {
      return NextResponse.json({ error: 'Email wajib diisi.' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const recipientName = nama?.trim() || cleanEmail.split('@')[0];

    // 1. Generate 6-digit OTP code & Stateless Token
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpToken = generateSignedOtp(cleanEmail, otpCode);

    // 2. Kirim Email via Mailtrap API (Dual-Engine Live + Sandbox)
    let emailSent = false;
    let isSandbox = false;
    let isLive = false;
    let emailErrorMsg: string | null = null;
    const html = generateRegistrationOtpEmailHtml(otpCode, recipientName);

    try {
      const mailResult = await sendMailtrapEmail({
        to: cleanEmail,
        toName: recipientName,
        subject: `[SMP PGRI JAPAH] ${otpCode} adalah Kode Verifikasi Pendaftaran Anda`,
        text: `Kode verifikasi pendaftaran akun Anda adalah ${otpCode}. Berlaku selama 15 menit.`,
        html,
      });
      emailSent = mailResult?.success || false;
      isSandbox = mailResult?.isSandbox || false;
      isLive = mailResult?.isLive || false;
    } catch (mailErr: any) {
      console.warn('[MAILTRAP OTP SEND WARN]', mailErr);
      emailErrorMsg = mailErr?.message || null;
    }

    return NextResponse.json({
      success: true,
      email: cleanEmail,
      otpToken,
      otpCode,
      emailSent,
      isSandbox,
      isLive,
      message: isLive
        ? `Kode verifikasi 6-digit telah dikirim ke ${cleanEmail}. Silakan periksa kotak masuk atau spam email Anda.`
        : `Kode verifikasi 6-digit: ${otpCode} (Mailtrap Sandbox mode).`,
    });
  } catch (error: any) {
    console.error('Error in send-registration-otp route:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal memproses pendaftaran akun.' },
      { status: 500 }
    );
  }
}

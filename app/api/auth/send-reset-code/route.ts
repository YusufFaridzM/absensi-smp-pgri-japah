import { NextRequest, NextResponse } from 'next/server';
import { sendMailtrapEmail, generateResetCodeEmailHtml } from '@/lib/mailtrap/client';
import { storeOtpCode } from '@/lib/auth/otp-store';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const { emailOrNip } = body;

    if (!emailOrNip || !emailOrNip.trim()) {
      return NextResponse.json(
        { error: 'Email atau NIP harus diisi.' },
        { status: 400 }
      );
    }

    const input = emailOrNip.trim();
    let targetEmail = input;

    // Jika input adalah NIP tanpa @, tambahkan domain default
    if (!targetEmail.includes('@')) {
      targetEmail = `${targetEmail}@gmail.com`;
    }

    // 1. Generate 6-Digit Random OTP Code
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

    // 2. Simpan OTP ke memory store
    storeOtpCode(targetEmail, resetCode, input);

    // 3. Kirim Email via Mailtrap
    const emailHtml = generateResetCodeEmailHtml(resetCode, input);
    
    await sendMailtrapEmail({
      to: targetEmail,
      subject: `[SMP PGRI JAPAH] ${resetCode} adalah Kode Reset Kata Sandi Anda`,
      text: `Kode reset kata sandi Anda adalah ${resetCode}. Berlaku selama 15 menit.`,
      html: emailHtml,
    });

    return NextResponse.json({
      success: true,
      email: targetEmail,
      message: `Kode reset 6-digit telah dikirim ke ${targetEmail}. Silakan periksa kotak masuk atau spam email Anda.`,
    });
  } catch (error: any) {
    console.error('Error in send-reset-code route:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal mengirim kode reset kata sandi.' },
      { status: 500 }
    );
  }
}

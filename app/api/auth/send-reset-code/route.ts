import { NextRequest, NextResponse } from 'next/server';
import { sendMailtrapEmail, generateResetCodeEmailHtml } from '@/lib/mailtrap/client';
import { generateSignedOtp } from '@/lib/auth/otp-store';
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

    // 1. Generate 6-digit random code & stateless token
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const otpToken = generateSignedOtp(targetEmail, resetCode);

    // 2. Kirim Email via Mailtrap API (Dual-Engine Live + Sandbox)
    const recipientName = input.split('@')[0];
    const html = generateResetCodeEmailHtml(resetCode, recipientName);

    await sendMailtrapEmail({
      to: targetEmail,
      toName: recipientName,
      subject: `[SMP PGRI JAPAH] ${resetCode} adalah Kode Reset Kata Sandi Anda`,
      text: `Kode verifikasi reset kata sandi Anda adalah: ${resetCode}. Berlaku selama 15 menit.`,
      html,
    });

    return NextResponse.json({
      success: true,
      email: targetEmail,
      otpToken,
      message: `Kode reset 6-digit telah dikirim ke ${targetEmail}. Silakan periksa email Anda.`,
    });
  } catch (error: any) {
    console.error('Error in send-reset-code route:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal mengirim email reset kata sandi.' },
      { status: 500 }
    );
  }
}

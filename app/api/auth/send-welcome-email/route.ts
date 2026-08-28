import { NextRequest, NextResponse } from 'next/server';
import { sendMailtrapEmail, generateWelcomeEmailHtml } from '@/lib/mailtrap/client';

export async function POST(req: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    const { email, nama, role, username } = body;

    if (!email) {
      return NextResponse.json({ error: 'Email wajib diisi.' }, { status: 400 });
    }

    const html = generateWelcomeEmailHtml(
      nama || 'Bapak/Ibu Guru',
      role || 'guru',
      username || email.split('@')[0]
    );

    await sendMailtrapEmail({
      to: email,
      toName: nama,
      subject: `[SMP PGRI JAPAH] Selamat Datang di Sistem Presensi Digital`,
      text: `Selamat datang di Presensi SMP PGRI Japah, ${nama}! Akun Anda (${username}) telah aktif.`,
      html,
    });

    return NextResponse.json({
      success: true,
      message: 'Email konfirmasi pendaftaran berhasil dikirim.',
    });
  } catch (error: any) {
    console.error('Error in send-welcome-email route:', error);
    return NextResponse.json(
      { error: error?.message || 'Gagal mengirim email sambutan.' },
      { status: 500 }
    );
  }
}

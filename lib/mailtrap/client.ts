/**
 * Mailtrap API Helper
 * Mengirim email konfirmasi dan kode reset kata sandi menggunakan Mailtrap Sending / Sandbox API.
 */

interface SendEmailParams {
  to: string;
  toName?: string;
  subject: string;
  text?: string;
  html: string;
}

export async function sendMailtrapEmail({
  to,
  toName,
  subject,
  text,
  html,
}: SendEmailParams) {
  const token = process.env.MAILTRAP_TOKEN || process.env.MAILTRAP_API_KEY || '54126e539aedbce76d04326b70519a51';
  const senderEmail = process.env.MAILTRAP_SENDER_EMAIL || 'hello@demomailtrap.co';
  const senderName = process.env.MAILTRAP_SENDER_NAME || 'SMP PGRI JAPAH';
  const inboxId = process.env.MAILTRAP_INBOX_ID || '4882213';

  let validSenderEmail = senderEmail;
  if (
    !validSenderEmail ||
    validSenderEmail.includes('@gmail.com') ||
    validSenderEmail.includes('@yahoo.com') ||
    validSenderEmail.includes('@outlook.com') ||
    validSenderEmail.includes('@hotmail.com')
  ) {
    validSenderEmail = 'hello@demomailtrap.co';
  }

  const primaryEndpoint = 'https://send.api.mailtrap.io/api/send';
  const effectiveInboxId = inboxId || '4882213';
  const sandboxEndpoint = `https://sandbox.api.mailtrap.io/api/send/${effectiveInboxId}`;

  const payload = {
    from: {
      email: validSenderEmail,
      name: senderName,
    },
    to: [
      {
        email: to,
        name: toName || to.split('@')[0],
      },
    ],
    subject: subject,
    text: text || '',
    html: html,
    category: 'Authentication',
  };

  // 0. Coba Pengiriman Live via Resend API (jika RESEND_API_KEY tersedia)
  const resendApiKey = process.env.RESEND_API_KEY;
  if (resendApiKey) {
    try {
      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.RESEND_SENDER || 'SMP PGRI JAPAH <onboarding@resend.dev>',
          to: [to],
          subject: subject,
          html: html,
          text: text || '',
        }),
      });

      const resendData = await resendResponse.json();
      if (resendResponse.ok && resendData.id) {
        return {
          success: true,
          data: resendData,
          isLive: true,
          provider: 'Resend',
        };
      }
      console.warn('[RESEND LIVE SEND WARN]', resendData);
    } catch (resendErr) {
      console.warn('[RESEND LIVE SEND ERROR]', resendErr);
    }
  }

  try {
    // 1. Coba Pengiriman Utama (Live Sending Mailtrap)
    const response = await fetch(primaryEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const rawText = await response.text();
    let data: any = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch {
      data = {};
    }

    if (response.ok && data.success !== false) {
      return {
        success: true,
        data,
        isLive: true,
        provider: 'Mailtrap Live',
      };
    }

    // 2. Jika pengiriman Live dibatasi oleh Mailtrap (misal demo domain hanya untuk owner),
    // Alihkan otomatis ke Mailtrap Sandbox agar email tetap terkirim & tercatat!
    console.warn('[MAILTRAP LIVE NOT OK, FALLBACK TO SANDBOX]', data);

    const sandboxResponse = await fetch(sandboxEndpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const sandboxText = await sandboxResponse.text();
    let sandboxData: any = {};
    try {
      sandboxData = sandboxText ? JSON.parse(sandboxText) : {};
    } catch {
      sandboxData = {};
    }

    if (!sandboxResponse.ok || sandboxData.success === false) {
      throw new Error(
        sandboxData.errors?.[0] ||
          data.errors?.[0] ||
          'Gagal mengirim email verifikasi melalui Mailtrap.'
      );
    }

    return {
      success: true,
      data: sandboxData,
      isSandbox: true,
    };
  } catch (error: any) {
    console.error('[MAILTRAP SEND ERROR]', error);
    throw error;
  }
}

/**
 * Template Email Kode Reset Kata Sandi 6-Digit
 */
export function generateResetCodeEmailHtml(code: string, recipientName: string) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kode Reset Kata Sandi SMP PGRI Japah</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;" cellspacing="0" cellpadding="0">
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%); padding: 35px 30px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 900; letter-spacing: 0.5px;">SMP PGRI JAPAH</h1>
              <p style="margin: 6px 0 0 0; font-size: 13px; color: #e0e7ff; font-weight: 500;">Sistem Presensi Siswa & Guru Digital</p>
            </td>
          </tr>
          
          <!-- Content Body -->
          <tr>
            <td style="padding: 35px 30px;">
              <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 800; color: #0f172a;">Permintaan Reset Kata Sandi</h2>
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                Halo <b>${recipientName}</b>,<br>
                Kami menerima permintaan untuk mengatur ulang kata sandi akun presensi Anda. Gunakan kode verifikasi 6-digit di bawah ini:
              </p>
              
              <!-- OTP Box -->
              <div style="background-color: #f1f5f9; border: 2px dashed #cbd5e1; border-radius: 16px; padding: 20px; text-align: center; margin: 25px 0;">
                <span style="display: block; font-size: 11px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">KODE VERIFIKASI RESMI</span>
                <span style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #2563eb; font-family: monospace;">${code}</span>
              </div>
              
              <p style="margin: 0 0 15px 0; font-size: 12px; color: #64748b; line-height: 1.5;">
                ⏰ Kode ini hanya berlaku selama <b>15 menit</b>. Jangan berikan kode ini kepada siapapun demi keamanan akun Anda.
              </p>
              <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.5;">
                Jika Anda tidak merasa melakukan permintaan ini, abaikan email ini atau segera hubungi Administrator Sekolah.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 30px; text-align: center; border-top: 1px solid #f1f5f9; font-size: 11px; color: #94a3b8;">
              © ${new Date().getFullYear()} SMP PGRI Japah, Blora. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Template Email Konfirmasi Registrasi Akun
 */
export function generateWelcomeEmailHtml(recipientName: string, role: string, username: string) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Selamat Datang di Presensi SMP PGRI Japah</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;" cellspacing="0" cellpadding="0">
          <tr>
            <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 35px 30px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 900;">SMP PGRI JAPAH</h1>
              <p style="margin: 6px 0 0 0; font-size: 13px; color: #d1fae5; font-weight: 500;">Pendaftaran Akun Berhasil</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 35px 30px;">
              <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 800; color: #0f172a;">Selamat Datang, ${recipientName}!</h2>
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                Akun presensi digital Anda untuk <b>SMP PGRI Japah</b> telah berhasil didaftarkan. Berikut rincian akun Anda:
              </p>
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 18px; margin: 20px 0;">
                <p style="margin: 0 0 8px 0; font-size: 13px;"><b>NIP / Username:</b> ${username}</p>
                <p style="margin: 0; font-size: 13px;"><b>Peran / Jabatan:</b> ${role.toUpperCase()}</p>
              </div>
              <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.6;">
                Anda sekarang dapat masuk ke aplikasi presensi untuk melakukan pencatatan kehadiran murid dan presensi mandiri guru.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 30px; text-align: center; border-top: 1px solid #f1f5f9; font-size: 11px; color: #94a3b8;">
              © ${new Date().getFullYear()} SMP PGRI Japah, Blora. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Template Email Kode Verifikasi Pendaftaran 6-Digit (OTP)
 */
export function generateRegistrationOtpEmailHtml(code: string, recipientName: string) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Kode Verifikasi Pendaftaran SMP PGRI Japah</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 520px; background-color: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;" cellspacing="0" cellpadding="0">
          <tr>
            <td style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); padding: 35px 30px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0; font-size: 22px; font-weight: 900;">SMP PGRI JAPAH</h1>
              <p style="margin: 6px 0 0 0; font-size: 13px; color: #dbeafe; font-weight: 500;">Verifikasi Pendaftaran Akun Guru</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 35px 30px;">
              <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 800; color: #0f172a;">Kode Verifikasi Email</h2>
              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                Halo <b>${recipientName}</b>,<br>
                Terima kasih telah mendaftar di Sistem Presensi Digital SMP PGRI Japah. Gunakan kode 6-digit berikut untuk menyelesaikan pendaftaran akun Anda:
              </p>
              <div style="background-color: #f0fdf4; border: 2px dashed #86efac; border-radius: 16px; padding: 20px; text-align: center; margin: 25px 0;">
                <span style="display: block; font-size: 11px; font-weight: 800; color: #166534; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px;">KODE VERIFIKASI RESMI</span>
                <span style="font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #15803d; font-family: monospace;">${code}</span>
              </div>
              <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">
                ⏰ Kode ini hanya berlaku selama <b>15 menit</b>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 30px; text-align: center; border-top: 1px solid #f1f5f9; font-size: 11px; color: #94a3b8;">
              © ${new Date().getFullYear()} SMP PGRI Japah, Blora. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

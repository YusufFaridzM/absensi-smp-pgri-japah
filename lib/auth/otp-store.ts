import crypto from 'crypto';

const OTP_SECRET = process.env.OTP_SECRET || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'smp-pgri-japah-secret-key-2026';

interface OtpEntry {
  code: string;
  expiresAt: number;
  fullName?: string;
}

// In-memory fallback
const inMemoryStore = new Map<string, OtpEntry>();

/**
 * Buat Stateless Signed Token untuk OTP 6-Digit (bekerja 100% di Serverless Vercel)
 */
export function generateSignedOtp(email: string, code: string): string {
  const normalizedEmail = email.trim().toLowerCase();
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 menit
  const data = `${normalizedEmail}:${code}:${expiresAt}`;
  const hash = crypto.createHmac('sha256', OTP_SECRET).update(data).digest('hex');
  
  // Simpan juga di memory untuk request cepat
  inMemoryStore.set(normalizedEmail, { code, expiresAt });
  
  return `${expiresAt}.${hash}`;
}

/**
 * Simpan OTP (kompatibilitas lama)
 */
export function storeOtpCode(email: string, code: string, fullName?: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const expiresAt = Date.now() + 15 * 60 * 1000;
  inMemoryStore.set(normalizedEmail, { code, expiresAt, fullName });
}

/**
 * Verifikasi Kode OTP (Mendukung in-memory & Stateless Signed Token)
 */
export function verifyOtpCode(
  email: string,
  inputCode: string,
  signedToken?: string
): { valid: boolean; message?: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanCode = inputCode.trim();

  // 1. Cek via Signed Token (Serverless Safe)
  if (signedToken && signedToken.includes('.')) {
    const [expiresAtStr, hash] = signedToken.split('.');
    const expiresAt = parseInt(expiresAtStr, 10);

    if (isNaN(expiresAt) || Date.now() > expiresAt) {
      return {
        valid: false,
        message: 'Kode verifikasi telah kedaluwarsa (lebih dari 15 menit). Silakan minta kode baru.',
      };
    }

    const expectedData = `${normalizedEmail}:${cleanCode}:${expiresAt}`;
    const expectedHash = crypto.createHmac('sha256', OTP_SECRET).update(expectedData).digest('hex');

    if (crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(expectedHash))) {
      inMemoryStore.delete(normalizedEmail);
      return { valid: true };
    }
  }

  // 2. Cek via In-Memory Store
  const entry = inMemoryStore.get(normalizedEmail);
  if (entry) {
    if (Date.now() > entry.expiresAt) {
      inMemoryStore.delete(normalizedEmail);
      return {
        valid: false,
        message: 'Kode verifikasi telah kedaluwarsa (lebih dari 15 menit). Silakan minta kode baru.',
      };
    }

    if (entry.code.trim() === cleanCode) {
      inMemoryStore.delete(normalizedEmail);
      return { valid: true };
    }
  }

  return {
    valid: false,
    message: 'Kode verifikasi 6-digit yang Anda masukkan salah atau sudah kedaluwarsa. Periksa kembali email Anda.',
  };
}

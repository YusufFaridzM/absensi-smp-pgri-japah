/**
 * In-memory OTP Store dengan batas waktu kedaluwarsa 15 menit
 */

interface OtpEntry {
  code: string;
  expiresAt: number;
  fullName?: string;
}

// Global OTP store (persists across requests during server runtime)
const otpStore = new Map<string, OtpEntry>();

export function storeOtpCode(email: string, code: string, fullName?: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 menit
  otpStore.set(normalizedEmail, { code, expiresAt, fullName });
}

export function verifyOtpCode(email: string, inputCode: string): { valid: boolean; message?: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const entry = otpStore.get(normalizedEmail);

  if (!entry) {
    return {
      valid: false,
      message: 'Kode reset tidak ditemukan atau belum diminta. Silakan minta kode baru.',
    };
  }

  if (Date.now() > entry.expiresAt) {
    otpStore.delete(normalizedEmail);
    return {
      valid: false,
      message: 'Kode reset telah kedaluwarsa (lebih dari 15 menit). Silakan minta kode baru.',
    };
  }

  if (entry.code.trim() !== inputCode.trim()) {
    return {
      valid: false,
      message: 'Kode verifikasi 6-digit yang Anda masukkan salah. Periksa kembali email Anda.',
    };
  }

  // Hapus setelah sukses verifikasi untuk keamanan
  otpStore.delete(normalizedEmail);
  return { valid: true };
}

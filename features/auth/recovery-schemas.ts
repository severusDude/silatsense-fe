import { z } from "zod";
import { identifierSchema } from "@/features/auth/schemas/sign-in";

const password = z.string().min(8, "Kata sandi minimal 8 karakter.").max(128, "Kata sandi maksimal 128 karakter.");
export const recoveryTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{32,128}$/, "Tautan tidak valid atau sudah kedaluwarsa.");
export const recoveryRequestSchema = z.object({ identifier: identifierSchema });
export const resetPasswordSchema = z.object({ token: recoveryTokenSchema, newPassword: password, confirmPassword: password })
  .refine(data => data.newPassword === data.confirmPassword, { path: ["confirmPassword"], message: "Konfirmasi kata sandi tidak cocok." });
export const emailLinkSchema = z.object({ email: z.email("Masukkan email yang valid.").max(254).transform(value => value.toLowerCase()), currentPassword: password });
export const emailVerificationSchema = z.object({ currentPassword: password });
export const emailConfirmSchema = z.object({ purpose: z.enum(["link", "verify"]), token: recoveryTokenSchema });

export function recoveryFragment(hash: string) {
  const match = /^#(reset|link|verify):([A-Za-z0-9_-]{32,128})$/.exec(hash);
  return match ? { purpose: match[1] as "reset" | "link" | "verify", token: match[2] } : null;
}

export function recoveryError(code?: string) {
  const messages: Record<string, string> = {
    rate_limited: "Terlalu banyak percobaan. Tunggu sebelum mencoba lagi.",
    mail_unavailable: "Layanan email belum tersedia. Coba lagi nanti atau hubungi pengelola.",
    invalid_current_password: "Kata sandi saat ini tidak sesuai.",
    email_not_linked: "Tautkan email pemulihan terlebih dahulu.",
    invalid_or_expired_token: "Tautan tidak valid, kedaluwarsa, atau sudah digunakan. Minta tautan baru. Jika sebelumnya sudah berhasil, coba masuk kembali.",
    password_unchanged: "Gunakan kata sandi baru yang berbeda.",
    unauthenticated: "Masuk ke akun pemilik tautan terlebih dahulu.",
  };
  return code && Object.hasOwn(messages, code) ? messages[code] : "Permintaan belum berhasil. Periksa koneksi lalu coba lagi.";
}

import { z } from "zod";

export const invitationCodeSchema = z.string()
  .transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
  .pipe(z.string().regex(/^[A-Z2-7]{16}$/, "Masukkan kode undangan 16 karakter dari Coach."));
export const invitationCreateSchema = z.object({
  expiresInDays: z.number().int().min(1).max(30),
});
export const invitationKeySchema = z.string().uuid();
export const invitationIdSchema = z.string().regex(/^[1-9]\d*$/);

export function invitationError(code?: string) {
  const messages: Record<string, string> = {
    invalid_invitation: "Kode tidak valid, sudah kedaluwarsa, atau telah dicabut. Minta kode baru kepada Coach.",
    coach_already_assigned: "Kamu sudah memiliki Coach. Hubungi pengelola untuk proses pindah Coach.",
    assignment_changed: "Hubungan Coach telah berubah. Muat ulang profil sebelum melanjutkan.",
    idempotency_conflict: "Permintaan ini berbeda dari percobaan sebelumnya. Muat ulang halaman untuk memulai lagi.",
    rate_limited: "Terlalu banyak percobaan. Tunggu sebelum mencoba lagi.",
    invitation_quota_exceeded: "Maksimal 5 kode aktif. Cabut kode yang tidak dipakai sebelum membuat kode baru.",
    invalid_cursor: "Daftar kode sudah berubah. Kembali ke halaman pertama.",
    unauthenticated: "Sesi berakhir. Silakan masuk kembali.",
    forbidden_role: "Akun ini tidak memiliki akses ke tindakan tersebut.",
    not_found: "Kode tidak ditemukan atau bukan milik Coach ini.",
  };
  return code && Object.hasOwn(messages, code)
    ? messages[code]
    : "Permintaan belum berhasil. Coba lagi dengan tombol yang sama.";
}

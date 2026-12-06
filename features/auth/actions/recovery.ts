"use server";
import "server-only";

import { revalidatePath } from "next/cache";
import { client } from "@/lib/api-client";
import { getAccessToken } from "@/features/auth/data/session";
import { clearSessionCookies } from "@/features/auth/data/session-cookies";
import { emailConfirmSchema, emailLinkSchema, emailVerificationSchema, recoveryError, recoveryRequestSchema, resetPasswordSchema } from "@/features/auth/recovery-schemas";
import type { ActionResult } from "@/features/profile/types";

async function recoveryPost(path: string, body: unknown, authenticated = false): Promise<ActionResult<{ success: true }>> {
  try {
    const token = authenticated ? await getAccessToken() : undefined;
    if (authenticated && !token) return { ok: false, error: { code: "unauthenticated", message: recoveryError("unauthenticated") } };
    const result = await client.post({ url: `/api/v1/auth/${path}`, body,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: "no-store", signal: AbortSignal.timeout(20_000), throwOnError: false });
    if (!result.response?.ok) {
      const code = (result.error as { code?: string } | undefined)?.code ?? (result.response?.status === 429 ? "rate_limited" : result.response?.status === 401 ? "unauthenticated" : undefined);
      return { ok: false, error: { code, message: recoveryError(code) } };
    }
    return { ok: true, data: { success: true } };
  } catch { return { ok: false, error: { message: recoveryError() } }; }
}

export async function requestPasswordReset(input: unknown) {
  const parsed = recoveryRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: { message: "Masukkan NPM atau email yang valid." } };
  return recoveryPost("password-reset/request", parsed.data);
}

export async function confirmPasswordReset(input: unknown) {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: { message: parsed.error.issues[0].message } };
  const result = await recoveryPost("password-reset/confirm", { token: parsed.data.token, newPassword: parsed.data.newPassword });
  if (result.ok) await clearSessionCookies();
  return result;
}

export async function requestEmailLink(input: unknown) {
  const parsed = emailLinkSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: { message: parsed.error.issues[0].message } };
  return recoveryPost("email-link/request", parsed.data, true);
}

export async function requestEmailVerification(input: unknown) {
  const parsed = emailVerificationSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: { message: parsed.error.issues[0].message } };
  return recoveryPost("email-verification/request", parsed.data, true);
}

export async function confirmEmail(input: unknown) {
  const parsed = emailConfirmSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: { message: "Tautan tidak valid. Buka tautan lengkap dari email." } };
  const result = await recoveryPost(parsed.data.purpose === "link" ? "email-link/confirm" : "email-verification/confirm", { token: parsed.data.token }, true);
  if (result.ok) {
    if (parsed.data.purpose === "link") await clearSessionCookies();
    for (const path of ["/profil", "/dashboard", "/coach"]) revalidatePath(path);
  }
  return result;
}

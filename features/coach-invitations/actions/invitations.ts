"use server";
import "server-only";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { client } from "@/lib/api-client";
import { authenticatedRequest } from "@/features/auth/data/authenticated-request";
import { zInvitationJoined, zInvitationOut, zInvitationPreview } from "@/api/zod.gen";
import { invitationCodeSchema, invitationCreateSchema, invitationError, invitationIdSchema, invitationKeySchema } from "@/features/coach-invitations/schemas";
import type { InvitationJoined, InvitationOut, InvitationPreview } from "@/api";
import type { ActionResult } from "@/features/profile/types";

async function post<T>(url: string, body: unknown, schema: z.ZodType<T>, key?: string): Promise<ActionResult<T>> {
  try {
    const result = await authenticatedRequest((token) => client.post({
      url, body,
      headers: { Authorization: `Bearer ${token}`, ...(key ? { "Idempotency-Key": key } : {}) },
      signal: AbortSignal.timeout(20_000), cache: "no-store",
    }));
    if (!result.response?.ok) {
      const code = (result.error as { code?: string } | undefined)?.code
        ?? (result.response?.status === 401 ? "unauthenticated" : result.response?.status === 429 ? "rate_limited" : undefined);
      return { ok: false, error: { code, message: invitationError(code) } };
    }
    return { ok: true, data: schema.parse(result.data) };
  } catch { return { ok: false, error: { message: invitationError() } }; }
}

export async function createInvitation(input: unknown, key: string): Promise<ActionResult<InvitationOut>> {
  const parsed = invitationCreateSchema.safeParse(input);
  if (!parsed.success || !invitationKeySchema.safeParse(key).success) {
    return { ok: false, error: { message: "Pilih masa berlaku 1–30 hari." } };
  }
  const result = await post("/api/v1/coach/invitations", parsed.data, zInvitationOut, key);
  if (result.ok) revalidatePath("/coach/members");
  return result;
}

export async function revokeInvitation(id: string): Promise<ActionResult<InvitationOut>> {
  if (!invitationIdSchema.safeParse(id).success) return { ok: false, error: { message: "Identitas undangan tidak valid." } };
  const result = await post(`/api/v1/coach/invitations/${id}/revoke`, undefined, zInvitationOut);
  if (result.ok) revalidatePath("/coach/members");
  return result;
}

export async function previewInvitation(input: unknown): Promise<ActionResult<InvitationPreview>> {
  const parsed = invitationCodeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: { message: "Masukkan kode undangan 16 karakter dari Coach." } };
  return post("/api/v1/member/coach-invitations/preview", { code: parsed.data }, zInvitationPreview);
}

export async function acceptInvitation(input: unknown, key: string): Promise<ActionResult<InvitationJoined>> {
  const parsed = invitationCodeSchema.safeParse(input);
  if (!parsed.success || !invitationKeySchema.safeParse(key).success) {
    return { ok: false, error: { message: "Kode atau identitas permintaan tidak valid." } };
  }
  const result = await post("/api/v1/member/coach-invitations/accept", { code: parsed.data }, zInvitationJoined, key);
  if (result.ok) {
    for (const path of ["/profil", "/dashboard", "/coach", "/coach/members"]) revalidatePath(path);
  }
  return result;
}


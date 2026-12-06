import "server-only";
import { client } from "@/lib/api-client";
import { getAccessToken } from "@/features/auth/data/session";
import { zInvitationPage } from "@/api/zod.gen";
import { invitationError } from "@/features/coach-invitations/schemas";
import type { InvitationPage } from "@/api";
import type { ActionResult } from "@/features/profile/types";

export async function getInvitations(cursor?: string): Promise<ActionResult<InvitationPage>> {
  const token = await getAccessToken();
  if (!token) return { ok: false, error: { message: invitationError("unauthenticated") } };
  try {
    const result = await client.get({
      url: "/api/v1/coach/invitations", query: { limit: 20, ...(cursor ? { cursor } : {}) },
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20_000), cache: "no-store",
    });
    if (!result.response?.ok) {
      const code = (result.error as { code?: string } | undefined)?.code;
      return { ok: false, error: { code, message: code === "invalid_cursor"
        ? invitationError(code) : "Daftar undangan belum tersedia. Coba muat ulang nanti." } };
    }
    return { ok: true, data: zInvitationPage.parse(result.data) };
  } catch {
    return { ok: false, error: { message: "Daftar undangan belum dapat dimuat. Coba muat ulang nanti." } };
  }
}


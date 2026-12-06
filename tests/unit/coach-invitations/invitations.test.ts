import { beforeEach, describe, expect, it, vi } from "vitest";
import { client } from "@/lib/api-client";
import { revalidatePath } from "next/cache";
import { getAccessToken } from "@/features/auth/data/session";
import { acceptInvitation, createInvitation, previewInvitation, revokeInvitation } from "@/features/coach-invitations/actions/invitations";
import { getInvitations } from "@/features/coach-invitations/data/get-invitations";
import { invitationCodeSchema, invitationCreateSchema } from "@/features/coach-invitations/schemas";

vi.mock("@/lib/api-client", () => ({ client: { post: vi.fn(), get: vi.fn() } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/auth/data/session", () => ({ getAccessToken: vi.fn() }));
vi.mock("@/features/auth/data/authenticated-request", () => ({ authenticatedRequest: (request: (token: string) => unknown) => request("test-token") }));

const key = "f625eb20-0515-443c-978b-b1bb212f14e0";
const invite = { id: "12", code: "ABCDEFGHIJKLMNOP", status: "active" as const, createdAt: "2026-11-29T10:00:00Z", expiresAt: "2026-12-06T10:00:00Z", revokedAt: null };
const coach = { id: "16", fullName: "Coach Uji", title: null };
const joined = { invitationId: "12", assignmentEventId: "25", coach, joinedAt: "2026-11-29T10:02:00Z" };
const response = (data: unknown, status = 200) => ({ data, response: new Response(null, { status }) });

describe("coach invitation integration", () => {
  beforeEach(() => { vi.resetAllMocks(); vi.mocked(getAccessToken).mockResolvedValue("test-token"); });

  it("accepts lowercase, spaces and separators while rejecting wrong lengths and non-Base32", () => {
    expect(invitationCodeSchema.parse("abcd efgh-ijkl-mnop")).toBe("ABCDEFGHIJKLMNOP");
    for (const code of ["", "ABC", "ABCDEFGHIJKLMNOPQ", "ABCDEFGHIJKLMNO1", "ABCDEFGHIJKLMNO!"]) expect(invitationCodeSchema.safeParse(code).success).toBe(false);
    expect(invitationCreateSchema.safeParse({ expiresInDays: 1 }).success).toBe(true);
    expect(invitationCreateSchema.safeParse({ expiresInDays: 30 }).success).toBe(true);
    for (const days of [0, 31, 2.5]) expect(invitationCreateSchema.safeParse({ expiresInDays: days }).success).toBe(false);
  });

  it("rejects malformed mutations before sending a request", async () => {
    expect((await createInvitation({ expiresInDays: 31 }, key)).ok).toBe(false);
    expect((await createInvitation({ expiresInDays: 7 }, "bad-key")).ok).toBe(false);
    expect((await previewInvitation("short")).ok).toBe(false);
    expect((await acceptInvitation(invite.code, "bad-key")).ok).toBe(false);
    expect((await revokeInvitation("../12")).ok).toBe(false);
    expect(client.post).not.toHaveBeenCalled();
  });

  it("creates with an idempotency key and refreshes the Coach list", async () => {
    vi.mocked(client.post).mockResolvedValue(response(invite, 201) as never);
    expect(await createInvitation({ expiresInDays: 7 }, key)).toEqual({ ok: true, data: invite });
    expect(client.post).toHaveBeenCalledWith(expect.objectContaining({ url: "/api/v1/coach/invitations", body: { expiresInDays: 7 }, headers: { Authorization: "Bearer test-token", "Idempotency-Key": key }, cache: "no-store" }));
    expect(revalidatePath).toHaveBeenCalledWith("/coach/members");
  });

  it("previews a normalized code in the body, without assigning a Coach", async () => {
    const preview = { invitationId: "12", coach, expiresAt: invite.expiresAt, canJoin: false, reason: "coach_already_assigned", transferRequired: true };
    vi.mocked(client.post).mockResolvedValue(response(preview) as never);
    expect(await previewInvitation("abcd-efgh-ijkl-mnop")).toEqual({ ok: true, data: preview });
    expect(client.post).toHaveBeenCalledWith(expect.objectContaining({ url: "/api/v1/member/coach-invitations/preview", body: { code: invite.code } }));
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("keeps code and key unchanged when confirming after an uncertain network failure", async () => {
    vi.mocked(client.post).mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce(response(joined) as never);
    expect((await acceptInvitation(invite.code, key)).ok).toBe(false);
    expect(await acceptInvitation(invite.code, key)).toEqual({ ok: true, data: joined });
    for (const [options] of vi.mocked(client.post).mock.calls) expect(options).toEqual(expect.objectContaining({ body: { code: invite.code }, headers: { Authorization: "Bearer test-token", "Idempotency-Key": key } }));
    for (const path of ["/profil", "/dashboard", "/coach", "/coach/members"]) expect(revalidatePath).toHaveBeenCalledWith(path);
  });

  it.each(["invalid_invitation", "coach_already_assigned", "assignment_changed", "rate_limited", "invitation_quota_exceeded"])("shows a safe domain message for %s without automatic retries", async (code) => {
    vi.mocked(client.post).mockResolvedValue({ error: { code, detail: "private backend detail" }, response: new Response(null, { status: 409 }) } as never);
    const result = await acceptInvitation(invite.code, key);
    expect(result.ok).toBe(false);
    if (!result.ok) { expect(result.error.code).toBe(code); expect(result.error.message).not.toContain("private backend detail"); }
    expect(client.post).toHaveBeenCalledTimes(1);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects malformed success responses and missing transport responses", async () => {
    vi.mocked(client.post).mockResolvedValueOnce(response({ unexpected: true }) as never).mockResolvedValueOnce({ error: {} } as never);
    expect((await acceptInvitation(invite.code, key)).ok).toBe(false);
    expect((await acceptInvitation(invite.code, key)).ok).toBe(false);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("revokes by id without sending a code and displays the returned state", async () => {
    const revoked = { ...invite, status: "revoked", revokedAt: "2026-11-29T11:00:00Z" };
    vi.mocked(client.post).mockResolvedValue(response(revoked) as never);
    expect(await revokeInvitation("12")).toEqual({ ok: true, data: revoked });
    expect(client.post).toHaveBeenCalledWith(expect.objectContaining({ url: "/api/v1/coach/invitations/12/revoke", body: undefined }));
    expect(revalidatePath).toHaveBeenCalledWith("/coach/members");
  });

  it("reads fresh invitations and preserves the server pagination cursor", async () => {
    const page = { items: [invite], nextCursor: "signed-next-cursor" };
    vi.mocked(client.get).mockResolvedValue(response(page) as never);
    expect(await getInvitations("signed-cursor")).toEqual({ ok: true, data: page });
    expect(client.get).toHaveBeenCalledWith(expect.objectContaining({ query: { limit: 20, cursor: "signed-cursor" }, cache: "no-store", headers: { Authorization: "Bearer test-token" } }));
  });

  it("does not read invitations without a session", async () => {
    vi.mocked(getAccessToken).mockResolvedValue(undefined);
    expect((await getInvitations()).ok).toBe(false);
    expect(client.get).not.toHaveBeenCalled();
  });

  it("keeps the Coach page usable when the invitations BE has not been released", async () => {
    vi.mocked(client.get).mockResolvedValue({ response: new Response(null, { status: 404 }) } as never);
    const result = await getInvitations();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain("belum tersedia");
  });
});

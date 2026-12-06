import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { acceptInvitation, createInvitation, previewInvitation, revokeInvitation } from "@/features/coach-invitations/actions/invitations";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/features/auth/data/authenticated-request", () => ({ authenticatedRequest: (request: (token: string) => unknown) => request("test-token") }));
const fetcher = vi.fn();
const key = "f625eb20-0515-443c-978b-b1bb212f14e0";
const code = "ABCDEFGHIJKLMNOP";
const coach = { id: "16", fullName: "Coach Uji", title: null };
const invitation = { id: "12", code, status: "active", createdAt: "2026-11-29T10:00:00Z", expiresAt: "2026-12-06T10:00:00Z", revokedAt: null };
beforeEach(() => { fetcher.mockReset(); vi.stubGlobal("fetch", fetcher); });
afterEach(() => vi.unstubAllGlobals());

describe("invitation HTTP requests", () => {
  it("sends JSON and bearer authentication through the actual API client", async () => {
    fetcher.mockResolvedValue(Response.json(invitation, { status: 201 }));
    expect((await createInvitation({ expiresInDays: 7 }, key)).ok).toBe(true);
    const request = fetcher.mock.calls[0][0] as Request;
    expect(request.method).toBe("POST");
    expect(new URL(request.url).pathname).toBe("/api/v1/coach/invitations");
    expect(request.headers.get("Content-Type")).toBe("application/json");
    expect(request.headers.get("Authorization")).toBe("Bearer test-token");
    expect(request.headers.get("Idempotency-Key")).toBe(key);
    expect(await request.json()).toEqual({ expiresInDays: 7 });
  });

  it("keeps invitation codes out of URLs for preview and accept", async () => {
    fetcher.mockResolvedValueOnce(Response.json({ invitationId: "12", coach, expiresAt: invitation.expiresAt, canJoin: true, reason: null, transferRequired: false }))
      .mockResolvedValueOnce(Response.json({ invitationId: "12", assignmentEventId: "25", coach, joinedAt: "2026-11-29T10:02:00Z" }));
    expect((await previewInvitation(code)).ok).toBe(true);
    expect((await acceptInvitation(code, key)).ok).toBe(true);
    for (const [request] of fetcher.mock.calls as [Request][]) {
      expect(new URL(request.url).search).toBe("");
      expect(request.url).not.toContain(code);
      expect(await request.json()).toEqual({ code });
    }
  });

  it("does not send an invitation code or JSON body when revoking", async () => {
    fetcher.mockResolvedValue(Response.json({ ...invitation, status: "revoked", revokedAt: "2026-11-29T11:00:00Z" }));
    expect((await revokeInvitation("12")).ok).toBe(true);
    const request = fetcher.mock.calls[0][0] as Request;
    expect(new URL(request.url).pathname).toBe("/api/v1/coach/invitations/12/revoke");
    expect(await request.text()).toBe("");
    expect(request.headers.get("Content-Type")).toBeNull();
  });

  it("does not automatically retry a POST whose response was lost", async () => {
    fetcher.mockRejectedValue(new TypeError("connection interrupted"));
    expect((await acceptInvitation(code, key)).ok).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

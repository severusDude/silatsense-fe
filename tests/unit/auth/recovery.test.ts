import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAccessToken } from "@/features/auth/data/session";
import { clearSessionCookies } from "@/features/auth/data/session-cookies";
import { revalidatePath } from "next/cache";
import { confirmEmail, confirmPasswordReset, requestEmailLink, requestEmailVerification, requestPasswordReset } from "@/features/auth/actions/recovery";
import { recoveryFragment } from "@/features/auth/recovery-schemas";

vi.mock("@/features/auth/data/session", () => ({ getAccessToken: vi.fn() }));
vi.mock("@/features/auth/data/session-cookies", () => ({ clearSessionCookies: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const fetcher = vi.fn();
const token = "test_recovery_token_" + "a".repeat(45);
beforeEach(() => { vi.resetAllMocks(); vi.stubGlobal("fetch", fetcher); vi.mocked(getAccessToken).mockResolvedValue("test-access"); });
afterEach(() => vi.unstubAllGlobals());

describe("account recovery transport", () => {
  it("requests recovery without authentication or leaking account existence", async () => {
    fetcher.mockResolvedValue(Response.json({ detail: "generic" }, { status: 202 }));
    expect(await requestPasswordReset({ identifier: "12345678" })).toEqual({ ok: true, data: { success: true } });
    const request = fetcher.mock.calls[0][0] as Request;
    expect(request.headers.get("Authorization")).toBeNull();
    expect(new URL(request.url).pathname).toBe("/api/v1/auth/password-reset/request");
    expect(await request.json()).toEqual({ identifier: "12345678" });
  });

  it("validates confirmation and only transmits token + password in a POST body", async () => {
    expect((await confirmPasswordReset({ token, newPassword: "new-password", confirmPassword: "mismatched" })).ok).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
    fetcher.mockResolvedValue(new Response(null, { status: 204 }));
    expect((await confirmPasswordReset({ token, newPassword: "new-password", confirmPassword: "new-password" })).ok).toBe(true);
    const request = fetcher.mock.calls[0][0] as Request;
    expect(request.method).toBe("POST");
    expect(request.url).not.toContain(token);
    expect(new URL(request.url).search).toBe("");
    expect(await request.json()).toEqual({ token, newPassword: "new-password" });
    expect(clearSessionCookies).toHaveBeenCalledTimes(1);
  });

  it.each(["invalid_or_expired_token", "password_unchanged", "rate_limited", "mail_unavailable"])("maps %s safely without clearing a valid session or retrying", async (code) => {
    fetcher.mockResolvedValue(Response.json({ code, detail: "private error with token " + token }, { status: 422 }));
    const result = await confirmPasswordReset({ token, newPassword: "new-password", confirmPassword: "new-password" });
    expect(result.ok).toBe(false);
    if (!result.ok) { expect(result.error.code).toBe(code); expect(result.error.message).not.toContain(token); }
    expect(clearSessionCookies).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("requires a session for email requests before contacting the backend", async () => {
    vi.mocked(getAccessToken).mockResolvedValue(undefined);
    expect((await requestEmailLink({ email: "new@example.com", currentPassword: "password123" })).ok).toBe(false);
    expect((await confirmEmail({ purpose: "link", token })).ok).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reauthenticates email changes and keeps current email until confirmation", async () => {
    fetcher.mockResolvedValue(Response.json({ detail: "generic" }, { status: 202 }));
    expect((await requestEmailLink({ email: "NEW@EXAMPLE.COM", currentPassword: "password123" })).ok).toBe(true);
    const request = fetcher.mock.calls[0][0] as Request;
    expect(request.headers.get("Authorization")).toBe("Bearer test-access");
    expect(await request.json()).toEqual({ email: "new@example.com", currentPassword: "password123" });
    expect(clearSessionCookies).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("does not rotate or replay an incorrect current password", async () => {
    fetcher.mockResolvedValue(Response.json({ code: "invalid_current_password" }, { status: 401 }));
    const result = await requestEmailVerification({ currentPassword: "incorrect-password" });
    expect(result).toMatchObject({ ok: false, error: { code: "invalid_current_password" } });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(clearSessionCookies).not.toHaveBeenCalled();
  });

  it("clears obsolete login cookies after an email change", async () => {
    fetcher.mockResolvedValue(new Response(null, { status: 204 }));
    expect((await confirmEmail({ purpose: "link", token })).ok).toBe(true);
    expect(clearSessionCookies).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith("/profil");
  });

  it("retains the session after verifying an unchanged email", async () => {
    fetcher.mockResolvedValue(new Response(null, { status: 204 }));
    expect((await confirmEmail({ purpose: "verify", token })).ok).toBe(true);
    expect(clearSessionCookies).not.toHaveBeenCalled();
    expect(revalidatePath).toHaveBeenCalledWith("/profil");
  });

  it("does not clear cookies after an uncertain network failure", async () => {
    fetcher.mockRejectedValue(new TypeError("network"));
    expect((await confirmPasswordReset({ token, newPassword: "new-password", confirmPassword: "new-password" })).ok).toBe(false);
    expect(clearSessionCookies).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("parses the BE email fragment format without accepting token query strings or other purposes", () => {
    expect(recoveryFragment(`#reset:${token}`)).toEqual({ purpose: "reset", token });
    expect(recoveryFragment(`#link:${token}`)?.purpose).toBe("link");
    expect(recoveryFragment(`#verify:${token}`)?.purpose).toBe("verify");
    for (const value of [`?token=${token}`, `#other:${token}`, "#reset:short", `#reset:${token}&extra=1`]) expect(recoveryFragment(value)).toBeNull();
  });
});

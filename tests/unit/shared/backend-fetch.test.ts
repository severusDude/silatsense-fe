import { afterEach, describe, expect, it, vi } from "vitest";
import { backendFetch, backendUrl } from "@/lib/backend-fetch";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("protected backend preview", () => {
  it("keeps the bypass header on the configured backend and preserves auth", async () => {
    vi.stubEnv("BE_PREVIEW_API_URL", "https://preview.vercel.app");
    vi.stubEnv("BE_PREVIEW_BYPASS_SECRET", "test-only-secret");
    const fetcher = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetcher);
    await backendFetch(new Request(backendUrl() + "/api/v1/auth/session", {
      headers: { Authorization: "Bearer test-token" },
    }));
    const options = fetcher.mock.calls[0][1] as RequestInit;
    const headers = new Headers(options.headers);
    expect(headers.get("x-vercel-protection-bypass")).toBe("test-only-secret");
    expect(headers.get("Authorization")).toBe("Bearer test-token");
    expect(options.redirect).toBe("error");
  });

  it("does not forward the bypass to B2 or other origins", async () => {
    vi.stubEnv("BE_PREVIEW_API_URL", "https://preview.vercel.app");
    vi.stubEnv("BE_PREVIEW_BYPASS_SECRET", "test-only-secret");
    const fetcher = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetcher);
    await backendFetch("https://storage.invalid/video");
    expect(fetcher.mock.calls[0][1]).toBeUndefined();
  });

  it("uses no preview secret or server-only address in the browser", async () => {
    vi.stubGlobal("window", {});
    vi.stubEnv("BE_PREVIEW_API_URL", "https://preview.vercel.app");
    vi.stubEnv("BE_PREVIEW_BYPASS_SECRET", "test-only-secret");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://public.invalid");
    const fetcher = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("fetch", fetcher);
    expect(backendUrl()).toBe("https://public.invalid");
    await backendFetch("https://preview.vercel.app/api/v1/auth/session");
    expect(fetcher.mock.calls[0][1]).toBeUndefined();
  });
});

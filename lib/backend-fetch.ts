import { fetchWithTransientRetry } from "@/lib/api-client";

export function backendUrl(fallback?: string) {
  const preview = typeof window === "undefined" ? process.env.BE_PREVIEW_API_URL : undefined;
  return preview ?? process.env.NEXT_PUBLIC_API_URL ?? fallback ?? "https://silatsense-be.vercel.app";
}

export async function backendFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (typeof window !== "undefined") return fetchWithTransientRetry(input, init);
  const preview = process.env.BE_PREVIEW_API_URL;
  const secret = process.env.BE_PREVIEW_BYPASS_SECRET;
  if (!preview || !secret) return fetchWithTransientRetry(input, init);
  const target = new URL(input instanceof Request ? input.url : input.toString());
  const allowed = new URL(preview);
  if (allowed.protocol !== "https:" || target.origin !== allowed.origin) {
    return fetchWithTransientRetry(input, init);
  }
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  headers.set("x-vercel-protection-bypass", secret);
  return fetchWithTransientRetry(input, { ...init, headers, redirect: "error" });
}

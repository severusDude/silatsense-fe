import type { CreateClientConfig } from "@/api/client.gen";
import { backendFetch, backendUrl } from "@/lib/backend-fetch";

export const createClientConfig: CreateClientConfig = (config) => ({
  ...config,
  baseUrl: backendUrl(config?.baseUrl),
  fetch: backendFetch,
});

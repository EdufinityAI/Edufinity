import type { ApiClient } from "@/api/api-client";
import { healthResponseSchema, type HealthResponse } from "@/api/schemas";

export class HealthService {
  constructor(private readonly api: ApiClient) {}

  check(signal?: AbortSignal): Promise<HealthResponse> {
    return this.api.request("/health", {
      parser: (payload) => healthResponseSchema.parse(payload),
      signal,
      timeoutMs: 10_000,
    });
  }
}

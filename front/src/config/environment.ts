const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const environment = {
  apiBaseUrl: configuredApiBaseUrl || "/api",
  apiRequestTimeoutMs: 120_000,
} as const;

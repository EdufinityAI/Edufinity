const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY?.trim();

export const environment = {
  apiBaseUrl: configuredApiBaseUrl || "/api",
  apiRequestTimeoutMs: 120_000,
  clerkPublishableKey,
} as const;

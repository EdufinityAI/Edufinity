import { ApiClient } from "@/api/api-client";
import { SessionService } from "@/auth/session-service";
import { environment } from "@/config/environment";
import { HealthService } from "@/services/health-service";

const sessionService = new SessionService(window.sessionStorage);
const apiClient = new ApiClient(
  environment.apiBaseUrl,
  sessionService,
  environment.apiRequestTimeoutMs,
);

export const services = {
  health: new HealthService(apiClient),
} as const;

import { ApiClient } from "@/api/api-client";
import { clerkTokenProvider } from "@/auth/clerk-token-provider";
import { environment } from "@/config/environment";
import { HealthService } from "@/services/health-service";
import { LearningService } from "@/services/learning-service";

const apiClient = new ApiClient(
  environment.apiBaseUrl,
  clerkTokenProvider,
  environment.apiRequestTimeoutMs,
);

export const services = {
  health: new HealthService(apiClient),
  learning: new LearningService(apiClient),
} as const;

import { ApiClient } from "@/api/api-client";
import { SessionService } from "@/auth/session-service";
import { environment } from "@/config/environment";
import { DiscussionService } from "@/services/discussion-service";
import { HealthService } from "@/services/health-service";
import { LearnerIdentityService } from "@/services/learner-identity-service";

const sessionService = new SessionService(window.sessionStorage);
const apiClient = new ApiClient(
  environment.apiBaseUrl,
  sessionService,
  environment.apiRequestTimeoutMs,
);

export const services = {
  session: sessionService,
  discussions: new DiscussionService(apiClient),
  health: new HealthService(apiClient),
  learnerIdentity: new LearnerIdentityService(window.localStorage),
} as const;

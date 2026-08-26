import { useEffect, useState } from "react";
import type { HealthService } from "@/services/health-service";

export type BackendHealth = "checking" | "online" | "offline";

export function useBackendHealth(healthService: HealthService): BackendHealth {
  const [health, setHealth] = useState<BackendHealth>("checking");

  useEffect(() => {
    const controller = new AbortController();

    void healthService
      .check(controller.signal)
      .then((result) => setHealth(result.status === "ok" ? "online" : "offline"))
      .catch(() => {
        if (!controller.signal.aborted) setHealth("offline");
      });

    return () => controller.abort();
  }, [healthService]);

  return health;
}

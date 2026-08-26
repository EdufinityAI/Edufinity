import { useCallback, useRef } from "react";
import { services } from "@/app/dependencies";
import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { useBackendHealth } from "@/features/health/use-backend-health";
import { LearningWorkspace } from "@/features/learning/learning-workspace";

export function App() {
  const health = useBackendHealth(services.health);
  const resetConversation = useRef<() => void>(() => undefined);
  const registerReset = useCallback((reset: () => void) => {
    resetConversation.current = reset;
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-gray-25">
      <AppHeader health={health} onNewJourney={() => resetConversation.current()} />
      <LearningWorkspace onResetReady={registerReset} />
      <AppFooter />
    </div>
  );
}

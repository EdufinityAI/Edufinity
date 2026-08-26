import { useCallback, useRef } from "react";
import { useAuth } from "@clerk/react";
import { Navigate, Route, Routes } from "react-router";
import { services } from "@/app/dependencies";
import { SignInPage } from "@/auth/sign-in-page";
import { SignUpPage } from "@/auth/sign-up-page";
import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { useBackendHealth } from "@/features/health/use-backend-health";
import { LearningWorkspace } from "@/features/learning/learning-workspace";

function LearningApp() {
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

function ProtectedLearningApp() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-25 text-sm font-medium text-gray-600">
        Loading your session…
      </div>
    );
  }

  return isSignedIn ? <LearningApp /> : <Navigate to="/sign-in" replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/sign-in/*" element={<SignInPage />} />
      <Route path="/sign-up/*" element={<SignUpPage />} />
      <Route path="/" element={<ProtectedLearningApp />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

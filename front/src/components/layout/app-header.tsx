import { CheckCircle, WifiOff } from "@untitledui/icons";
import { UserButton } from "@clerk/react";
import { clerkAppearance } from "@/auth/clerk-appearance";
import { EdufinityLogo } from "@/components/branding/edufinity-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BackendHealth } from "@/features/health/use-backend-health";

export function AppHeader({ health, onNewJourney }: { health: BackendHealth; onNewJourney: () => void }) {
  const healthLabel = health === "online" ? "Systems online" : health === "offline" ? "Backend offline" : "Connecting";

  return (
    <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4">
        <a href="#top" aria-label="Edufinity home" className="rounded-lg outline-hidden focus-visible:ring-4 focus-visible:ring-brand-100">
          <EdufinityLogo />
        </a>

        <div className="flex items-center gap-2 sm:gap-3">
          <Badge color={health === "online" ? "success" : health === "offline" ? "error" : "gray"}>
            {health === "online" ? <CheckCircle className="size-3.5" /> : health === "offline" ? <WifiOff className="size-3.5" /> : <span className="size-2 animate-pulse rounded-full bg-gray-400" />}
            <span className="hidden sm:inline">{healthLabel}</span>
            <span className="sm:hidden">{health === "online" ? "Online" : health === "offline" ? "Offline" : "Wait"}</span>
          </Badge>
          <Button color="secondary" size="sm" onPress={onNewJourney}>New journey</Button>
          <UserButton appearance={clerkAppearance} />
        </div>
      </div>
    </header>
  );
}

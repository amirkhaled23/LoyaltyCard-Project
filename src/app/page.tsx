import { getMissingEnvVars } from "@/lib/env";
import { SetupScreen } from "@/components/SetupScreen";
import { HomeClient } from "@/components/HomeClient";

export default function HomePage() {
  const missing = getMissingEnvVars();
  if (missing.length > 0) {
    return <SetupScreen missing={missing} />;
  }

  return <HomeClient />;
}

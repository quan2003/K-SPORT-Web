import { SiteModeManager } from "@/components/admin/site-mode-manager";
import { getSiteModeConfig } from "@/lib/site-mode";

export const dynamic = "force-dynamic";

export default function AdminMaintenancePage() {
  const initialConfig = getSiteModeConfig();
  return <SiteModeManager initialConfig={initialConfig} />;
}


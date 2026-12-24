import fs from "node:fs";
import path from "node:path";

export type SiteGateMode = "normal" | "maintenance" | "coming-soon";

export type SiteModeConfig = {
  mode: SiteGateMode;
  maintenanceTitle: string;
  maintenanceMessage: string;
  estimatedResume: string;
  contactHotline: string;
  updatedAt: string;
};

const DATA_FILE = path.join(process.cwd(), ".data", "site-mode.json");

const DEFAULT_CONFIG: SiteModeConfig = {
  mode: process.env.KSPORT_COMING_SOON === "true" ? "coming-soon" : "normal",
  maintenanceTitle: "Hệ thống K-SPORT đang bảo trì nâng cấp",
  maintenanceMessage:
    "Chúng tôi đang cập nhật dữ liệu giải đấu và tối ưu hệ thống để phục vụ tốt hơn. Vui lòng quay lại sau ít phút.",
  estimatedResume: "",
  contactHotline: "0336 440 523",
  updatedAt: "",
};

const globalSiteMode = globalThis as typeof globalThis & {
  __ksport_site_mode?: SiteModeConfig;
};

function sanitizeSiteMode(raw: Partial<SiteModeConfig> | null | undefined): SiteModeConfig {
  const mode: SiteGateMode =
    raw?.mode === "maintenance" || raw?.mode === "coming-soon" || raw?.mode === "normal"
      ? raw.mode
      : DEFAULT_CONFIG.mode;

  return {
    mode,
    maintenanceTitle:
      String(raw?.maintenanceTitle ?? DEFAULT_CONFIG.maintenanceTitle).trim().slice(0, 140) ||
      DEFAULT_CONFIG.maintenanceTitle,
    maintenanceMessage:
      String(raw?.maintenanceMessage ?? DEFAULT_CONFIG.maintenanceMessage).trim().slice(0, 500) ||
      DEFAULT_CONFIG.maintenanceMessage,
    estimatedResume: String(raw?.estimatedResume ?? "").trim().slice(0, 120),
    contactHotline:
      String(raw?.contactHotline ?? DEFAULT_CONFIG.contactHotline).trim().slice(0, 80) ||
      DEFAULT_CONFIG.contactHotline,
    updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : "",
  };
}

export function getSiteModeConfig(): SiteModeConfig {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as Partial<SiteModeConfig>;
      const clean = sanitizeSiteMode(parsed);
      globalSiteMode.__ksport_site_mode = clean;
      return clean;
    }
  } catch {
    // Fall back to in-memory or default config when filesystem is unavailable
  }
  return globalSiteMode.__ksport_site_mode ?? DEFAULT_CONFIG;
}

export function saveSiteModeConfig(input: Partial<SiteModeConfig>): SiteModeConfig {
  const next = sanitizeSiteMode({
    ...getSiteModeConfig(),
    ...input,
    updatedAt: new Date().toISOString(),
  });
  globalSiteMode.__ksport_site_mode = next;
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // Keep in-memory state on read-only filesystems
  }
  return next;
}


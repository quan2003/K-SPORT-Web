import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_PROMOTION,
  PROMOTION_PRESETS,
  type PromotionOccasion,
  type SeasonalPromotionConfig,
} from "@/lib/promotion-presets";

export {
  PROMOTION_PRESETS,
  applySoftwareDiscountVnd,
  type PromotionOccasion,
  type SeasonalPromotionConfig,
} from "@/lib/promotion-presets";

const DATA_FILE = path.join(process.cwd(), ".data", "seasonal-promotion.json");

const globalPromo = globalThis as typeof globalThis & {
  __ksport_seasonal_promotion?: SeasonalPromotionConfig;
};

function sanitizeConfig(raw: Partial<SeasonalPromotionConfig> | null | undefined): SeasonalPromotionConfig {
  const occ: PromotionOccasion = raw?.occasion && raw.occasion in PROMOTION_PRESETS ? raw.occasion : "custom";
  const preset = PROMOTION_PRESETS[occ];
  const pct = Math.max(0, Math.min(80, Math.round(Number(raw?.discountPercent ?? preset.discountPercent) || 0)));
  const startDate = typeof raw?.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate) ? raw.startDate : "";
  const endDate = typeof raw?.endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.endDate) ? raw.endDate : "";
  return {
    enabled: Boolean(raw?.enabled),
    occasion: occ,
    title: String(raw?.title ?? preset.title).trim().slice(0, 120) || preset.title,
    discountPercent: pct,
    startDate,
    endDate,
    note: String(raw?.note ?? preset.note).trim().slice(0, 240),
    updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : "",
  };
}

export function getPromotionConfig(): SeasonalPromotionConfig {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as Partial<SeasonalPromotionConfig>;
      const clean = sanitizeConfig(parsed);
      globalPromo.__ksport_seasonal_promotion = clean;
      return clean;
    }
  } catch {
    // Fall back to memory / default when filesystem read is unavailable
  }
  return globalPromo.__ksport_seasonal_promotion ?? DEFAULT_PROMOTION;
}

export function savePromotionConfig(input: Partial<SeasonalPromotionConfig>): SeasonalPromotionConfig {
  const next = sanitizeConfig({
    ...input,
    updatedAt: new Date().toISOString(),
  });
  globalPromo.__ksport_seasonal_promotion = next;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // In read-only deployment environments keep in-memory cache
  }
  return next;
}

function getVietnamDateIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function getActivePromotion(now = new Date()): SeasonalPromotionConfig | null {
  const cfg = getPromotionConfig();
  if (!cfg.enabled || cfg.discountPercent <= 0) return null;
  const today = getVietnamDateIso(now);
  if (cfg.startDate && today < cfg.startDate) return null;
  if (cfg.endDate && today > cfg.endDate) return null;
  return cfg;
}

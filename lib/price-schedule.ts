import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_PRICE_SCHEDULE,
  getPriceSchedulePhase,
  type PriceScheduleConfig,
  type PriceSchedulePhase,
} from "@/lib/price-schedule-presets";

const DATA_FILE = path.join(process.cwd(), ".data", "price-schedule.json");

const globalSchedule = globalThis as typeof globalThis & {
  __ksport_price_schedule?: PriceScheduleConfig;
};

function sanitize(raw: Partial<PriceScheduleConfig> | null | undefined): PriceScheduleConfig {
  const effectiveDate =
    typeof raw?.effectiveDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.effectiveDate) ? raw.effectiveDate : "";
  return {
    enabled: Boolean(raw?.enabled),
    markupPercent: Math.max(0, Math.min(300, Math.round(Number(raw?.markupPercent ?? 50) || 0))),
    effectiveDate,
    note: String(raw?.note ?? DEFAULT_PRICE_SCHEDULE.note).trim().slice(0, 240),
    updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : "",
  };
}

export function getPriceSchedule(): PriceScheduleConfig {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const clean = sanitize(JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as Partial<PriceScheduleConfig>);
      globalSchedule.__ksport_price_schedule = clean;
      return clean;
    }
  } catch {
    // dùng bộ nhớ / mặc định khi không đọc được tệp
  }
  return globalSchedule.__ksport_price_schedule ?? DEFAULT_PRICE_SCHEDULE;
}

export function savePriceSchedule(input: Partial<PriceScheduleConfig>): PriceScheduleConfig {
  const next = sanitize({ ...input, updatedAt: new Date().toISOString() });
  globalSchedule.__ksport_price_schedule = next;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // môi trường chỉ đọc: giữ trong bộ nhớ
  }
  return next;
}

export function getVietnamTodayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function getCurrentPriceSchedule(now = new Date()): { config: PriceScheduleConfig; phase: PriceSchedulePhase } {
  const config = getPriceSchedule();
  return { config, phase: getPriceSchedulePhase(config, getVietnamTodayIso(now)) };
}


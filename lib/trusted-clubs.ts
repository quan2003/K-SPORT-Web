import fs from "node:fs";
import path from "node:path";
import {
  TRUSTED_CLUB_TYPE_LABELS,
  type TrustedClubItem,
  type TrustedClubType,
  type TrustedClubsConfig,
} from "@/lib/trusted-clubs-types";

export {
  TRUSTED_CLUB_TYPE_LABELS,
  type TrustedClubItem,
  type TrustedClubType,
  type TrustedClubsConfig,
};

const DATA_FILE = path.join(process.cwd(), ".data", "trusted-clubs.json");

const globalStore = globalThis as typeof globalThis & {
  __ksport_trusted_clubs?: TrustedClubsConfig;
};

// Intentionally empty until real clubs/dojos are added in /admin/trusted-clubs.
const DEFAULT_ITEMS: TrustedClubItem[] = [];

export const DEFAULT_TRUSTED_CLUBS_CONFIG: TrustedClubsConfig = {
  showOnHome: true,
  heading: "Các CLB, Võ Đường & Đơn Vị Tin Tưởng K-SPORT",
  subheading:
    "Đồng hành cùng hàng trăm câu lạc bộ, võ đường và ban tổ chức giải Karate trên toàn quốc trong công tác quản lý và điều hành chuyên nghiệp.",
  items: DEFAULT_ITEMS,
  updatedAt: "",
};

function sanitizeItem(raw: Partial<TrustedClubItem>, fallbackOrder = 1): TrustedClubItem {
  const name = String(raw.name ?? "").trim();
  const shortName =
    String(raw.shortName ?? "").trim() ||
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("") ||
    "KS";

  const validTypes: TrustedClubType[] = ["club", "dojo", "federation", "center"];
  const type: TrustedClubType = validTypes.includes(raw.type as TrustedClubType)
    ? (raw.type as TrustedClubType)
    : "club";

  return {
    id: String(raw.id || `tc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`),
    name,
    shortName: shortName.slice(0, 4),
    type,
    location: String(raw.location ?? "").trim() || "Việt Nam",
    logo: String(raw.logo ?? "").trim(),
    athleteCount: Math.max(0, Math.round(Number(raw.athleteCount ?? 0) || 0)),
    tournamentsUsed: Math.max(0, Math.round(Number(raw.tournamentsUsed ?? 1) || 0)),
    quote: String(raw.quote ?? "").trim(),
    contactPerson: raw.contactPerson ? String(raw.contactPerson).trim() : "",
    website: raw.website ? String(raw.website).trim() : "",
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    featured: Boolean(raw.featured),
    order: Math.max(1, Math.round(Number(raw.order ?? fallbackOrder) || fallbackOrder)),
  };
}

const LEGACY_SAMPLE_IDS = new Set([
  "tc-phutho-karate",
  "tc-thanglong-dojo",
  "tc-saigon-wado",
  "tc-danang-center",
  "tc-binhduong-dojo",
  "tc-haiphong-club",
]);

function sanitizeConfig(raw: Partial<TrustedClubsConfig> | null | undefined): TrustedClubsConfig {
  const items = Array.isArray(raw?.items)
    ? raw.items
        .filter((item) => item && String(item.name ?? "").trim() && !LEGACY_SAMPLE_IDS.has(String(item.id ?? "")))
        .map((item, idx) => sanitizeItem(item, idx + 1))
    : DEFAULT_ITEMS;

  items.sort((a, b) => a.order - b.order);

  return {
    showOnHome: raw?.showOnHome !== undefined ? Boolean(raw.showOnHome) : DEFAULT_TRUSTED_CLUBS_CONFIG.showOnHome,
    heading: String(raw?.heading ?? DEFAULT_TRUSTED_CLUBS_CONFIG.heading).trim() || DEFAULT_TRUSTED_CLUBS_CONFIG.heading,
    subheading:
      String(raw?.subheading ?? DEFAULT_TRUSTED_CLUBS_CONFIG.subheading).trim() ||
      DEFAULT_TRUSTED_CLUBS_CONFIG.subheading,
    items,
    updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : "",
  };
}

export function getTrustedClubsConfig(): TrustedClubsConfig {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as Partial<TrustedClubsConfig>;
      const clean = sanitizeConfig(parsed);
      globalStore.__ksport_trusted_clubs = clean;
      return clean;
    }
  } catch {
    // Fallback to memory or default
  }
  if (globalStore.__ksport_trusted_clubs) {
    globalStore.__ksport_trusted_clubs = sanitizeConfig(globalStore.__ksport_trusted_clubs);
    return globalStore.__ksport_trusted_clubs;
  }
  globalStore.__ksport_trusted_clubs = sanitizeConfig(DEFAULT_TRUSTED_CLUBS_CONFIG);
  return globalStore.__ksport_trusted_clubs;
}

export function saveTrustedClubsConfig(input: Partial<TrustedClubsConfig>): TrustedClubsConfig {
  const current = getTrustedClubsConfig();
  const next = sanitizeConfig({
    ...current,
    ...input,
    items: input.items ?? current.items,
    updatedAt: new Date().toISOString(),
  });
  globalStore.__ksport_trusted_clubs = next;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // Read-only environment fallback
  }
  return next;
}

export function addTrustedClub(input: Partial<TrustedClubItem>): TrustedClubItem {
  const config = getTrustedClubsConfig();
  const item = sanitizeItem(
    {
      ...input,
      id: `tc-${Date.now().toString(36)}`,
      order: input.order ?? config.items.length + 1,
    },
    config.items.length + 1
  );
  saveTrustedClubsConfig({ items: [...config.items, item] });
  return item;
}

export function updateTrustedClub(id: string, updates: Partial<TrustedClubItem>): TrustedClubItem | null {
  const config = getTrustedClubsConfig();
  const index = config.items.findIndex((item) => item.id === id);
  if (index === -1) return null;
  const updated = sanitizeItem({ ...config.items[index], ...updates, id }, config.items[index].order);
  const nextItems = [...config.items];
  nextItems[index] = updated;
  saveTrustedClubsConfig({ items: nextItems });
  return updated;
}

export function deleteTrustedClub(id: string): boolean {
  const config = getTrustedClubsConfig();
  const nextItems = config.items.filter((item) => item.id !== id);
  if (nextItems.length === config.items.length) return false;
  saveTrustedClubsConfig({ items: nextItems });
  return true;
}

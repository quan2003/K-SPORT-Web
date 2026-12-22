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
const DEFAULT_SUPABASE_URL = "https://qjipcijesxlwnqdrsljl.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_xbGNC6A3fRVrtr7YEmV8tA_EwyB2t39";

function getSupabaseConfig() {
  const url = (
    process.env.REGISTRATION_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_REGISTRATION_SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  ).replace(/\/$/, "");
  const key =
    process.env.REGISTRATION_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_REGISTRATION_SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_KEY;
  return { url, key };
}

function supabaseHeaders(extra?: Record<string, string>): HeadersInit {
  const { key } = getSupabaseConfig();
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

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

function normalizeLogoUrl(raw: unknown): string {
  const url = String(raw ?? "").trim();
  if (!url) return "";
  return url
    .replace(/^http:\/\/admin\.luuquancoder\.id\.vn\//i, "https://admin.luuquancoder.id.vn/")
    .replace(/^http:\/\/api\.k-sport\.net\//i, "https://api.k-sport.net/");
}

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
    logo: normalizeLogoUrl(raw.logo),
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

function readLocalTrustedClubsConfig(): TrustedClubsConfig {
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

export async function getTrustedClubsConfig(): Promise<TrustedClubsConfig> {
  try {
    const { url } = getSupabaseConfig();
    const res = await fetch(
      `${url}/rest/v1/trusted_clubs_config?id=eq.default&select=data,updated_at&limit=1`,
      {
        headers: supabaseHeaders(),
        cache: "no-store",
        signal: AbortSignal.timeout(5_000),
      },
    );
    if (res.ok) {
      const rows = (await res.json()) as Array<{ data?: Partial<TrustedClubsConfig>; updated_at?: string }>;
      if (Array.isArray(rows) && rows.length > 0 && rows[0]?.data) {
        const clean = sanitizeConfig({
          ...rows[0].data,
          updatedAt: rows[0].data.updatedAt || rows[0].updated_at || "",
        });
        globalStore.__ksport_trusted_clubs = clean;
        return clean;
      }
    }
  } catch {
    // Fallback to local file / memory if Supabase table is unavailable
  }
  return readLocalTrustedClubsConfig();
}

export async function saveTrustedClubsConfig(input: Partial<TrustedClubsConfig>): Promise<TrustedClubsConfig> {
  const current = await getTrustedClubsConfig();
  const next = sanitizeConfig({
    ...current,
    ...input,
    items: input.items ?? current.items,
    updatedAt: new Date().toISOString(),
  });
  globalStore.__ksport_trusted_clubs = next;
  let savedLocally = false;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(next, null, 2), "utf8");
    savedLocally = true;
  } catch {
    // Read-only environment fallback
  }

  let supabaseError: string | null = null;
  try {
    const { url } = getSupabaseConfig();
    const res = await fetch(`${url}/rest/v1/trusted_clubs_config?on_conflict=id`, {
      method: "POST",
      headers: supabaseHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }),
      body: JSON.stringify({
        id: "default",
        data: next,
        updated_at: next.updatedAt,
      }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      supabaseError = `Supabase trả về lỗi ${res.status}${detail ? `: ${detail.slice(0, 120)}` : ""}`;
    }
  } catch (err) {
    supabaseError = err instanceof Error ? err.message : "Không thể kết nối Supabase";
  }

  if (supabaseError && !savedLocally) {
    throw new Error(`Chưa lưu được vào Supabase (${supabaseError}). Hãy kiểm tra bảng trusted_clubs_config và quyền RLS.`);
  }
  return next;
}

export async function addTrustedClub(input: Partial<TrustedClubItem>): Promise<TrustedClubItem> {
  const config = await getTrustedClubsConfig();
  const item = sanitizeItem(
    {
      ...input,
      id: `tc-${Date.now().toString(36)}`,
      order: input.order ?? config.items.length + 1,
    },
    config.items.length + 1
  );
  await saveTrustedClubsConfig({ items: [...config.items, item] });
  return item;
}

export async function updateTrustedClub(id: string, updates: Partial<TrustedClubItem>): Promise<TrustedClubItem | null> {
  const config = await getTrustedClubsConfig();
  const index = config.items.findIndex((item) => item.id === id);
  if (index === -1) return null;
  const updated = sanitizeItem({ ...config.items[index], ...updates, id }, config.items[index].order);
  const nextItems = [...config.items];
  nextItems[index] = updated;
  await saveTrustedClubsConfig({ items: nextItems });
  return updated;
}

export async function deleteTrustedClub(id: string): Promise<boolean> {
  const config = await getTrustedClubsConfig();
  const nextItems = config.items.filter((item) => item.id !== id);
  if (nextItems.length === config.items.length) return false;
  await saveTrustedClubsConfig({ items: nextItems });
  return true;
}

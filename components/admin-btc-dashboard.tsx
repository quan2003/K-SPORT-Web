"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PublicSession } from "@/lib/auth";
import type { Athlete, Club, Match, OrganizerMedalTally, OrganizerStatistics, TournamentEvent } from "@/lib/public-data";
import { escapeHtml, printBtcHtmlReport } from "@/lib/btc-pdf-export";

type BtcTab =
  | "delegation"
  | "fees"
  | "by-club"
  | "by-category"
  | "medals"
  | "overview"
  | "club-progress"
  | "badges"
  | "gcn";

type BtcGcnDoc = {
  id: number;
  tournamentId: string;
  tournamentName: string;
  categoryId: string;
  categoryName: string;
  filename: string;
  rowCount: number;
  printed: boolean;
  createdAt: string;
  updatedAt: string;
};

const BTC_GCN_CHANNEL_STORAGE_KEY = "ksport_btc_gcn_channel_id";
const BTC_GCN_API_BASE = "https://api.k-sport.net";

function normalizeBtcGcnChannelInput(raw: string): string {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  const match = trimmed.match(/(KRC-[A-Za-z0-9_-]{46,196})/);
  return match ? match[1] : trimmed;
}

type BadgeRole = "athlete" | "coach";
type BadgeTemplate = { source: string; width: number; height: number };

interface AdminBtcDashboardProps {
  session: PublicSession | null;
  events: TournamentEvent[];
  schedule: Match[];
  results: Match[];
  athletes: Athlete[];
  clubs: Club[];
  statisticsByEvent: Record<string, OrganizerStatistics | null>;
}

type FeeSettings = {
  individualFee: number;
  teamFee: number;
  enableSurcharge: boolean;
  surchargeFee: number;
};

const DEFAULT_FEE_SETTINGS: FeeSettings = {
  individualFee: 200_000,
  teamFee: 500_000,
  enableSurcharge: false,
  surchargeFee: 100_000,
};

function dedupeMatches(schedule: Match[], results: Match[]): Match[] {
  const map = new Map<string, Match>();
  for (const m of schedule) map.set(m.id, m);
  for (const m of results) map.set(m.id, m);
  return [...map.values()];
}

function normalizeTatamiLabel(value?: string) {
  const raw = value?.trim();
  if (!raw) return "Chưa phân thảm";
  const cleaned = raw.replace(/^(tatami|thảm)\s*/i, "").trim();
  return cleaned ? `Thảm ${cleaned}` : raw;
}

function normalizeText(value?: string): string {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function getAthleteIdentityKey(a: Athlete): string {
  const club = normalizeText(a.club);
  if (a.athleteCode?.trim()) {
    return `${club}::code:${a.athleteCode.trim().toLowerCase()}`;
  }
  return `${club}::name:${normalizeText(a.name)}`;
}

function inferGenderFromCategory(category?: string): "male" | "female" | "unknown" {
  const cat = String(category || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (/(^|[^a-z])nu([^a-z]|$)/.test(cat) || /\bfemale\b/.test(cat)) return "female";
  if (/(^|[^a-z])nam([^a-z]|$)/.test(cat) || /\bmale\b/.test(cat)) return "male";
  return "unknown";
}

function isTeamCategory(category?: string): boolean {
  const cat = String(category || "").toLowerCase();
  return /đồng đội|hỗn hợp|team/.test(cat);
}

type ClubProgressSession = "morning" | "afternoon" | "evening" | "unspecified";

function getClubProgressSession(match: Match): ClubProgressSession {
  const hour = Number.parseInt(String(match.time || "").split(":")[0] || "", 10);
  if (!Number.isFinite(hour)) return "unspecified";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

function getClubProgressSessionLabel(session: ClubProgressSession): string {
  if (session === "morning") return "Buổi sáng";
  if (session === "afternoon") return "Buổi chiều";
  if (session === "evening") return "Buổi tối";
  return "Chưa có giờ thi";
}

function formatClubProgressDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function getClubProgressCategories(value?: string): string[] {
  // Some desktop relay payloads compact multiple registrations of one athlete
  // into a single string separated by a middle dot. Progress must count each
  // registered category once, rather than treating that combined label as one
  // category and showing the team content repeatedly beside every entry.
  return String(value || "")
    .split(/\s*·\s*/)
    .map((category) => category.trim())
    .filter(Boolean);
}

function readStoredFees(eventKey: string): FeeSettings {
  if (typeof window === "undefined") return DEFAULT_FEE_SETTINGS;
  try {
    const saved = localStorage.getItem(`ksport_btc_fees_${eventKey}`);
    return saved ? { ...DEFAULT_FEE_SETTINGS, ...(JSON.parse(saved) as Partial<FeeSettings>) } : DEFAULT_FEE_SETTINGS;
  } catch {
    return DEFAULT_FEE_SETTINGS;
  }
}

function readStoredPaid(eventKey: string): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const saved = localStorage.getItem(`ksport_btc_paid_${eventKey}`);
    return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount || 0));
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Không thể đọc ảnh đã chọn."));
    image.src = source;
  });
}

function drawImageCover(context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
}

async function renderBadgePreview(
  template: BadgeTemplate,
  portraitSource: string,
  person: { name: string; club: string },
  textColor: string,
  textScale: number,
  textAlign: CanvasTextAlign,
  offsetX: number,
  offsetY: number,
  lineGap: number,
): Promise<string> {
  const [background, portrait] = await Promise.all([
    loadImage(template.source),
    portraitSource ? loadImage(portraitSource) : Promise.resolve(null),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = template.width || background.naturalWidth;
  canvas.height = template.height || background.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Không thể tạo phần xem trước thẻ.");
  context.drawImage(background, 0, 0, canvas.width, canvas.height);
  if (portrait) drawImageCover(context, portrait, canvas.width * 0.37, canvas.height * 0.305, canvas.width * 0.265, canvas.height * 0.29);

  const keepBadgePhrasesTogether = (value: string) => value
    .replace(/Đại học/giu, "Đại học")
    .replace(/Cao đẳng/giu, "Cao đẳng");

  const writeValue = (value: string, y: number, options: { x: number; width: number; startSize: number; minSize: number; maxLines: number; singleLineY?: number }) => {
    let size = Math.round(canvas.width * options.startSize * textScale / 100);
    const getLines = () => {
      if (options.maxLines === 1) return [value.trim()];
      const nextLines: string[] = [];
      let line = "";
      for (const word of keepBadgePhrasesTogether(value).trim().split(" ")) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && context.measureText(candidate).width > canvas.width * options.width) {
          nextLines.push(line);
          line = word;
        } else line = candidate;
      }
      if (line) nextLines.push(line);
      return nextLines;
    };
    context.font = `700 ${size}px Barlow, Arial, sans-serif`;
    let lines = getLines();
    while ((lines.length > options.maxLines || lines.some((line) => context.measureText(line).width > canvas.width * options.width)) && size > options.minSize) {
      size -= 2;
      context.font = `700 ${size}px Barlow, Arial, sans-serif`;
      lines = getLines();
    }
    context.fillStyle = textColor;
    context.textAlign = textAlign;
    context.textBaseline = "middle";
    const lineHeight = Math.round(size * 1.16);
    const resolvedY = lines.length === 1 && options.singleLineY !== undefined ? options.singleLineY : y;
    const top = canvas.height * resolvedY - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, index) => context.fillText(line, canvas.width * options.x, top + index * lineHeight, canvas.width * options.width));
  };
  const textX = (textAlign === "left" ? 0.405 : textAlign === "center" ? 0.675 : 0.945) + offsetX / 100;
  writeValue(person.name, 0.744 + offsetY / 100, { x: textX, width: 0.54, startSize: 0.048, minSize: 0.034, maxLines: 1 });
  writeValue(person.club, 0.794 + offsetY / 100 + lineGap / 100, { x: textX, width: 0.54, startSize: 0.038, minSize: 0.025, maxLines: 2, singleLineY: 0.782 + offsetY / 100 + lineGap / 100 });
  return canvas.toDataURL("image/png");
}

function BadgePreview({ template, portraitSource, person, textColor, textScale, textAlign, offsetX, offsetY, lineGap, label }: {
  template?: BadgeTemplate;
  portraitSource: string;
  person: { name: string; club: string } | null;
  textColor: string;
  textScale: number;
  textAlign: CanvasTextAlign;
  offsetX: number;
  offsetY: number;
  lineGap: number;
  label: string;
}) {
  const [source, setSource] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (template && person) {
      void renderBadgePreview(template, portraitSource, person, textColor, textScale, textAlign, offsetX, offsetY, lineGap).then((nextSource) => {
        if (!cancelled) setSource(nextSource);
      }).catch(() => {
        if (!cancelled) setSource("");
      });
    }
    return () => { cancelled = true; };
  }, [template, portraitSource, person, textColor, textScale, textAlign, offsetX, offsetY, lineGap]);

  const displaySource = source || template?.source;
  return displaySource ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={displaySource} alt={`${label} xem trước`} />
  ) : <p>Tải mẫu thẻ để xem trước thẻ đã điền dữ liệu.</p>;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const encoded = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const binary = window.atob(encoded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function joinBytes(parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function createBadgePdf(cards: HTMLCanvasElement[]): Blob {
  const encoder = new TextEncoder();
  const objects: Uint8Array[] = [];
  const addObject = (content: string | Uint8Array) => {
    const id = objects.length + 1;
    const body = typeof content === "string" ? encoder.encode(content) : content;
    objects.push(joinBytes([encoder.encode(`${id} 0 obj\n`), body, encoder.encode("\nendobj\n")]));
    return id;
  };

  const catalogId = addObject("");
  const pagesId = addObject("");
  const pageIds: number[] = [];

  for (const card of cards) {
    const jpeg = dataUrlToBytes(card.toDataURL("image/jpeg", 0.96));
    const imageId = addObject(joinBytes([
      encoder.encode(`<< /Type /XObject /Subtype /Image /Width ${card.width} /Height ${card.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`),
      jpeg,
      encoder.encode("\nendstream"),
    ]));
    const pageWidth = 595;
    const drawWidth = 244;
    const drawHeight = Math.round(drawWidth * card.height / card.width);
    const drawX = Math.round((pageWidth - drawWidth) / 2);
    const drawY = Math.round((842 - drawHeight) / 2);
    const stream = `q\n${drawWidth} 0 0 ${drawHeight} ${drawX} ${drawY} cm\n/Badge Do\nQ\n`;
    const contentId = addObject(`<< /Length ${encoder.encode(stream).length} >>\nstream\n${stream}endstream`);
    pageIds.push(addObject(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Badge ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`));
  }

  objects[catalogId - 1] = encoder.encode(`${catalogId} 0 obj\n<< /Type /Catalog /Pages ${pagesId} 0 R >>\nendobj\n`);
  objects[pagesId - 1] = encoder.encode(`${pagesId} 0 obj\n<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>\nendobj\n`);
  const header = encoder.encode("%PDF-1.4\n% K-SPORT\n");
  const offsets: number[] = [0];
  let offset = header.length;
  for (const object of objects) {
    offsets.push(offset);
    offset += object.length;
  }
  const xrefOffset = offset;
  const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((item) => `${String(item).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  const fileBytes = new Uint8Array(joinBytes([header, ...objects, encoder.encode(xref)]));
  return new Blob([fileBytes.buffer], { type: "application/pdf" });
}

function zipCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zipUint16(value: number): Uint8Array {
  return new Uint8Array([value & 0xff, (value >>> 8) & 0xff]);
}

function zipUint32(value: number): Uint8Array {
  return new Uint8Array([value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff]);
}

async function createBadgeZip(files: Array<{ name: string; file: Blob }>): Promise<Blob> {
  const encoder = new TextEncoder();
  const entries: Uint8Array[] = [];
  const centralDirectory: Uint8Array[] = [];
  let offset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

  for (const item of files) {
    const name = encoder.encode(item.name);
    const content = new Uint8Array(await item.file.arrayBuffer());
    const crc = zipCrc32(content);
    const localHeader = joinBytes([
      zipUint32(0x04034b50), zipUint16(20), zipUint16(0x0800), zipUint16(0), zipUint16(dosTime), zipUint16(dosDate),
      zipUint32(crc), zipUint32(content.length), zipUint32(content.length), zipUint16(name.length), zipUint16(0), name,
    ]);
    entries.push(localHeader, content);
    centralDirectory.push(joinBytes([
      zipUint32(0x02014b50), zipUint16(20), zipUint16(20), zipUint16(0x0800), zipUint16(0), zipUint16(dosTime), zipUint16(dosDate),
      zipUint32(crc), zipUint32(content.length), zipUint32(content.length), zipUint16(name.length), zipUint16(0), zipUint16(0),
      zipUint16(0), zipUint16(0), zipUint32(0), zipUint32(offset), name,
    ]));
    offset += localHeader.length + content.length;
  }

  const central = joinBytes(centralDirectory);
  const end = joinBytes([
    zipUint32(0x06054b50), zipUint16(0), zipUint16(0), zipUint16(files.length), zipUint16(files.length),
    zipUint32(central.length), zipUint32(offset), zipUint16(0),
  ]);
  const archive = joinBytes([...entries, central, end]);
  const stableArchive = new Uint8Array(archive.length);
  stableArchive.set(archive);
  return new Blob([stableArchive.buffer], { type: "application/zip" });
}

export function AdminBtcDashboard({
  session,
  events,
  schedule,
  results,
  athletes,
  clubs,
  statisticsByEvent,
}: AdminBtcDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<BtcTab>("delegation");
  const [selectedEventSlug, setSelectedEventSlug] = useState<string>(events[0]?.slug || "");
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Selections for Club / Category views
  const [clubSearch, setClubSearch] = useState("");
  const [selectedClubs, setSelectedClubs] = useState<Set<string> | null>(null);
  const [categorySearch, setCategorySearch] = useState("");
  const [categoryDiscipline, setCategoryDiscipline] = useState<"all" | "kata" | "kumite">("all");
  const [selectedCategories, setSelectedCategories] = useState<Set<string> | null>(null);
  const [clubProgressDate, setClubProgressDate] = useState("");
  const [clubProgressSession, setClubProgressSession] = useState<"" | ClubProgressSession>("");
  const [clubProgressCategory, setClubProgressCategory] = useState("");
  const [expandedClubProgress, setExpandedClubProgress] = useState<Set<string>>(() => new Set());
  const [medalTypeFilter, setMedalTypeFilter] = useState<"all" | "kata" | "kumite">("all");
  const [medalGenderFilter, setMedalGenderFilter] = useState<"all" | "male" | "female">("all");
  const [medalTally, setMedalTally] = useState<OrganizerMedalTally | null>(null);
  const [gcnDocs, setGcnDocs] = useState<BtcGcnDoc[]>([]);
  const [gcnLoading, setGcnLoading] = useState(false);
  const [gcnError, setGcnError] = useState("");
  const [gcnLastUpdated, setGcnLastUpdated] = useState("");
  const [gcnFilter, setGcnFilter] = useState<"all" | "pending" | "printed">("all");
  const [gcnSearch, setGcnSearch] = useState("");

  const activeEventName = useMemo(() => {
    const ev = events.find((e) => e.slug === selectedEventSlug) || events[0];
    return ev?.name || "";
  }, [events, selectedEventSlug]);

  const fetchGcnDocs = async (targetTournamentName: string, showSpinner = false) => {
    if (!targetTournamentName) return;
    if (showSpinner) setGcnLoading(true);
    try {
      const res = await fetch(
        `${BTC_GCN_API_BASE}/api/cloud-sync/btc-docs?tournamentName=${encodeURIComponent(targetTournamentName)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Không thể tải danh sách file GCN.");
      }
      setGcnDocs(Array.isArray(data.docs) ? data.docs : []);
      setGcnError("");
      setGcnLastUpdated(new Date().toLocaleTimeString("vi-VN"));
    } catch (err) {
      setGcnError(err instanceof Error ? err.message : "Lỗi kết nối Cloud GCN.");
    } finally {
      if (showSpinner) setGcnLoading(false);
    }
  };

  useEffect(() => {
    if (!activeEventName) return;
    void fetchGcnDocs(activeEventName, activeTab === "gcn");
    const timer = window.setInterval(() => {
      void fetchGcnDocs(activeEventName, false);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeEventName, activeTab]);

  const gcnPendingCount = useMemo(
    () => gcnDocs.filter((doc) => !doc.printed).length,
    [gcnDocs]
  );

  const gcnFilteredDocs = useMemo(() => {
    const q = gcnSearch.trim().toLowerCase();
    return gcnDocs.filter((doc) => {
      if (gcnFilter === "pending" && doc.printed) return false;
      if (gcnFilter === "printed" && !doc.printed) return false;
      if (q && !(doc.categoryName || doc.filename || "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [gcnDocs, gcnFilter, gcnSearch]);

  const handleToggleGcnPrinted = async (docId: number, printed: boolean) => {
    if (!activeEventName) return;
    try {
      await fetch(`${BTC_GCN_API_BASE}/api/cloud-sync/btc-docs/${docId}/printed`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournamentName: activeEventName, printed }),
      });
      await fetchGcnDocs(activeEventName, false);
    } catch {
      // ignore
    }
  };

  const handleDownloadGcnDoc = (docId: number, markPrinted = true) => {
    if (!activeEventName) return;
    const url = `${BTC_GCN_API_BASE}/api/cloud-sync/btc-docs/${docId}/download?tournamentName=${encodeURIComponent(activeEventName)}`;
    const link = document.createElement("a");
    link.href = url;
    link.download = "";
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (markPrinted) {
      window.setTimeout(() => {
        void handleToggleGcnPrinted(docId, true);
      }, 600);
    }
  };

  const handleDownloadAllPendingGcn = () => {
    const pending = gcnDocs.filter((doc) => !doc.printed);
    pending.forEach((doc, idx) => {
      window.setTimeout(() => handleDownloadGcnDoc(doc.id, true), idx * 500);
    });
  };
  const [medalTallyKey, setMedalTallyKey] = useState("");
  const [medalSyncState, setMedalSyncState] = useState<{ loading: boolean; error: string | null }>({ loading: true, error: null });
  const [badgeRole, setBadgeRole] = useState<BadgeRole>("athlete");
  const [badgeTemplates, setBadgeTemplates] = useState<Partial<Record<BadgeRole, BadgeTemplate>>>({});
  const [badgePortrait, setBadgePortrait] = useState<string>("");
  const [badgeClub, setBadgeClub] = useState("");
  const [badgeAthleteKey, setBadgeAthleteKey] = useState("");
  const [badgeManualName, setBadgeManualName] = useState("");
  const [badgeError, setBadgeError] = useState<string | null>(null);
  const [badgeTextColor, setBadgeTextColor] = useState("#b21e2b");
  const [badgeTextScale, setBadgeTextScale] = useState(100);
  const [badgeTextAlign, setBadgeTextAlign] = useState<CanvasTextAlign>("left");
  const [badgeTextOffsetX, setBadgeTextOffsetX] = useState(0);
  const [badgeTextOffsetY, setBadgeTextOffsetY] = useState(0);
  const [badgeLineGap, setBadgeLineGap] = useState(1.5);
  const [badgeExporting, setBadgeExporting] = useState<"club" | "all" | null>(null);

  const initialEventKey = events[0]?.slug || "default";

  // Fee settings & payment status (persisted in localStorage per event)
  const [feeSettings, setFeeSettings] = useState<FeeSettings>(() => readStoredFees(initialEventKey));
  const [paidClubs, setPaidClubs] = useState<Record<string, boolean>>(() => readStoredPaid(initialEventKey));
  const [paymentOverrides, setPaymentOverrides] = useState<Record<string, Record<string, boolean>>>({});
  const [updatingPaymentClub, setUpdatingPaymentClub] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const isBtcOrAdmin = session?.role === "btc" || session?.role === "admin";
  const isLockedToAssignedEvent = session?.role === "btc" && Boolean(session?.tournamentId);
  const count = useMemo(() => new Intl.NumberFormat("vi-VN"), []);

  const selectedEvent = useMemo(
    () => events.find((e) => e.slug === selectedEventSlug) || events[0] || null,
    [events, selectedEventSlug],
  );

  const eventStorageKey = selectedEvent?.slug || "default";
  const syncedStatistics = selectedEvent ? statisticsByEvent[selectedEvent.slug] : null;
  const currentMedalTallyKey = `${selectedEvent?.slug || ""}:${medalTypeFilter}:${medalGenderFilter}`;
  const currentMedalTally = medalTallyKey === currentMedalTallyKey ? medalTally : null;
  const isClubPaid = (clubName: string, syncedValue?: boolean) => {
    const override = selectedEvent ? paymentOverrides[selectedEvent.slug]?.[clubName] : undefined;
    return typeof override === "boolean" ? override : syncedStatistics ? Boolean(syncedValue) : Boolean(paidClubs[clubName]);
  };

  const updateFeeSettings = (patch: Partial<FeeSettings>) => {
    setFeeSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(`ksport_btc_fees_${eventStorageKey}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleClubPaid = (clubName: string) => {
    setPaidClubs((prev) => {
      const next = { ...prev, [clubName]: !prev[clubName] };
      try {
        localStorage.setItem(`ksport_btc_paid_${eventStorageKey}`, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const updateCloudPaymentStatus = async (clubName: string, isPaid: boolean) => {
    if (!selectedEvent || !isBtcOrAdmin || updatingPaymentClub) return;
    setPaymentError(null);
    setUpdatingPaymentClub(clubName);
    try {
      const response = await fetch("/api/admin/btc/fees/payment", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventSlug: selectedEvent.slug, club: clubName, isPaid }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Không thể cập nhật tình trạng lệ phí.");
      setPaymentOverrides((current) => ({
        ...current,
        [selectedEvent.slug]: { ...(current[selectedEvent.slug] || {}), [clubName]: isPaid },
      }));
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Không thể cập nhật tình trạng lệ phí.");
    } finally {
      setUpdatingPaymentClub(null);
    }
  };

  const allMatches = useMemo(() => dedupeMatches(schedule, results), [schedule, results]);

  const eventMatches = useMemo(() => {
    if (!selectedEvent) return allMatches;
    return allMatches.filter(
      (m) => m.eventSlug === selectedEvent.slug || m.eventName === selectedEvent.name,
    );
  }, [allMatches, selectedEvent]);

  const eventAthletes = useMemo(() => {
    if (!selectedEvent) return athletes;
    return athletes.filter(
      (a) => a.eventSlug === selectedEvent.slug || a.eventId === selectedEvent.slug,
    );
  }, [athletes, selectedEvent]);

  // Unique athletes & Delegation summary by club
  const { uniqueAthletesCount, clubNames, delegationRows, delegationTotals } = useMemo(() => {
    if (syncedStatistics) {
      const rows = syncedStatistics.delegation.rows.map((row) => {
        const cbTotal = row.teamLeaderCount + row.coachCount;
        const vdvCount = row.athleteCount;
        return { ...row, cbTotal, vdvCount, grandTotal: cbTotal + vdvCount, entryCount: row.totalEntries };
      });
      const totals = syncedStatistics.delegation.totals;
      return {
        uniqueAthletesCount: totals.athleteCount,
        clubNames: rows.map((row) => row.club),
        delegationRows: rows,
        delegationTotals: {
          ...totals,
          cbTotal: totals.teamLeaderCount + totals.coachCount,
          vdvCount: totals.athleteCount,
          grandTotal: totals.teamLeaderCount + totals.coachCount + totals.athleteCount,
          entryCount: totals.totalEntries,
        },
      };
    }
    const uniqueAll = new Set<string>();
    const clubMap = new Map<
      string,
      {
        club: string;
        teamLeaderCount: number;
        coachCount: number;
        maleKeys: Set<string>;
        femaleKeys: Set<string>;
        athleteKeys: Set<string>;
        entries: Athlete[];
      }
    >();

    for (const a of eventAthletes) {
      const key = getAthleteIdentityKey(a);
      uniqueAll.add(key);
      const clubName = a.club?.trim() || "Đơn vị tự do";
      let entry = clubMap.get(clubName);
      if (!entry) {
        entry = {
          club: clubName,
          teamLeaderCount: 0,
          coachCount: 0,
          maleKeys: new Set<string>(),
          femaleKeys: new Set<string>(),
          athleteKeys: new Set<string>(),
          entries: [],
        };
        clubMap.set(clubName, entry);
      }
      entry.entries.push(a);
      entry.athleteKeys.add(key);
      const g = inferGenderFromCategory(a.category);
      if (g === "male") entry.maleKeys.add(key);
      else if (g === "female") entry.femaleKeys.add(key);
    }

    const rows = [...clubMap.values()]
      .map((item) => {
        const cbTotal = item.teamLeaderCount + item.coachCount;
        const maleCount = item.maleKeys.size;
        const femaleCount = item.femaleKeys.size;
        const vdvCount = item.athleteKeys.size;
        return {
          club: item.club,
          teamLeaderCount: item.teamLeaderCount,
          coachCount: item.coachCount,
          cbTotal,
          maleCount,
          femaleCount,
          vdvCount,
          grandTotal: cbTotal + vdvCount,
          entryCount: item.entries.length,
        };
      })
      .sort((a, b) => a.club.localeCompare(b.club, "vi"));

    const totals = rows.reduce(
      (acc, r) => ({
        teamLeaderCount: acc.teamLeaderCount + r.teamLeaderCount,
        coachCount: acc.coachCount + r.coachCount,
        cbTotal: acc.cbTotal + r.cbTotal,
        maleCount: acc.maleCount + r.maleCount,
        femaleCount: acc.femaleCount + r.femaleCount,
        vdvCount: acc.vdvCount + r.vdvCount,
        grandTotal: acc.grandTotal + r.grandTotal,
        entryCount: acc.entryCount + r.entryCount,
      }),
      {
        teamLeaderCount: 0,
        coachCount: 0,
        cbTotal: 0,
        maleCount: 0,
        femaleCount: 0,
        vdvCount: 0,
        grandTotal: 0,
        entryCount: 0,
      },
    );

    return {
      uniqueAthletesCount: uniqueAll.size,
      clubNames: rows.map((r) => r.club),
      delegationRows: rows,
      delegationTotals: totals,
    };
  }, [eventAthletes, syncedStatistics]);

  // Club Fee Summary (mirrors D:\Boc_tham_karate\src\utils\feeCalculation.js)
  const feeSummary = useMemo(() => {
    if (syncedStatistics) return syncedStatistics.fees;
    if (selectedEvent) {
      return {
        rows: [],
        totals: { individualAthleteCount: 0, individualCount: 0, teamEntries: 0, extraEventsForSurcharge: 0, individualFeeTotal: 0, teamFeeTotal: 0, surchargeTotal: 0, totalFee: 0 },
      };
    }
    const rows = clubNames.map((clubName) => {
      const clubEntries = eventAthletes.filter((a) => (a.club?.trim() || "Đơn vị tự do") === clubName);
      const individualEventsByAthlete = new Map<string, Set<string>>();
      const teamCategoryNames = new Set<string>();
      let individualCount = 0;

      for (const a of clubEntries) {
        const cat = a.category?.trim() || "Chưa phân hạng mục";
        if (isTeamCategory(cat)) {
          teamCategoryNames.add(cat);
          continue;
        }
        individualCount += 1;
        const key = getAthleteIdentityKey(a);
        let set = individualEventsByAthlete.get(key);
        if (!set) {
          set = new Set<string>();
          individualEventsByAthlete.set(key, set);
        }
        set.add(cat);
      }

      let extraEventsForSurcharge = 0;
      if (feeSettings.enableSurcharge) {
        individualEventsByAthlete.forEach((evSet) => {
          extraEventsForSurcharge += Math.max(0, evSet.size - 1);
        });
      }

      const individualAthleteCount = individualEventsByAthlete.size;
      const teamEntries = teamCategoryNames.size;
      const individualFeeTotal = individualAthleteCount * (Number(feeSettings.individualFee) || 0);
      const teamFeeTotal = teamEntries * (Number(feeSettings.teamFee) || 0);
      const surchargeTotal = extraEventsForSurcharge * (Number(feeSettings.surchargeFee) || 0);
      const totalFee = individualFeeTotal + teamFeeTotal + surchargeTotal;

      return {
        club: clubName,
        individualAthleteCount,
        individualCount,
        extraEventsForSurcharge,
        teamEntries,
        individualFeeTotal,
        teamFeeTotal,
        surchargeTotal,
        totalFee,
        isPaid: false,
      };
    });

    const totals = rows.reduce(
      (acc, r) => ({
        individualAthleteCount: acc.individualAthleteCount + r.individualAthleteCount,
        extraEventsForSurcharge: acc.extraEventsForSurcharge + r.extraEventsForSurcharge,
        teamEntries: acc.teamEntries + r.teamEntries,
        individualFeeTotal: acc.individualFeeTotal + r.individualFeeTotal,
        teamFeeTotal: acc.teamFeeTotal + r.teamFeeTotal,
        surchargeTotal: acc.surchargeTotal + r.surchargeTotal,
        totalFee: acc.totalFee + r.totalFee,
      }),
      {
        individualAthleteCount: 0,
        extraEventsForSurcharge: 0,
        teamEntries: 0,
        individualFeeTotal: 0,
        teamFeeTotal: 0,
        surchargeTotal: 0,
        totalFee: 0,
      },
    );

    return { rows, totals };
  }, [clubNames, eventAthletes, feeSettings, selectedEvent, syncedStatistics]);

  const displayedFeeSettings = syncedStatistics?.fees.settings || feeSettings;

  // Group athletes by Club (deduped athlete with list of registered categories)
  const athletesByClubGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        club: string;
        uniqueAthletes: { key: string; name: string; code?: string; gender: string; categories: string[] }[];
        entryCount: number;
      }
    >();

    for (const a of eventAthletes) {
      const clubName = a.club?.trim() || "Đơn vị tự do";
      let group = map.get(clubName);
      if (!group) {
        group = { club: clubName, uniqueAthletes: [], entryCount: 0 };
        map.set(clubName, group);
      }
      group.entryCount += 1;
      const key = getAthleteIdentityKey(a);
      const gLabel =
        inferGenderFromCategory(a.category) === "female"
          ? "Nữ"
          : inferGenderFromCategory(a.category) === "male"
            ? "Nam"
            : "—";
      const existing = group.uniqueAthletes.find((u) => u.key === key);
      if (existing) {
        if (a.category && !existing.categories.includes(a.category)) {
          existing.categories.push(a.category);
        }
      } else {
        group.uniqueAthletes.push({
          key,
          name: a.name,
          code: a.athleteCode,
          gender: gLabel,
          categories: a.category ? [a.category] : [],
        });
      }
    }

    return [...map.values()]
      .map((g) => ({
        ...g,
        uniqueAthletes: [...g.uniqueAthletes].sort((x, y) => x.name.localeCompare(y.name, "vi")),
      }))
      .sort((a, b) => a.club.localeCompare(b.club, "vi"));
  }, [eventAthletes]);

  const visibleClubGroups = useMemo(() => {
    const q = normalizeText(clubSearch);
    if (!q) return athletesByClubGroups;
    return athletesByClubGroups.filter(
      (g) =>
        normalizeText(g.club).includes(q) ||
        g.uniqueAthletes.some((u) => normalizeText(u.name).includes(q)),
    );
  }, [athletesByClubGroups, clubSearch]);

  const activeSelectedClubs = useMemo(
    () => selectedClubs ?? new Set(clubNames),
    [selectedClubs, clubNames],
  );

  // Group athletes by Category
  const athletesByCategoryGroups = useMemo(() => {
    const map = new Map<string, Athlete[]>();
    for (const a of eventAthletes) {
      const cat = a.category?.trim() || "Chưa phân hạng mục";
      const list = map.get(cat) || [];
      list.push(a);
      map.set(cat, list);
    }
    return [...map.entries()]
      .map(([category, list]) => ({
        category,
        athletes: [...list].sort((x, y) => x.name.localeCompare(y.name, "vi")),
      }))
      .sort((a, b) => a.category.localeCompare(b.category, "vi"));
  }, [eventAthletes]);

  const visibleCategoryGroups = useMemo(() => {
    const q = normalizeText(categorySearch);
    return athletesByCategoryGroups.filter((g) => {
      const catLower = g.category.toLowerCase();
      if (categoryDiscipline === "kata" && !catLower.includes("kata")) return false;
      if (categoryDiscipline === "kumite" && !catLower.includes("kumite")) return false;
      if (q && !catLower.includes(q) && !g.athletes.some((a) => normalizeText(a.name).includes(q))) {
        return false;
      }
      return true;
    });
  }, [athletesByCategoryGroups, categorySearch, categoryDiscipline]);

  const activeSelectedCategories = useMemo(
    () => selectedCategories ?? new Set(athletesByCategoryGroups.map((g) => g.category)),
    [selectedCategories, athletesByCategoryGroups],
  );

  const tatamiGroups = useMemo(() => {
    const map = new Map<string, Match[]>();
    for (const m of eventMatches) {
      const label = normalizeTatamiLabel(m.tatami);
      const list = map.get(label) || [];
      list.push(m);
      map.set(label, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "vi", { numeric: true }));
  }, [eventMatches]);

  const clubProgressDates = useMemo(
    () => [...new Set(eventMatches.map((match) => match.date?.trim()).filter((date): date is string => Boolean(date)))].sort(),
    [eventMatches],
  );

  const clubProgressSessions = useMemo(() => {
    const sessions = new Set<ClubProgressSession>();
    for (const match of eventMatches) {
      if (clubProgressDate && match.date?.trim() !== clubProgressDate) continue;
      sessions.add(getClubProgressSession(match));
    }
    return ["morning", "afternoon", "evening", "unspecified"].filter((session) => sessions.has(session as ClubProgressSession)) as ClubProgressSession[];
  }, [clubProgressDate, eventMatches]);

  // A club has a pending competition content when it has at least one entry in
  // that category and the filtered schedule still has a match to play. This is
  // counted once per club/category, not once per athlete or match.
  const clubProgressData = useMemo(() => {
    const scopedMatches = eventMatches.filter((match) => {
      if (clubProgressDate && match.date?.trim() !== clubProgressDate) return false;
      if (clubProgressSession && getClubProgressSession(match) !== clubProgressSession) return false;
      return true;
    });
    const categoryMatches = new Map<string, Match[]>();
    for (const match of scopedMatches) {
      const category = match.category?.trim();
      if (!category) continue;
      const list = categoryMatches.get(category) || [];
      list.push(match);
      categoryMatches.set(category, list);
    }

    const allCategoryNames = new Set(eventAthletes.flatMap((athlete) => getClubProgressCategories(athlete.category)));
    const hasScheduleScope = Boolean(clubProgressDate || clubProgressSession);
    const availableCategories = [...allCategoryNames]
      .filter((category) => {
        const matchesInCategory = categoryMatches.get(category) || [];
        if (hasScheduleScope && matchesInCategory.length === 0) return false;
        return !matchesInCategory.length || matchesInCategory.some((match) => match.state !== "Đã kết thúc");
      })
      .sort((left, right) => left.localeCompare(right, "vi"));
    const eligibleCategories = new Set(
      clubProgressCategory ? [clubProgressCategory] : hasScheduleScope ? [...categoryMatches.keys()] : allCategoryNames,
    );
    const rows = new Map<string, { club: string; total: number; completed: number; pending: number; pendingNames: string[] }>();
    const ensureRow = (club: string) => {
      const normalizedClub = club.trim() || "Đơn vị tự do";
      const existing = rows.get(normalizedClub);
      if (existing) return existing;
      const next = { club: normalizedClub, total: 0, completed: 0, pending: 0, pendingNames: [] as string[] };
      rows.set(normalizedClub, next);
      return next;
    };

    for (const club of clubNames) ensureRow(club);

    const clubCategories = new Map<string, Set<string>>();
    for (const athlete of eventAthletes) {
      const club = athlete.club?.trim() || "Đơn vị tự do";
      const categories = clubCategories.get(club) || new Set<string>();
      for (const category of getClubProgressCategories(athlete.category)) categories.add(category);
      clubCategories.set(club, categories);
    }

    for (const [club, categories] of clubCategories) {
      const row = ensureRow(club);
      for (const category of categories) {
        if (!eligibleCategories.has(category)) continue;
        const matchesInCategory = categoryMatches.get(category) || [];
        const completed = matchesInCategory.length > 0 && matchesInCategory.every((match) => match.state === "Đã kết thúc");
        row.total += 1;
        if (completed) row.completed += 1;
        else {
          row.pending += 1;
          row.pendingNames.push(category);
        }
      }
    }

    const progressRows = [...rows.values()]
      .filter((row) => row.total > 0)
      .sort((left, right) => right.pending - left.pending || left.club.localeCompare(right.club, "vi"));
    return { rows: progressRows, pendingCategories: availableCategories };
  }, [clubNames, clubProgressCategory, clubProgressDate, clubProgressSession, eventAthletes, eventMatches]);

  const clubCompetitionProgress = clubProgressData.rows;
  const clubProgressPendingCategories = clubProgressData.pendingCategories;
  const allClubProgressExpanded = clubCompetitionProgress.length > 0 && clubCompetitionProgress.every((row) => expandedClubProgress.has(row.club));

  const clubProgressTotals = useMemo(
    () => clubCompetitionProgress.reduce(
      (totals, row) => ({
        total: totals.total + row.total,
        completed: totals.completed + row.completed,
        pending: totals.pending + row.pending,
      }),
      { total: 0, completed: 0, pending: 0 },
    ),
    [clubCompetitionProgress],
  );

  // Desktop is authoritative for medals. Refresh only while its tab is open;
  // this keeps BTC current without manufacturing a tally from ranking points.
  useEffect(() => {
    if (activeTab !== "medals" || !selectedEvent || !isBtcOrAdmin) return;
    let cancelled = false;
    const requestKey = `${selectedEvent.slug}:${medalTypeFilter}:${medalGenderFilter}`;
    const loadMedalTally = async () => {
      try {
        const params = new URLSearchParams();
        if (medalTypeFilter !== "all") params.set("type", medalTypeFilter);
        if (medalGenderFilter !== "all") params.set("gender", medalGenderFilter);
        const response = await fetch(`/api/admin/btc/medals/${encodeURIComponent(selectedEvent.slug)}?${params}`, { cache: "no-store" });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "Không thể tải bảng huy chương từ Desktop.");
        if (!cancelled) {
          setMedalTally(payload as OrganizerMedalTally);
          setMedalTallyKey(requestKey);
          setMedalSyncState({ loading: false, error: null });
        }
      } catch (error) {
        if (!cancelled) setMedalSyncState({ loading: false, error: error instanceof Error ? error.message : "Không thể tải bảng huy chương từ Desktop." });
      }
    };
    void loadMedalTally();
    const interval = window.setInterval(() => void loadMedalTally(), 7_500);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [activeTab, isBtcOrAdmin, medalGenderFilter, medalTypeFilter, selectedEvent]);

  const { medalTallyRows, medalTotals } = useMemo(() => {
    const rows = currentMedalTally?.rows || [];

    const totals = rows.reduce(
      (acc, r) => ({
        gold: acc.gold + r.gold,
        silver: acc.silver + r.silver,
        bronze: acc.bronze + r.bronze,
        total: acc.total + r.total,
      }),
      { gold: 0, silver: 0, bronze: 0, total: 0 },
    );

    return { medalTallyRows: rows, medalTotals: totals };
  }, [currentMedalTally]);

  if (!isBtcOrAdmin) {
    return (
      <div className="btc-forbidden">
        <div className="btc-forbidden-card">
          <span className="btc-forbidden-icon">🔒</span>
          <h2>Khu vực giới hạn Ban Tổ Chức (Role BTC)</h2>
          <p>
            Tài khoản hiện tại ({session?.name || "Người dùng"}) không có quyền truy cập dữ liệu điều hành của Ban Tổ Chức giải.
          </p>
          <Link href="/admin" className="button red">
            Quay lại Tổng quan Admin
          </Link>
        </div>
      </div>
    );
  }

  const completedMatchesCount = eventMatches.filter((m) => m.state === "Đã kết thúc").length;
  const liveMatchesCount = eventMatches.filter((m) => m.state === "Đang thi đấu").length;
  const progressPct =
    eventMatches.length > 0 ? Math.round((completedMatchesCount / eventMatches.length) * 1000) / 10 : 0;

  const clubCount = selectedEvent ? clubNames.length : clubs.length;
  const categoriesCount =
    selectedEvent?.categories.length || new Set(eventMatches.map((m) => m.category)).size;
  const tournamentTitle = selectedEvent?.name || "Giải đấu K-SPORT";

  const badgeAthletes = (() => {
    const entries = new Map<string, { key: string; name: string; club: string }>();
    for (const athlete of eventAthletes) {
      const club = athlete.club?.trim() || "Đơn vị tự do";
      const key = getAthleteIdentityKey(athlete);
      if (!entries.has(key)) entries.set(key, { key, name: athlete.name, club });
    }
    return [...entries.values()].sort((a, b) => a.name.localeCompare(b.name, "vi"));
  })();

  const effectiveBadgeClub = badgeClub || clubNames[0] || "";
  const badgeCandidates = badgeAthletes.filter((athlete) => athlete.club === effectiveBadgeClub);
  const currentBadgeAthlete = badgeCandidates.find((athlete) => athlete.key === badgeAthleteKey) || badgeCandidates[0] || null;

  const readBadgeImage = (file: File, onComplete: (source: string) => void) => {
    if (!file.type.startsWith("image/")) {
      setBadgeError("Chỉ nhận ảnh PNG, JPG hoặc WebP.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setBadgeError("Ảnh tối đa 8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onComplete(String(reader.result || ""));
    reader.onerror = () => setBadgeError("Không thể đọc ảnh đã chọn.");
    reader.readAsDataURL(file);
  };

  const buildBadgeCanvas = async (person: { name: string; club: string }, role: BadgeRole = badgeRole) => {
    const template = badgeTemplates[role];
    if (!template) throw new Error(`Hãy tải mẫu thẻ ${role === "athlete" ? "VĐV" : "HLV"} trước.`);
    const [background, portrait] = await Promise.all([
      loadImage(template.source),
      badgePortrait ? loadImage(badgePortrait) : Promise.resolve(null),
    ]);
    const canvas = document.createElement("canvas");
    canvas.width = template.width || background.naturalWidth;
    canvas.height = template.height || background.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Trình duyệt không hỗ trợ tạo thẻ.");
    context.drawImage(background, 0, 0, canvas.width, canvas.height);
    if (portrait) {
      drawImageCover(context, portrait, canvas.width * 0.37, canvas.height * 0.305, canvas.width * 0.265, canvas.height * 0.29);
    }
    const keepBadgePhrasesTogether = (value: string) => value
      .replace(/Đại học/giu, "Đại học")
      .replace(/Cao đẳng/giu, "Cao đẳng");
    const writeValue = (value: string, y: number, options: { x: number; width: number; startSize: number; minSize: number; maxLines: number; singleLineY?: number }) => {
      let size = Math.round(canvas.width * options.startSize * badgeTextScale / 100);
      let lines = [value];
      const getLines = () => {
        if (options.maxLines === 1) return [value.trim()];
        const words = keepBadgePhrasesTogether(value).trim().split(" ");
        const nextLines: string[] = [];
        let line = "";
        for (const word of words) {
          const candidate = line ? `${line} ${word}` : word;
          if (line && context.measureText(candidate).width > canvas.width * options.width) {
            nextLines.push(line);
            line = word;
          } else {
            line = candidate;
          }
        }
        if (line) nextLines.push(line);
        return nextLines;
      };
      context.font = `700 ${size}px Barlow, Arial, sans-serif`;
      lines = getLines();
      while ((lines.length > options.maxLines || lines.some((line) => context.measureText(line).width > canvas.width * options.width)) && size > options.minSize) {
        size -= 2;
        context.font = `700 ${size}px Barlow, Arial, sans-serif`;
        lines = getLines();
      }
      context.fillStyle = badgeTextColor;
      context.textAlign = badgeTextAlign;
      context.textBaseline = "middle";
      const lineHeight = Math.round(size * 1.16);
      const resolvedY = lines.length === 1 && options.singleLineY !== undefined ? options.singleLineY : y;
      const top = canvas.height * resolvedY - ((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, index) => context.fillText(line, canvas.width * options.x, top + index * lineHeight, canvas.width * options.width));
    };
    const textX = (badgeTextAlign === "left" ? 0.405 : badgeTextAlign === "center" ? 0.675 : 0.945) + badgeTextOffsetX / 100;
    writeValue(person.name, 0.744 + badgeTextOffsetY / 100, { x: textX, width: 0.54, startSize: 0.048, minSize: 0.034, maxLines: 1 });
    writeValue(person.club, 0.794 + badgeTextOffsetY / 100 + badgeLineGap / 100, { x: textX, width: 0.54, startSize: 0.038, minSize: 0.025, maxLines: 2, singleLineY: 0.782 + badgeTextOffsetY / 100 + badgeLineGap / 100 });
    return canvas;
  };

  const downloadCurrentBadge = async () => {
    const name = badgeRole === "athlete" ? currentBadgeAthlete?.name : badgeManualName.trim();
    const club = effectiveBadgeClub;
    if (!name || !club) {
      setBadgeError("Chọn đúng đoàn và VĐV, hoặc nhập họ tên HLV.");
      return;
    }
    try {
      setBadgeError(null);
      const canvas = await buildBadgeCanvas({ name, club });
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `the-${badgeRole === "athlete" ? "vdv" : "hlv"}-${name.replace(/[^\p{L}\p{N}]+/gu, "-")}.png`;
      link.click();
    } catch (error) {
      setBadgeError(error instanceof Error ? error.message : "Không thể xuất thẻ.");
    }
  };

  const downloadBlob = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
  };

  const exportClubBadges = async () => {
    if (!effectiveBadgeClub) return;
    const people = badgeRole === "athlete"
      ? badgeAthletes.filter((athlete) => athlete.club === effectiveBadgeClub)
      : badgeManualName.trim() ? [{ name: badgeManualName.trim(), club: effectiveBadgeClub }] : [];
    if (people.length === 0) {
      setBadgeError("Đoàn này chưa có VĐV đồng bộ hoặc chưa nhập họ tên HLV.");
      return;
    }
    try {
      setBadgeError(null);
      setBadgeExporting("club");
      const cards = await Promise.all(people.map((person) => buildBadgeCanvas(person)));
      downloadBlob(createBadgePdf(cards), `the-${badgeRole === "athlete" ? "vdv" : "hlv"}-${effectiveBadgeClub.replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`);
    } catch (error) {
      setBadgeError(error instanceof Error ? error.message : "Không thể xuất thẻ theo đoàn.");
    } finally {
      setBadgeExporting(null);
    }
  };

  const exportAllClubBadges = async () => {
    if (badgeRole !== "athlete") return;
    const clubsWithAthletes = clubNames.filter((club) => badgeAthletes.some((athlete) => athlete.club === club));
    if (clubsWithAthletes.length === 0) {
      setBadgeError("Chưa có VĐV đồng bộ để xuất thẻ.");
      return;
    }
    try {
      setBadgeError(null);
      setBadgeExporting("all");
      const files: Array<{ name: string; file: Blob }> = [];
      for (const club of clubsWithAthletes) {
        const cards = await Promise.all(badgeAthletes.filter((athlete) => athlete.club === club).map((person) => buildBadgeCanvas(person)));
        files.push({ name: `the-vdv-${club.replace(/[^\p{L}\p{N}]+/gu, "-")}.pdf`, file: createBadgePdf(cards) });
      }
      const zip = await createBadgeZip(files);
      downloadBlob(zip, `the-vdv-tat-ca-clb-${tournamentTitle.replace(/[^\p{L}\p{N}]+/gu, "-")}.zip`);
    } catch (error) {
      setBadgeError(error instanceof Error ? error.message : "Không thể xuất toàn bộ thẻ theo CLB.");
    } finally {
      setBadgeExporting(null);
    }
  };

  // ===== PDF EXPORT HANDLERS =====
  const handleExportDelegationPDF = () => {
    const rowsHtml = delegationRows
      .map(
        (d, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-left bold">${escapeHtml(d.club)}</td>
        <td class="text-center">${d.teamLeaderCount}</td>
        <td class="text-center">${d.coachCount}</td>
        <td class="text-center bg-cb">${d.cbTotal}</td>
        <td class="text-center">${d.maleCount}</td>
        <td class="text-center">${d.femaleCount}</td>
        <td class="text-center bg-vdv">${d.vdvCount}</td>
        <td class="text-center bg-total">${d.grandTotal}</td>
      </tr>`,
      )
      .join("");

    const bodyHtml = `
      <table>
        <thead>
          <tr>
            <th rowspan="2" style="width:42px;">TT</th>
            <th rowspan="2" class="text-left">ĐƠN VỊ</th>
            <th colspan="3" style="background:#f59e0b;color:#fff;">CÁN BỘ</th>
            <th colspan="3" style="background:#16a34a;color:#fff;">VĐV</th>
            <th rowspan="2" style="width:92px;">TỔNG CỘNG</th>
          </tr>
          <tr>
            <th style="width:52px;background:#f59e0b;color:#fff;">TĐ</th>
            <th style="width:52px;background:#f59e0b;color:#fff;">HLV</th>
            <th style="width:62px;background:#f59e0b;color:#fff;">CỘNG</th>
            <th style="width:52px;background:#16a34a;color:#fff;">NAM</th>
            <th style="width:52px;background:#16a34a;color:#fff;">NỮ</th>
            <th style="width:62px;background:#16a34a;color:#fff;">CỘNG</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr class="row-grand-total">
            <td colspan="2" class="text-center">TỔNG CỘNG</td>
            <td class="text-center">${delegationTotals.teamLeaderCount}</td>
            <td class="text-center">${delegationTotals.coachCount}</td>
            <td class="text-center">${delegationTotals.cbTotal}</td>
            <td class="text-center">${delegationTotals.maleCount}</td>
            <td class="text-center">${delegationTotals.femaleCount}</td>
            <td class="text-center">${delegationTotals.vdvCount}</td>
            <td class="text-center">${delegationTotals.grandTotal}</td>
          </tr>
        </tfoot>
      </table>`;

    printBtcHtmlReport({
      title: "THỐNG KÊ ĐOÀN THAM DỰ",
      tournamentName: tournamentTitle,
      subtitle: `${delegationRows.length} đơn vị · ${delegationTotals.vdvCount} VĐV thực tế (${delegationTotals.entryCount} lượt đăng ký)`,
      bodyHtml,
    });
  };

  const handleExportFeesPDF = () => {
    const rowsHtml = feeSummary.rows
      .map(
        (r, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-left bold">${escapeHtml(r.club)}</td>
        <td class="text-center">${r.individualAthleteCount}</td>
        <td class="text-center">${r.extraEventsForSurcharge}</td>
        <td class="text-center">${r.teamEntries}</td>
        <td class="text-right bold">${formatVnd(r.totalFee)} đ</td>
        <td class="text-center">${isClubPaid(r.club, r.isPaid) ? "Đã đóng" : "Chưa đóng"}</td>
      </tr>`,
      )
      .join("");

    const bodyHtml = `
      <table>
        <thead>
          <tr>
            <th style="width:42px;">STT</th>
            <th class="text-left">Đơn vị / CLB</th>
            <th style="width:82px;">VĐV Cá nhân</th>
            <th style="width:80px;">Phụ thu (ND)</th>
            <th style="width:70px;">Đội (ĐĐ)</th>
            <th class="text-right" style="width:130px;">Tổng lệ phí (VNĐ)</th>
            <th style="width:95px;">Tình trạng</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr class="row-grand-total">
            <td colspan="2" class="text-center">TỔNG CỘNG</td>
            <td class="text-center">${feeSummary.totals.individualAthleteCount}</td>
            <td class="text-center">${feeSummary.totals.extraEventsForSurcharge}</td>
            <td class="text-center">${feeSummary.totals.teamEntries}</td>
            <td class="text-right">${formatVnd(feeSummary.totals.totalFee)} đ</td>
            <td class="text-center">—</td>
          </tr>
        </tfoot>
      </table>`;

    printBtcHtmlReport({
      title: "BẢNG KÊ LỆ PHÍ THAM GIA ĐOÀN",
      tournamentName: tournamentTitle,
      subtitle: `Cá nhân: ${formatVnd(displayedFeeSettings.individualFee)} đ/VĐV · Đồng đội: ${formatVnd(displayedFeeSettings.teamFee)} đ/đội${displayedFeeSettings.enableSurcharge ? ` · Phụ thu từ ND thứ 2: ${formatVnd(displayedFeeSettings.surchargeFee)} đ` : ""}`,
      bodyHtml,
    });
  };

  const handleExportByClubPDF = () => {
    const chosen = athletesByClubGroups.filter((g) => activeSelectedClubs.has(g.club));
    if (chosen.length === 0) return;

    const bodyHtml = chosen
      .map(
        (g) => `
      <div class="group-block">
        <h3 class="group-heading">${escapeHtml(g.club)} (${g.uniqueAthletes.length} VĐV · ${g.entryCount} lượt)</h3>
        <table>
          <thead>
            <tr>
              <th style="width:42px;">STT</th>
              <th class="text-left">Họ và tên</th>
              <th style="width:110px;">Mã VĐV</th>
              <th style="width:70px;">Giới tính</th>
              <th class="text-left">Nội dung đăng ký</th>
            </tr>
          </thead>
          <tbody>
            ${g.uniqueAthletes
              .map(
                (u, i) => `
              <tr>
                <td class="text-center">${i + 1}</td>
                <td class="text-left bold">${escapeHtml(u.name)}</td>
                <td class="text-center">${escapeHtml(u.code || "—")}</td>
                <td class="text-center">${escapeHtml(u.gender)}</td>
                <td class="text-left">${escapeHtml(u.categories.join(", "))}</td>
              </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>`,
      )
      .join("");

    printBtcHtmlReport({
      title: "DANH SÁCH VĐV THEO ĐƠN VỊ / CLB",
      tournamentName: tournamentTitle,
      subtitle: `${chosen.length} đơn vị được chọn`,
      bodyHtml,
    });
  };

  const handleExportByCategoryPDF = () => {
    const chosen = athletesByCategoryGroups.filter((g) => activeSelectedCategories.has(g.category));
    if (chosen.length === 0) return;

    const bodyHtml = chosen
      .map(
        (g) => `
      <div class="group-block">
        <h3 class="group-heading">${escapeHtml(g.category)} (${g.athletes.length} VĐV)</h3>
        <table>
          <thead>
            <tr>
              <th style="width:42px;">STT</th>
              <th class="text-left">Họ và tên</th>
              <th style="width:115px;">Mã VĐV</th>
              <th class="text-left">Đơn vị / CLB</th>
            </tr>
          </thead>
          <tbody>
            ${g.athletes
              .map(
                (a, i) => `
              <tr>
                <td class="text-center">${i + 1}</td>
                <td class="text-left bold">${escapeHtml(a.name)}</td>
                <td class="text-center">${escapeHtml(a.athleteCode || a.id)}</td>
                <td class="text-left">${escapeHtml(a.club)}</td>
              </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>`,
      )
      .join("");

    printBtcHtmlReport({
      title: "DANH SÁCH VĐV THEO HẠNG MỤC",
      tournamentName: tournamentTitle,
      subtitle: `${chosen.length} hạng mục được chọn`,
      bodyHtml,
    });
  };

  const handleExportMedalsPDF = () => {
    const medalFilterLabels = [
      medalTypeFilter !== "all" ? `Loại: ${medalTypeFilter.toUpperCase()}` : null,
      medalGenderFilter !== "all" ? `Giới tính: ${medalGenderFilter === "male" ? "Nam" : "Nữ"}` : null,
    ].filter(Boolean);
    const rowsHtml = medalTallyRows
      .map(
        (r, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-left bold">${escapeHtml(r.club)}</td>
        <td class="text-center bold">${r.gold}</td>
        <td class="text-center bold">${r.silver}</td>
        <td class="text-center bold">${r.bronze}</td>
        <td class="text-center bg-total">${r.total}</td>
      </tr>`,
      )
      .join("");

    const bodyHtml = `
      <table>
        <thead>
          <tr>
            <th style="width:52px;">Hạng</th>
            <th class="text-left">Đơn vị / CLB</th>
            <th style="width:82px;background:#ca8a04;color:#fff;">Vàng</th>
            <th style="width:82px;background:#64748b;color:#fff;">Bạc</th>
            <th style="width:82px;background:#b45309;color:#fff;">Đồng</th>
            <th style="width:90px;">Tổng HC</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
        <tfoot>
          <tr class="row-grand-total">
            <td colspan="2" class="text-center">TỔNG CỘNG</td>
            <td class="text-center">${medalTotals.gold}</td>
            <td class="text-center">${medalTotals.silver}</td>
            <td class="text-center">${medalTotals.bronze}</td>
            <td class="text-center">${medalTotals.total}</td>
          </tr>
        </tfoot>
      </table>`;

    printBtcHtmlReport({
      title: "BẢNG TỔNG SẮP HUY CHƯƠNG",
      tournamentName: tournamentTitle,
      subtitle: medalFilterLabels.join(" · ") || undefined,
      bodyHtml,
    });
  };

  return (
    <div className="btc-portal">
      {/* Tournament Top Banner */}
      <header className="btc-header">
        <div className="btc-header-left">
          <div className="btc-badge-row">
            <span className={`btc-status-badge ${selectedEvent?.status === "Đang diễn ra" ? "is-live" : ""}`}>
              {selectedEvent ? `● ${selectedEvent.status}` : "● Chưa có giải đấu"}
            </span>
            <span className="btc-sub-badge">Phân quyền: Ban Tổ Chức Giải (BTC)</span>
            <span className="btc-sub-badge">Dữ liệu thực tế Public API</span>
          </div>
          <h1 className="btc-tournament-title">
            {selectedEvent ? selectedEvent.name : "Chưa có giải đấu nào được đồng bộ"}
          </h1>
          <div className="btc-meta-row">
            <span>
              📅{" "}
              {selectedEvent
                ? selectedEvent.endDate && selectedEvent.endDate !== selectedEvent.date
                  ? `${selectedEvent.date} - ${selectedEvent.endDate}`
                  : selectedEvent.date
                : "—"}
            </span>
            <span>📍 {selectedEvent?.location || "Chưa cập nhật địa điểm"}</span>
            <span>
              🥋 {count.format(clubCount)} CLB · {count.format(uniqueAthletesCount)} VĐV ({count.format(eventAthletes.length)} lượt)
            </span>
            <span>⚡ {tatamiGroups.length} Thảm đấu</span>
          </div>
        </div>

        <div className="btc-header-actions">
          {!isLockedToAssignedEvent && events.length > 1 ? (
            <select
              aria-label="Chọn giải đấu"
              className="filter-select-pro"
              value={selectedEvent?.slug || ""}
              onChange={(e) => {
                const nextSlug = e.target.value;
                setSelectedEventSlug(nextSlug);
                setSelectedClubs(null);
                setSelectedCategories(null);
                setFeeSettings(readStoredFees(nextSlug || "default"));
                setPaidClubs(readStoredPaid(nextSlug || "default"));
              }}
            >
              {events.map((ev) => (
                <option key={ev.slug} value={ev.slug}>
                  {ev.name} ({ev.status})
                </option>
              ))}
            </select>
          ) : null}
          <button
            type="button"
            className="btc-action-btn secondary"
            disabled={refreshing}
            onClick={() => {
              setRefreshing(true);
              router.refresh();
              setTimeout(() => setRefreshing(false), 800);
            }}
          >
            {refreshing ? "Đang tải..." : "🔄 Làm mới"}
          </button>
          {selectedEvent ? (
            <Link href={`/events/${selectedEvent.slug}`} className="btc-action-btn primary">
              Xem trang giải đấu ↗
            </Link>
          ) : null}
        </div>
      </header>

      {/* KPI Overview Grid */}
      <div className="btc-kpi-grid">
        <div className="btc-kpi-card">
          <div className="btc-kpi-icon">👥</div>
          <div className="btc-kpi-content">
            <span className="btc-kpi-label">Tổng số Vận Động Viên</span>
            <strong className="btc-kpi-val">{count.format(uniqueAthletesCount)}</strong>
            <span className="btc-kpi-sub">{count.format(eventAthletes.length)} lượt đăng ký thi đấu</span>
          </div>
        </div>

        <div className="btc-kpi-card">
          <div className="btc-kpi-icon">🏛️</div>
          <div className="btc-kpi-content">
            <span className="btc-kpi-label">Đoàn / Câu Lạc Bộ</span>
            <strong className="btc-kpi-val">{count.format(clubCount)}</strong>
            <span className="btc-kpi-sub">Tổng số đơn vị tham gia thi đấu</span>
          </div>
        </div>

        <div className="btc-kpi-card">
          <div className="btc-kpi-icon">🏅</div>
          <div className="btc-kpi-content">
            <span className="btc-kpi-label">Nội Dung Thi Đấu</span>
            <strong className="btc-kpi-val">{count.format(categoriesCount)}</strong>
            <span className="btc-kpi-sub">Kata &amp; Kumite theo điều lệ giải</span>
          </div>
        </div>

        <div className="btc-kpi-card highlight">
          <div className="btc-kpi-icon">⚡</div>
          <div className="btc-kpi-content">
            <span className="btc-kpi-label">Tiến Độ Trận Đấu</span>
            <strong className="btc-kpi-val">{progressPct}%</strong>
            <span className="btc-kpi-sub">
              Đã xong {count.format(completedMatchesCount)}/{count.format(eventMatches.length)} trận ({liveMatchesCount} đang đấu)
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="btc-tabs" role="tablist" aria-label="Các mục điều hành BTC">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "delegation"}
          className={`btc-tab ${activeTab === "delegation" ? "is-active" : ""}`}
          onClick={() => setActiveTab("delegation")}
        >
          📊 Thống kê Đoàn ({delegationRows.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "fees"}
          className={`btc-tab ${activeTab === "fees" ? "is-active" : ""}`}
          onClick={() => setActiveTab("fees")}
        >
          💰 Thống kê lệ phí
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "by-club"}
          className={`btc-tab ${activeTab === "by-club" ? "is-active" : ""}`}
          onClick={() => setActiveTab("by-club")}
        >
          🏢 VĐV theo Đơn vị ({athletesByClubGroups.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "by-category"}
          className={`btc-tab ${activeTab === "by-category" ? "is-active" : ""}`}
          onClick={() => setActiveTab("by-category")}
        >
          📋 VĐV theo Hạng mục ({athletesByCategoryGroups.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "badges"}
          className={`btc-tab ${activeTab === "badges" ? "is-active" : ""}`}
          onClick={() => setActiveTab("badges")}
        >
          Thẻ đeo BTC
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "medals"}
          className={`btc-tab ${activeTab === "medals" ? "is-active" : ""}`}
          onClick={() => setActiveTab("medals")}
        >
          🥇 Huy chương ({medalTotals.total})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          className={`btc-tab ${activeTab === "overview" ? "is-active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          🏟️ Thảm đấu ({tatamiGroups.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "club-progress"}
          className={`btc-tab ${activeTab === "club-progress" ? "is-active" : ""}`}
          onClick={() => setActiveTab("club-progress")}
        >
          Tiến độ CLB/đội ({clubProgressTotals.pending})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "gcn"}
          className={`btc-tab ${activeTab === "gcn" ? "is-active" : ""}`}
          onClick={() => setActiveTab("gcn")}
        >
          📜 In GCN ({gcnPendingCount})
        </button>
      </div>

      {activeTab === "badges" && (
        <section className="btc-tab-content" aria-labelledby="badge-maker-title">
          <div className="btc-section-card btc-badge-maker">
            <div className="btc-card-header">
              <div>
                <h3 id="badge-maker-title">THẺ ĐEO BTC</h3>
                <p>Chọn đúng dữ liệu đã đồng bộ, tải mẫu thẻ và xuất thẻ theo từng đoàn.</p>
              </div>
            </div>

            <div className="btc-badge-maker-grid">
              <div className="btc-badge-controls">
                <fieldset className="btc-badge-role" aria-label="Loại thẻ">
                  <legend>Loại thẻ</legend>
                  <label><input type="radio" name="badge-role" checked={badgeRole === "athlete"} onChange={() => setBadgeRole("athlete")} /> Vận động viên</label>
                  <label><input type="radio" name="badge-role" checked={badgeRole === "coach"} onChange={() => setBadgeRole("coach")} /> Huấn luyện viên</label>
                </fieldset>

                <label className="btc-badge-upload">
                  <span>Mẫu thẻ {badgeRole === "athlete" ? "VĐV" : "HLV"} *</span>
                  <input
                    type="file"
                    name={`badge-template-${badgeRole}`}
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      readBadgeImage(file, (source) => {
                        const image = new Image();
                        image.onload = () => setBadgeTemplates((current) => ({ ...current, [badgeRole]: { source, width: image.naturalWidth, height: image.naturalHeight } }));
                        image.onerror = () => setBadgeError("Mẫu thẻ không hợp lệ.");
                        image.src = source;
                      });
                    }}
                  />
                  <small>Ảnh chỉ dùng trong phiên làm việc này, không tải lên máy chủ.</small>
                </label>

                <label className="btc-badge-upload">
                  <span>Ảnh chân dung (tùy chọn)</span>
                  <input type="file" name="badge-portrait" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) readBadgeImage(file, setBadgePortrait);
                  }} />
                </label>

                <label>
                  <span>Đoàn / đơn vị *</span>
                  <select name="badge-club" value={effectiveBadgeClub} onChange={(event) => { setBadgeClub(event.target.value); setBadgeAthleteKey(""); }}>
                    {clubNames.map((club) => <option key={club} value={club}>{club}</option>)}
                  </select>
                </label>

                {badgeRole === "athlete" ? (
                  <label>
                    <span>Họ và tên VĐV *</span>
                    <select name="badge-athlete" value={currentBadgeAthlete?.key || ""} onChange={(event) => setBadgeAthleteKey(event.target.value)}>
                      {badgeCandidates.length === 0 ? <option value="">Chưa có VĐV đồng bộ</option> : badgeCandidates.map((athlete) => <option key={athlete.key} value={athlete.key}>{athlete.name}</option>)}
                    </select>
                    <small>Tên và đơn vị lấy trực tiếp từ dữ liệu giải đã đồng bộ.</small>
                  </label>
                ) : (
                  <label>
                    <span>Họ và tên HLV *</span>
                    <input type="text" name="badge-coach-name" autoComplete="name" value={badgeManualName} onChange={(event) => setBadgeManualName(event.target.value)} placeholder="Nhập đúng họ và tên HLV" />
                    <small>Dữ liệu HLV chưa có tên trong Public API nên BTC nhập thủ công.</small>
                  </label>
                )}

                <section className="btc-badge-appearance" aria-labelledby="badge-appearance-title">
                  <div>
                    <h4 id="badge-appearance-title">Tùy chỉnh nội dung</h4>
                    <p>Màu, cỡ, vị trí và khoảng cách được áp dụng ngay trên ảnh xem trước.</p>
                  </div>
                  <label>
                    <span>Màu chữ</span>
                    <span className="btc-badge-color-control">
                      <input id="badge-text-color" type="color" name="badge-text-color" value={badgeTextColor} onChange={(event) => setBadgeTextColor(event.target.value)} aria-label="Chọn màu chữ trên thẻ" />
                      <output htmlFor="badge-text-color">{badgeTextColor.toUpperCase()}</output>
                    </span>
                  </label>
                  <label>
                    <span>Cỡ chữ <output>{badgeTextScale}%</output></span>
                    <input type="range" name="badge-text-scale" min="90" max="120" step="2" value={badgeTextScale} onChange={(event) => setBadgeTextScale(Number(event.target.value))} />
                  </label>
                  <label>
                    <span>Canh chữ</span>
                    <select name="badge-text-align" value={badgeTextAlign} onChange={(event) => setBadgeTextAlign(event.target.value as CanvasTextAlign)}>
                      <option value="left">Canh trái</option>
                      <option value="center">Canh giữa</option>
                      <option value="right">Canh phải</option>
                    </select>
                  </label>
                  <label>
                    <span>Dịch trái / phải <output>{badgeTextOffsetX > 0 ? "+" : ""}{badgeTextOffsetX}%</output></span>
                    <input type="range" name="badge-text-offset-x" min="-10" max="10" step="0.5" value={badgeTextOffsetX} onChange={(event) => setBadgeTextOffsetX(Number(event.target.value))} />
                  </label>
                  <label>
                    <span>Dịch lên / xuống <output>{badgeTextOffsetY > 0 ? "+" : ""}{badgeTextOffsetY}%</output></span>
                    <input type="range" name="badge-text-offset-y" min="-10" max="10" step="0.5" value={badgeTextOffsetY} onChange={(event) => setBadgeTextOffsetY(Number(event.target.value))} />
                  </label>
                  <label>
                    <span>Khoảng cách hai dòng <output>+{badgeLineGap}%</output></span>
                    <input type="range" name="badge-line-gap" min="0" max="6" step="0.5" value={badgeLineGap} onChange={(event) => setBadgeLineGap(Number(event.target.value))} />
                  </label>
                  <button type="button" className="btc-text-reset" onClick={() => { setBadgeTextColor("#b21e2b"); setBadgeTextScale(100); setBadgeTextAlign("left"); setBadgeTextOffsetX(0); setBadgeTextOffsetY(0); setBadgeLineGap(1.5); }}>Về mặc định</button>
                </section>

                {badgeError ? <p className="btc-inline-error" role="alert">{badgeError}</p> : null}
                <div className="btc-badge-actions">
                  <button type="button" className="btc-badge-button is-quiet" onClick={downloadCurrentBadge} disabled={badgeExporting !== null}>
                    <span aria-hidden="true">↓</span>Tải PNG thẻ này
                  </button>
                  <button type="button" className="btc-badge-button is-primary" onClick={exportClubBadges} disabled={badgeExporting !== null}>
                    <span aria-hidden="true">⇩</span>{badgeExporting === "club" ? "Đang tạo PDF…" : `Xuất PDF đoàn này · ${badgeRole === "athlete" ? badgeCandidates.length : 1} thẻ`}
                  </button>
                  {badgeRole === "athlete" ? <button type="button" className="btc-badge-button is-archive" onClick={exportAllClubBadges} disabled={badgeExporting !== null}>
                    <span aria-hidden="true">▣</span>{badgeExporting === "all" ? "Đang đóng gói…" : `Tải 1 file ZIP · ${clubNames.length} PDF`}
                  </button> : null}
                </div>
                {badgeRole === "athlete" ? <p className="btc-badge-export-note">File ZIP chứa một PDF cho mỗi CLB có VĐV. Giải nén để nhận từng file riêng.</p> : null}
              </div>

              <aside className="btc-badge-preview" aria-live="polite" aria-label="Xem trước thẻ">
                <div className="btc-badge-preview-heading">
                  <span>Xem trước thẻ</span>
                  <small>Đúng kích thước và màu khi xuất</small>
                </div>
                <BadgePreview
                  key={`${badgeRole}-${badgeTemplates[badgeRole]?.source || "none"}-${badgePortrait}-${badgeTextColor}-${badgeTextScale}-${badgeTextAlign}-${badgeTextOffsetX}-${badgeTextOffsetY}-${badgeLineGap}-${currentBadgeAthlete?.key || badgeManualName}`}
                  template={badgeTemplates[badgeRole]}
                  portraitSource={badgePortrait}
                  person={badgeRole === "athlete" ? (currentBadgeAthlete ? { name: currentBadgeAthlete.name, club: effectiveBadgeClub } : null) : badgeManualName.trim() ? { name: badgeManualName.trim(), club: effectiveBadgeClub } : null}
                  textColor={badgeTextColor}
                  textScale={badgeTextScale}
                  textAlign={badgeTextAlign}
                  offsetX={badgeTextOffsetX}
                  offsetY={badgeTextOffsetY}
                  lineGap={badgeLineGap}
                  label={`Thẻ ${badgeRole === "athlete" ? "VĐV" : "HLV"}`}
                />
              </aside>
            </div>
          </div>
        </section>
      )}

      {/* TAB 1: DELEGATION STATS (LIKE DESKTOP) */}
      {activeTab === "delegation" && (
        <div className="btc-tab-content">
          <div className="btc-section-card">
            <div className="btc-card-header">
              <div>
                <h3>THỐNG KÊ ĐOÀN THAM DỰ</h3>
                <p>{tournamentTitle}</p>
              </div>
              <button
                type="button"
                className="btc-export-pdf-btn"
                disabled={delegationRows.length === 0}
                onClick={handleExportDelegationPDF}
              >
                📄 Xuất PDF Thống kê
              </button>
            </div>

            {delegationRows.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>
                Chưa có dữ liệu VĐV cho giải đấu này trên Public API. Hãy bấm Đồng bộ Public từ K-SPORT Desktop rồi bấm Làm mới.
              </p>
            ) : (
              <div className="admin-table-wrap">
                <table className="btc-delegation-table">
                  <thead>
                    <tr>
                      <th rowSpan={2} style={{ width: "48px" }}>TT</th>
                      <th rowSpan={2} className="text-left">ĐƠN VỊ</th>
                      <th colSpan={3} className="col-cb-head">CÁN BỘ</th>
                      <th colSpan={3} className="col-vdv-head">VĐV</th>
                      <th rowSpan={2} style={{ width: "110px" }}>TỔNG CỘNG</th>
                    </tr>
                    <tr>
                      <th className="col-cb-head" style={{ width: "64px" }}>TĐ</th>
                      <th className="col-cb-head" style={{ width: "64px" }}>HLV</th>
                      <th className="col-cb-head" style={{ width: "74px" }}>CỘNG</th>
                      <th className="col-vdv-head" style={{ width: "64px" }}>NAM</th>
                      <th className="col-vdv-head" style={{ width: "64px" }}>NỮ</th>
                      <th className="col-vdv-head" style={{ width: "74px" }}>CỘNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    {delegationRows.map((d, idx) => (
                      <tr key={d.club}>
                        <td className="text-center">{idx + 1}</td>
                        <td className="text-left font-medium">{d.club}</td>
                        <td className="text-center">{d.teamLeaderCount}</td>
                        <td className="text-center">{d.coachCount}</td>
                        <td className="text-center cell-cb-total">{d.cbTotal}</td>
                        <td className="text-center font-semibold">{d.maleCount}</td>
                        <td className="text-center font-semibold">{d.femaleCount}</td>
                        <td className="text-center cell-vdv-total">{d.vdvCount}</td>
                        <td className="text-center cell-grand-total">{d.grandTotal}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="row-grand-total">
                      <td colSpan={2} className="text-center">TỔNG CỘNG</td>
                      <td className="text-center">{delegationTotals.teamLeaderCount}</td>
                      <td className="text-center">{delegationTotals.coachCount}</td>
                      <td className="text-center cell-cb-sum">{delegationTotals.cbTotal}</td>
                      <td className="text-center">{delegationTotals.maleCount}</td>
                      <td className="text-center">{delegationTotals.femaleCount}</td>
                      <td className="text-center cell-vdv-sum">{delegationTotals.vdvCount}</td>
                      <td className="text-center cell-grand-sum">{delegationTotals.grandTotal}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FEE STATISTICS */}
      {activeTab === "fees" && (
        <div className="btc-tab-content">
          <div className="btc-section-card" style={{ marginBottom: "18px" }}>
            <div className="btc-card-header">
              <div>
                <h3>⚙️ Cài đặt Mức lệ phí</h3>
                <p>{syncedStatistics ? "Đồng bộ từ K-SPORT Desktop" : "Chưa có bản đồng bộ lệ phí từ K-SPORT Desktop"}</p>
              </div>
              <button
                type="button"
                className="btc-export-pdf-btn"
                disabled={feeSummary.rows.length === 0}
                onClick={handleExportFeesPDF}
              >
                📄 Xuất PDF Lệ phí
              </button>
            </div>
            {paymentError ? <p role="alert" className="btc-inline-error">{paymentError}</p> : null}

            <div className="btc-fee-settings-grid">
              <label className="btc-fee-field">
                <span>Lệ phí cá nhân (VNĐ / VĐV)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatVnd(displayedFeeSettings.individualFee)}
                  disabled={Boolean(syncedStatistics)}
                  onChange={(e) =>
                    updateFeeSettings({ individualFee: Number(e.target.value.replace(/\D/g, "")) || 0 })
                  }
                />
              </label>

              <label className="btc-fee-field">
                <span>Lệ phí đồng đội / hỗn hợp (VNĐ / đội)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatVnd(displayedFeeSettings.teamFee)}
                  disabled={Boolean(syncedStatistics)}
                  onChange={(e) =>
                    updateFeeSettings({ teamFee: Number(e.target.value.replace(/\D/g, "")) || 0 })
                  }
                />
              </label>

              <div className="btc-fee-field">
                <label className="btc-fee-checkbox">
                  <input
                    type="checkbox"
                    checked={displayedFeeSettings.enableSurcharge}
                    disabled={Boolean(syncedStatistics)}
                    onChange={(e) => updateFeeSettings({ enableSurcharge: e.target.checked })}
                  />
                  <span>Phụ thu VĐV thi ≥ 2 nội dung</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={Boolean(syncedStatistics) || !displayedFeeSettings.enableSurcharge}
                  value={formatVnd(displayedFeeSettings.surchargeFee)}
                  onChange={(e) =>
                    updateFeeSettings({ surchargeFee: Number(e.target.value.replace(/\D/g, "")) || 0 })
                  }
                />
              </div>
            </div>
          </div>

          <div className="btc-section-card">
            <div className="btc-card-header">
              <div>
                <h3>💰 Bảng kê Lệ phí theo Đơn vị ({feeSummary.rows.length})</h3>
                <p>Tổng thu dự kiến: <strong>{formatVnd(feeSummary.totals.totalFee)} đ</strong></p>
              </div>
            </div>

            {feeSummary.rows.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>Chưa có bản đồng bộ lệ phí từ K-SPORT Desktop. Hãy đồng bộ giải đấu rồi bấm Làm mới.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-content-table admin-responsive-table">
                  <thead>
                    <tr>
                      <th style={{ width: "52px" }}>STT</th>
                      <th>Đơn vị / CLB</th>
                      <th style={{ textAlign: "center" }}>VĐV Cá nhân</th>
                      <th style={{ textAlign: "center" }}>ND Phụ thu</th>
                      <th style={{ textAlign: "center" }}>Đội (ĐĐ)</th>
                      <th style={{ textAlign: "right" }}>Tổng lệ phí</th>
                      <th style={{ textAlign: "center" }}>Tình trạng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feeSummary.rows.map((r, idx) => {
                      const isPaid = isClubPaid(r.club, r.isPaid);
                      return (
                        <tr key={r.club}>
                          <td data-label="STT">{idx + 1}</td>
                          <td data-label="Đơn vị / CLB"><strong>{r.club}</strong></td>
                          <td data-label="VĐV Cá nhân" style={{ textAlign: "center" }}>{r.individualAthleteCount}</td>
                          <td data-label="ND Phụ thu" style={{ textAlign: "center" }}>{r.extraEventsForSurcharge}</td>
                          <td data-label="Đội (ĐĐ)" style={{ textAlign: "center" }}>{r.teamEntries}</td>
                          <td data-label="Tổng lệ phí" style={{ textAlign: "right", fontWeight: 700, color: "#0369a1" }}>
                            {formatVnd(r.totalFee)} đ
                          </td>
                          <td data-label="Tình trạng" style={{ textAlign: "center" }}>
                            <button
                              type="button"
                              className={`btc-paid-pill ${isPaid ? "is-paid" : "is-unpaid"}`}
                              onClick={() => syncedStatistics ? updateCloudPaymentStatus(r.club, !isPaid) : toggleClubPaid(r.club)}
                              disabled={updatingPaymentClub === r.club || !isBtcOrAdmin}
                              title={syncedStatistics ? "Bấm để cập nhật trạng thái chung cho tất cả BTC" : undefined}
                            >
                              {updatingPaymentClub === r.club ? "Đang lưu…" : isPaid ? "✓ Đã đóng" : "Chưa đóng"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="row-grand-total">
                      <td colSpan={2} style={{ textAlign: "center", fontWeight: 800 }}>TỔNG CỘNG</td>
                      <td style={{ textAlign: "center", fontWeight: 800 }}>{feeSummary.totals.individualAthleteCount}</td>
                      <td style={{ textAlign: "center", fontWeight: 800 }}>{feeSummary.totals.extraEventsForSurcharge}</td>
                      <td style={{ textAlign: "center", fontWeight: 800 }}>{feeSummary.totals.teamEntries}</td>
                      <td style={{ textAlign: "right", fontWeight: 800, color: "#dc2626" }}>
                        {formatVnd(feeSummary.totals.totalFee)} đ
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ATHLETES BY CLUB */}
      {activeTab === "by-club" && (
        <div className="btc-tab-content">
          <div className="btc-section-card">
            <div className="btc-card-header">
              <div>
                <h3>🏢 Danh sách VĐV theo Đơn vị / CLB ({visibleClubGroups.length}/{athletesByClubGroups.length})</h3>
                <p>Tích chọn các đơn vị cần xuất PDF</p>
              </div>
              <button
                type="button"
                className="btc-export-pdf-btn"
                disabled={activeSelectedClubs.size === 0}
                onClick={handleExportByClubPDF}
              >
                📄 Xuất PDF ({activeSelectedClubs.size} CLB)
              </button>
            </div>

            <div className="btc-filter-toolbar">
              <input
                type="search"
                value={clubSearch}
                onChange={(e) => setClubSearch(e.target.value)}
                placeholder="Tìm tên CLB hoặc tên VĐV..."
                aria-label="Tìm CLB hoặc VĐV"
                className="btc-search-input"
              />
              <button
                type="button"
                className="btc-mini-btn"
                onClick={() => setSelectedClubs(new Set(clubNames))}
              >
                Chọn tất cả
              </button>
              <button
                type="button"
                className="btc-mini-btn"
                onClick={() => setSelectedClubs(new Set())}
              >
                Bỏ chọn
              </button>
            </div>

            {visibleClubGroups.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>Không có dữ liệu đơn vị phù hợp.</p>
            ) : (
              <div className="btc-group-list">
                {visibleClubGroups.map((g) => {
                  const checked = activeSelectedClubs.has(g.club);
                  const toggleClub = () => {
                    const next = new Set(activeSelectedClubs);
                    if (checked) next.delete(g.club);
                    else next.add(g.club);
                    setSelectedClubs(next);
                  };
                  return (
                    <div key={g.club} className="btc-group-card">
                      <div
                        className="btc-group-summary"
                        onClick={toggleClub}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleClub();
                          }
                        }}
                      >
                        <label
                          className="btc-group-check"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={toggleClub}
                          />
                          <strong>{g.club}</strong>
                        </label>
                        <span className="btc-group-count">
                          {checked ? "▾ " : "▸ "}
                          {g.uniqueAthletes.length} VĐV · {g.entryCount} lượt
                        </span>
                      </div>
                      {checked && (
                        <div className="admin-table-wrap" style={{ marginTop: "10px" }}>
                          <table className="admin-content-table admin-responsive-table">
                            <thead>
                              <tr>
                                <th style={{ width: "48px" }}>STT</th>
                                <th>Họ và tên</th>
                                <th>Mã VĐV</th>
                                <th style={{ width: "80px" }}>Giới tính</th>
                                <th>Nội dung đăng ký</th>
                              </tr>
                            </thead>
                            <tbody>
                              {g.uniqueAthletes.map((u, idx) => (
                                <tr key={u.key}>
                                  <td data-label="STT">{idx + 1}</td>
                                  <td data-label="Họ và tên"><strong>{u.name}</strong></td>
                                  <td data-label="Mã VĐV"><code>{u.code || "—"}</code></td>
                                  <td data-label="Giới tính">{u.gender}</td>
                                  <td data-label="Nội dung">{u.categories.join(", ")}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: ATHLETES BY CATEGORY */}
      {activeTab === "by-category" && (
        <div className="btc-tab-content">
          <div className="btc-section-card">
            <div className="btc-card-header">
              <div>
                <h3>📋 Danh sách VĐV theo Hạng mục ({visibleCategoryGroups.length}/{athletesByCategoryGroups.length})</h3>
                <p>Tích chọn các hạng mục cần xuất PDF</p>
              </div>
              <button
                type="button"
                className="btc-export-pdf-btn"
                disabled={activeSelectedCategories.size === 0}
                onClick={handleExportByCategoryPDF}
              >
                📄 Xuất PDF ({activeSelectedCategories.size} hạng mục)
              </button>
            </div>

            <div className="btc-filter-toolbar">
              <input
                type="search"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                placeholder="Tìm tên hạng mục hoặc VĐV..."
                aria-label="Tìm hạng mục"
                className="btc-search-input"
              />
              <select
                aria-label="Lọc thể thức"
                className="filter-select-pro"
                value={categoryDiscipline}
                onChange={(e) => setCategoryDiscipline(e.target.value as "all" | "kata" | "kumite")}
              >
                <option value="all">Tất cả (Kata &amp; Kumite)</option>
                <option value="kata">Chỉ Kata</option>
                <option value="kumite">Chỉ Kumite</option>
              </select>
              <button
                type="button"
                className="btc-mini-btn"
                onClick={() => setSelectedCategories(new Set(visibleCategoryGroups.map((g) => g.category)))}
              >
                Chọn đang lọc
              </button>
              <button
                type="button"
                className="btc-mini-btn"
                onClick={() => setSelectedCategories(new Set())}
              >
                Bỏ chọn
              </button>
            </div>

            {visibleCategoryGroups.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>Không có hạng mục phù hợp.</p>
            ) : (
              <div className="btc-group-list">
                {visibleCategoryGroups.map((g) => {
                  const checked = activeSelectedCategories.has(g.category);
                  const toggleCategory = () => {
                    const next = new Set(activeSelectedCategories);
                    if (checked) next.delete(g.category);
                    else next.add(g.category);
                    setSelectedCategories(next);
                  };
                  return (
                    <div key={g.category} className="btc-group-card">
                      <div
                        className="btc-group-summary"
                        onClick={toggleCategory}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleCategory();
                          }
                        }}
                      >
                        <label
                          className="btc-group-check"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={toggleCategory}
                          />
                          <strong>{g.category}</strong>
                        </label>
                        <span className="btc-group-count">
                          {checked ? "▾ " : "▸ "}
                          {g.athletes.length} VĐV
                        </span>
                      </div>
                      {checked && (
                        <div className="admin-table-wrap" style={{ marginTop: "10px" }}>
                          <table className="admin-content-table admin-responsive-table">
                            <thead>
                              <tr>
                                <th style={{ width: "48px" }}>STT</th>
                                <th>Họ và tên</th>
                                <th>Mã VĐV</th>
                                <th>Đơn vị / CLB</th>
                              </tr>
                            </thead>
                            <tbody>
                              {g.athletes.map((a, idx) => (
                                <tr key={a.id}>
                                  <td data-label="STT">{idx + 1}</td>
                                  <td data-label="Họ và tên">
                                    <Link href={`/athletes/${encodeURIComponent(a.id)}`}>
                                      <strong>{a.name}</strong>
                                    </Link>
                                  </td>
                                  <td data-label="Mã VĐV"><code>{a.athleteCode || a.id}</code></td>
                                  <td data-label="Đơn vị / CLB">{a.club}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: REAL MEDAL TALLY (LIKE DESKTOP) */}
      {activeTab === "medals" && (
        <div className="btc-tab-content">
          <div className="btc-section-card">
            <div className="btc-card-header">
              <div>
                <h3>🥇 Bảng Tổng Sắp Huy Chương Thực Tế ({medalTallyRows.length} đơn vị)</h3>
                <p>
                  Dữ liệu gốc từ K-SPORT Desktop, tự làm mới mỗi 7,5 giây
                  {currentMedalTally?.updatedAt ? ` · Desktop cập nhật ${new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "medium" }).format(new Date(currentMedalTally.updatedAt))}` : ""}
                  {currentMedalTally?.revision !== undefined ? ` · Bản đồng bộ #${currentMedalTally.revision}` : ""}
                </p>
              </div>
              <button
                type="button"
                className="btc-export-pdf-btn"
                disabled={medalTallyRows.length === 0}
                onClick={handleExportMedalsPDF}
              >
                📄 Xuất PDF Huy chương
              </button>
            </div>

            <div className="btc-filter-toolbar">
              <select
                aria-label="Lọc thể thức huy chương"
                className="filter-select-pro"
                value={medalTypeFilter}
                onChange={(e) => setMedalTypeFilter(e.target.value as "all" | "kata" | "kumite")}
              >
                <option value="all">Loại: Tất cả (Kata &amp; Kumite)</option>
                <option value="kata">Chỉ Kata</option>
                <option value="kumite">Chỉ Kumite</option>
              </select>
              <select
                aria-label="Lọc giới tính huy chương"
                className="filter-select-pro"
                value={medalGenderFilter}
                onChange={(e) => setMedalGenderFilter(e.target.value as "all" | "male" | "female")}
              >
                <option value="all">Giới tính: Tất cả</option>
                <option value="male">Nam</option>
                <option value="female">Nữ</option>
              </select>
            </div>

            {medalSyncState.loading ? (
              <p style={{ color: "var(--muted)" }}>Đang nhận bảng tổng sắp từ K-SPORT Desktop…</p>
            ) : medalSyncState.error ? (
              <p role="status" style={{ color: "var(--red)" }}>{medalSyncState.error}</p>
            ) : medalTallyRows.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>Desktop chưa ghi nhận huy chương phù hợp với bộ lọc này.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="btc-delegation-table">
                  <thead>
                    <tr>
                      <th style={{ width: "58px" }}>Hạng</th>
                      <th className="text-left">Đơn vị / Câu Lạc Bộ</th>
                      <th style={{ width: "90px", background: "#ca8a04" }}>🥇 Vàng</th>
                      <th style={{ width: "90px", background: "#64748b" }}>🥈 Bạc</th>
                      <th style={{ width: "90px", background: "#b45309" }}>🥉 Đồng</th>
                      <th style={{ width: "95px" }}>Tổng HC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {medalTallyRows.map((r, idx) => (
                      <tr key={r.club}>
                        <td className="text-center font-semibold">{idx + 1}</td>
                        <td className="text-left font-medium">{r.club}</td>
                        <td className="text-center font-semibold" style={{ color: "#a16207" }}>{r.gold}</td>
                        <td className="text-center font-semibold" style={{ color: "#475569" }}>{r.silver}</td>
                        <td className="text-center font-semibold" style={{ color: "#9a3412" }}>{r.bronze}</td>
                        <td className="text-center cell-grand-total">{r.total}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="row-grand-total">
                      <td colSpan={2} className="text-center">TỔNG CỘNG</td>
                      <td className="text-center">{medalTotals.gold}</td>
                      <td className="text-center">{medalTotals.silver}</td>
                      <td className="text-center">{medalTotals.bronze}</td>
                      <td className="text-center cell-grand-sum">{medalTotals.total}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: OVERVIEW / TATAMI */}
      {activeTab === "overview" && (
        <div className="btc-tab-content">
          <div className="btc-section-card">
            <div className="btc-card-header">
              <h3>Trạng thái {tatamiGroups.length} Thảm đấu hiện tại</h3>
              <span className="btc-live-dot">Đồng bộ Public API</span>
            </div>
            {tatamiGroups.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>Chưa có dữ liệu trận đấu nào cho giải này.</p>
            ) : (
              <div className="btc-tatami-cards">
                {tatamiGroups.map(([label, matches]) => {
                  const done = matches.filter((m) => m.state === "Đã kết thúc").length;
                  const live = matches.find((m) => m.state === "Đang thi đấu") || matches[0];
                  const pct = matches.length > 0 ? Math.round((done / matches.length) * 100) : 0;
                  return (
                    <div key={label} className={`btc-tatami-mini ${pct === 100 ? "is-done" : "is-ongoing"}`}>
                      <div className="btc-mini-top">
                        <span className="btc-tatami-tag red">{label.toUpperCase()}</span>
                        <span className="btc-tatami-status">{live?.state || "Chờ cập nhật"}</span>
                      </div>
                      <strong className="btc-match-name">{live?.category || "Chưa có nội dung"}</strong>
                      {live ? (
                        <div className="btc-athletes-match">
                          <span className="aka">
                            🔴 AKA: {live.red} {typeof live.redScore === "number" ? `(${live.redScore}đ)` : ""}
                          </span>
                          <span className="ao">
                            🔵 AO: {live.blue} {typeof live.blueScore === "number" ? `(${live.blueScore}đ)` : ""}
                          </span>
                        </div>
                      ) : null}
                      <div className="btc-progress-bar">
                        <div className="btc-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="btc-progress-txt">
                        Hoàn thành {done}/{matches.length} trận ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: CLUB COMPETITION PROGRESS */}
      {activeTab === "club-progress" && (
        <div className="btc-tab-content">
          <div className="btc-section-card">
            <div className="btc-card-header">
              <div>
                <h3>TIẾN ĐỘ THI ĐẤU THEO CLB/ĐỘI</h3>
                <p>Mỗi nội dung có VĐV/đội của CLB được tính một lần. Khi chọn ngày hoặc buổi, bảng chỉ tính các nội dung đã xếp trong phạm vi đó.</p>
              </div>
              {clubCompetitionProgress.length > 0 && (
                <button
                  type="button"
                  className="btc-progress-toggle-all"
                  onClick={() => setExpandedClubProgress(
                    allClubProgressExpanded ? new Set() : new Set(clubCompetitionProgress.map((row) => row.club)),
                  )}
                >
                  {allClubProgressExpanded ? "Thu gọn tất cả" : "Mở tất cả"}
                </button>
              )}
            </div>
            <div className="btc-progress-filters" aria-label="Lọc tiến độ CLB và đội">
              <label>
                <span>Ngày thi</span>
                <select
                  value={clubProgressDate}
                  onChange={(event) => {
                    setClubProgressDate(event.target.value);
                    setClubProgressSession("");
                    setClubProgressCategory("");
                  }}
                >
                  <option value="">Tất cả ngày</option>
                  {clubProgressDates.map((date) => <option key={date} value={date}>{formatClubProgressDate(date)}</option>)}
                </select>
              </label>
              <label>
                <span>Buổi thi</span>
                <select
                  value={clubProgressSession}
                  onChange={(event) => {
                    setClubProgressSession(event.target.value as "" | ClubProgressSession);
                    setClubProgressCategory("");
                  }}
                >
                  <option value="">Tất cả buổi</option>
                  {clubProgressSessions.map((session) => <option key={session} value={session}>{getClubProgressSessionLabel(session)}</option>)}
                </select>
              </label>
              <label>
                <span>Nội dung chưa đánh</span>
                <select value={clubProgressCategory} onChange={(event) => setClubProgressCategory(event.target.value)}>
                  <option value="">Tất cả nội dung còn thi</option>
                  {clubProgressPendingCategories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>
            </div>
            {clubCompetitionProgress.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>Không có nội dung còn thi phù hợp với bộ lọc đang chọn.</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-content-table admin-responsive-table btc-club-progress-table">
                  <thead>
                    <tr>
                      <th>TT</th>
                      <th>Đơn vị / CLB</th>
                      <th>Tham gia</th>
                      <th>Đã xong</th>
                      <th>Còn thi</th>
                      <th>Nội dung chưa đánh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clubCompetitionProgress.map((row, index) => {
                      const expanded = expandedClubProgress.has(row.club);
                      return (
                        <Fragment key={row.club}>
                          <tr>
                            <td data-label="TT">{index + 1}</td>
                            <td data-label="Đơn vị / CLB"><strong>{row.club}</strong></td>
                            <td data-label="Tham gia" className="btc-number-cell">{count.format(row.total)}</td>
                            <td data-label="Đã xong" className="btc-number-cell">{count.format(row.completed)}</td>
                            <td data-label="Còn thi" className="btc-number-cell"><strong>{count.format(row.pending)}</strong></td>
                            <td data-label="Nội dung chưa đánh">
                              {row.pending > 0 ? (
                                <button
                                  type="button"
                                  className="btc-progress-toggle"
                                  aria-expanded={expanded}
                                  onClick={() => setExpandedClubProgress((current) => {
                                    const next = new Set(current);
                                    if (next.has(row.club)) next.delete(row.club);
                                    else next.add(row.club);
                                    return next;
                                  })}
                                >
                                  {expanded ? "Thu gọn" : `Mở ${count.format(row.pending)} nội dung`}
                                </button>
                              ) : "Đã hoàn tất"}
                            </td>
                          </tr>
                          {expanded && row.pendingNames.map((category, categoryIndex) => (
                            <tr key={`${row.club}-${category}`} className="btc-club-progress-detail">
                              <td data-label="TT">{categoryIndex + 1}</td>
                              <td colSpan={5} data-label="Nội dung chưa đánh">{category}</td>
                            </tr>
                          ))}
                        </Fragment>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th colSpan={2}>Tổng cộng</th>
                      <th className="btc-number-cell">{count.format(clubProgressTotals.total)}</th>
                      <th className="btc-number-cell">{count.format(clubProgressTotals.completed)}</th>
                      <th className="btc-number-cell">{count.format(clubProgressTotals.pending)}</th>
                      <th aria-label="Không áp dụng">—</th>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "gcn" && (
        <div className="btc-tab-content">
          <div className="btc-section-card" style={{ padding: 20 }}>
            <div className="btc-card-header" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <div style={{ flex: 1, minWidth: 240 }}>
                <h3 style={{ margin: 0, fontSize: 18, color: "#0f172a" }}>📜 Nhận &amp; In Giấy Chứng Nhận (.docx) — {activeEventName}</h3>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
                  Tự động nhận file .docx từ K-SPORT Desktop mỗi 5 giây và đồng bộ trạng thái <strong>Đã in / Chưa in</strong> giữa các máy BTC.
                  {gcnLastUpdated ? ` (Cập nhật lúc ${gcnLastUpdated})` : ""}
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  disabled={gcnPendingCount === 0}
                  onClick={handleDownloadAllPendingGcn}
                  style={{
                    background: gcnPendingCount === 0 ? "#94a3b8" : "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 14px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: gcnPendingCount === 0 ? "not-allowed" : "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  ⬇ Tải tất cả chưa in ({gcnPendingCount})
                </button>
                <button
                  type="button"
                  onClick={() => void fetchGcnDocs(activeEventName, true)}
                  style={{
                    background: "#ffffff",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    borderRadius: 8,
                    padding: "8px 14px",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  ↻ Làm mới
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[
                  { key: "all", label: "Tất cả", countVal: gcnDocs.length },
                  { key: "pending", label: "Chưa in", countVal: gcnPendingCount },
                  { key: "printed", label: "Đã in", countVal: gcnDocs.length - gcnPendingCount },
                ].map((tabItem) => {
                  const isActive = gcnFilter === tabItem.key;
                  return (
                    <button
                      key={tabItem.key}
                      type="button"
                      onClick={() => setGcnFilter(tabItem.key as "all" | "pending" | "printed")}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "7px 13px",
                        borderRadius: 10,
                        border: `1px solid ${isActive ? "#3b82f6" : "#e2e8f0"}`,
                        background: isActive ? "#eff6ff" : "#ffffff",
                        color: isActive ? "#1d4ed8" : "#475569",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <span>{tabItem.label}</span>
                      <span
                        style={{
                          padding: "1px 7px",
                          borderRadius: 999,
                          fontSize: 11,
                          background: isActive ? "#dbeafe" : "#f1f5f9",
                          color: isActive ? "#1d4ed8" : "#334155",
                        }}
                      >
                        {tabItem.countVal}
                      </span>
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                placeholder="🔍 Tìm tên nội dung..."
                value={gcnSearch}
                onChange={(e) => setGcnSearch(e.target.value)}
                style={{
                  minWidth: 240,
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#ffffff",
                }}
              />
            </div>

            {gcnError && (
              <div style={{ padding: "10px 14px", borderRadius: 8, background: "#fef2f2", color: "#b91c1c", marginBottom: 12, fontSize: 13 }}>
                ⚠️ {gcnError}
              </div>
            )}

            {gcnLoading && gcnDocs.length === 0 ? (
              <div className="btc-empty-state">Đang tải danh sách file GCN...</div>
            ) : gcnFilteredDocs.length === 0 ? (
              <div className="btc-empty-state">
                Chưa có file GCN nào cho giải này. Trang sẽ tự cập nhật khi có nội dung mới hoàn thành trên K-SPORT Desktop.
              </div>
            ) : (
              <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 12, background: "#ffffff" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", minWidth: 780 }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ width: 46, padding: "10px 12px", textAlign: "left", fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>TT</th>
                      <th style={{ width: 112, padding: "10px 12px", textAlign: "left", fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>Trạng thái</th>
                      <th style={{ padding: "10px 12px", textAlign: "left", fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>Nội dung thi đấu</th>
                      <th style={{ width: 82, padding: "10px 12px", textAlign: "left", fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>Số giấy</th>
                      <th style={{ width: 72, padding: "10px 12px", textAlign: "left", fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>Giờ</th>
                      <th style={{ width: 256, padding: "10px 12px", textAlign: "left", fontSize: 11, color: "#64748b", textTransform: "uppercase" }}>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gcnFilteredDocs.map((doc, idx) => {
                      const timeStr = new Date(doc.updatedAt).toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                      return (
                        <tr
                          key={doc.id}
                          style={{
                            borderBottom: "1px solid #f1f5f9",
                            background: doc.printed ? "#fafafa" : "#ffffff",
                            opacity: doc.printed ? 0.72 : 1,
                          }}
                        >
                          <td style={{ padding: "10px 12px", fontSize: 13 }}>{idx + 1}</td>
                          <td style={{ padding: "10px 12px" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "3px 9px",
                                borderRadius: 999,
                                fontSize: 12,
                                fontWeight: 600,
                                whiteSpace: "nowrap",
                                background: doc.printed ? "#dcfce7" : "#fef3c7",
                                color: doc.printed ? "#15803d" : "#b45309",
                                border: `1px solid ${doc.printed ? "#bbf7d0" : "#fde68a"}`,
                              }}
                            >
                              {doc.printed ? "✓ Đã in" : "◷ Chưa in"}
                            </span>
                          </td>
                          <td style={{ padding: "10px 12px", overflow: "hidden" }}>
                            <div
                              title={doc.categoryName || doc.filename}
                              style={{
                                fontWeight: 600,
                                fontSize: 13,
                                color: doc.printed ? "#64748b" : "#0f172a",
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {doc.categoryName || doc.filename}
                            </div>
                            <div
                              title={doc.filename}
                              style={{
                                fontSize: 11,
                                color: "#94a3b8",
                                marginTop: 2,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                              }}
                            >
                              {doc.filename}
                            </div>
                          </td>
                          <td style={{ padding: "10px 12px", fontSize: 13, whiteSpace: "nowrap" }}>
                            <strong>{doc.rowCount}</strong> giấy
                          </td>
                          <td style={{ padding: "10px 12px", fontSize: 13, whiteSpace: "nowrap" }}>{timeStr}</td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ display: "flex", gap: 6, flexWrap: "nowrap" }}>
                              <button
                                type="button"
                                onClick={() => handleDownloadGcnDoc(doc.id, true)}
                                style={{
                                  padding: "5px 9px",
                                  fontSize: 12,
                                  fontWeight: 600,
                                  borderRadius: 6,
                                  border: "none",
                                  background: "#2563eb",
                                  color: "#ffffff",
                                  cursor: "pointer",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                ⬇ Tải &amp; Đã in
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadGcnDoc(doc.id, false)}
                                style={{
                                  padding: "5px 9px",
                                  fontSize: 12,
                                  fontWeight: 600,
                                  borderRadius: 6,
                                  border: "1px solid #cbd5e1",
                                  background: "#ffffff",
                                  color: "#334155",
                                  cursor: "pointer",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                ⬇ Tải
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleGcnPrinted(doc.id, !doc.printed)}
                                style={{
                                  padding: "5px 9px",
                                  fontSize: 12,
                                  fontWeight: 600,
                                  borderRadius: 6,
                                  border: doc.printed ? "1px solid #cbd5e1" : "none",
                                  background: doc.printed ? "#ffffff" : "#16a34a",
                                  color: doc.printed ? "#334155" : "#ffffff",
                                  cursor: "pointer",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {doc.printed ? "↺ Chưa in" : "✓ Đã in"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

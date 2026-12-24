import { NextRequest, NextResponse } from "next/server";

const VPS_DOWNLOAD_BASE = (process.env.KSPORT_ADMIN_API_URL || "https://api.k-sport.net").replace(/\/$/, "");

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawOs = (searchParams.get("os") || "windows").toLowerCase();
  const os = ["windows", "mac", "linux"].includes(rawOs) ? rawOs : "windows";
  return NextResponse.redirect(`${VPS_DOWNLOAD_BASE}/api/download?os=${os}`, 307);
}

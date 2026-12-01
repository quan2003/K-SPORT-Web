import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_TOKEN_COOKIE, USER_SESSION_COOKIE, getPublicSession } from "@/lib/auth";
import { getAdminApiBase } from "@/lib/admin-api";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const session = await getPublicSession();
  if (!session || (session.role !== "btc" && session.role !== "admin")) {
    return NextResponse.json({ error: "Bạn không có quyền cập nhật lệ phí." }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const eventSlug = typeof body.eventSlug === "string" ? body.eventSlug.trim() : "";
  const club = typeof body.club === "string" ? body.club.trim() : "";
  if (!eventSlug || !club || typeof body.isPaid !== "boolean") {
    return NextResponse.json({ error: "Dữ liệu tình trạng lệ phí không hợp lệ." }, { status: 400 });
  }
  const cookieStore = await cookies();
  const signedCookies = [USER_SESSION_COOKIE, ADMIN_TOKEN_COOKIE]
    .map((name) => {
      const value = cookieStore.get(name)?.value;
      return value ? `${name}=${value}` : "";
    })
    .filter(Boolean)
    .join("; ");
  if (!signedCookies) {
    return NextResponse.json({ error: "Phiên đăng nhập không hợp lệ." }, { status: 401 });
  }

  try {
    const response = await fetch(`${getAdminApiBase()}/api/public/events/${encodeURIComponent(eventSlug)}/fees/payment`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-KSport-Web-Session": signedCookies,
      },
      body: JSON.stringify({ club, isPaid: body.isPaid }),
      cache: "no-store",
      signal: AbortSignal.timeout(6_000),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return NextResponse.json({ error: payload.message || "Không thể cập nhật trạng thái lệ phí." }, { status: response.status });
    }
    return NextResponse.json({ success: true, isPaid: Boolean(payload.isPaid) });
  } catch {
    return NextResponse.json({ error: "Không thể kết nối API đồng bộ lệ phí." }, { status: 502 });
  }
}

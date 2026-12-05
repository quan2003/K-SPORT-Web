import { NextResponse } from "next/server";
import { getPublicSession } from "@/lib/auth";
import { getEvents, getOrganizerMedalTally } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const session = await getPublicSession();
  if (!session || (session.role !== "btc" && session.role !== "admin")) {
    return NextResponse.json({ error: "Bạn không có quyền xem bảng huy chương." }, { status: 403 });
  }

  const { slug } = await params;
  let shouldRestrictToSlug = false;
  if (session.role === "btc" && session.tournamentId) {
    // Desktop can send an internal tournament ID while the public site uses a
    // slug. Restrict only after resolving that assignment to a public event.
    const assignment = session.tournamentId.trim().toLowerCase();
    const assignedEvent = (await getEvents()).find((event) =>
      event.slug.trim().toLowerCase() === assignment ||
      event.name.trim().toLowerCase() === assignment,
    );
    shouldRestrictToSlug = Boolean(assignedEvent && assignedEvent.slug !== slug);
  }
  if (shouldRestrictToSlug) {
    return NextResponse.json({ error: "Tài khoản BTC chỉ được xem giải được phân công." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const gender = searchParams.get("gender");
  const tally = await getOrganizerMedalTally(slug, {
    ...(type === "kata" || type === "kumite" ? { type } : {}),
    ...(gender === "male" || gender === "female" ? { gender } : {}),
  });

  if (!tally) {
    return NextResponse.json(
      { error: "Desktop chưa đồng bộ bảng tổng sắp huy chương cho giải này." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ...tally, fetchedAt: new Date().toISOString() }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

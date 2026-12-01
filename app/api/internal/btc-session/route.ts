import { NextResponse } from "next/server";
import { getPublicSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Narrow identity assertion for the license API. It deliberately returns no
 * profile or contact data; the API only needs the role and tournament scope
 * to authorize a fee-payment update made from the BTC portal.
 */
export async function GET() {
  const session = await getPublicSession();
  if (!session || (session.role !== "btc" && session.role !== "admin")) {
    return NextResponse.json({ authorized: false }, { status: 401 });
  }

  return NextResponse.json({
    authorized: true,
    role: session.role,
    tournamentId: session.tournamentId || null,
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}

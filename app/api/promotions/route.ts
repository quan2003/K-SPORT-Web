import { NextResponse } from "next/server";
import { getActivePromotion } from "@/lib/promotions";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ promotion: getActivePromotion() });
}


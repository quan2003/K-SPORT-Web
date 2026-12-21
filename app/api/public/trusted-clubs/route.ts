import { NextResponse } from "next/server";
import { getTrustedClubsConfig } from "@/lib/trusted-clubs";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = await getTrustedClubsConfig();
  const activeItems = config.items.filter((item) => item.isActive).sort((a, b) => a.order - b.order);
  return NextResponse.json({
    showOnHome: config.showOnHome,
    heading: config.heading,
    subheading: config.subheading,
    items: activeItems,
  });
}


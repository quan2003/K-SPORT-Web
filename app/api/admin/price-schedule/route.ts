import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_TOKEN_COOKIE } from "@/lib/admin-api";
import { getPublicSession } from "@/lib/auth";
import { getPriceSchedule, savePriceSchedule } from "@/lib/price-schedule";
import type { PriceScheduleConfig } from "@/lib/price-schedule-presets";

export const dynamic = "force-dynamic";

async function isAuthorizedAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_TOKEN_COOKIE)?.value;
  if (token) return true;
  return (await getPublicSession())?.role === "admin";
}

export async function GET() {
  if (!(await isAuthorizedAdmin())) {
    return NextResponse.json({ message: "Phiên quản trị hết hạn." }, { status: 401 });
  }
  return NextResponse.json({ schedule: getPriceSchedule() });
}

export async function PUT(request: Request) {
  if (!(await isAuthorizedAdmin())) {
    return NextResponse.json({ message: "Chỉ quản trị viên mới được chỉnh giá chuẩn." }, { status: 401 });
  }
  try {
    const body = (await request.json()) as Partial<PriceScheduleConfig>;
    if (body.enabled && !body.effectiveDate) {
      return NextResponse.json({ message: "Vui lòng nhập ngày bắt đầu áp dụng giá chuẩn (dd/mm/yyyy)." }, { status: 400 });
    }
    const schedule = savePriceSchedule(body);
    revalidatePath("/coming-soon");
    return NextResponse.json({ success: true, schedule, message: "Đã lưu lịch giá ra mắt / giá chuẩn." });
  } catch {
    return NextResponse.json({ message: "Không thể lưu lịch giá." }, { status: 400 });
  }
}


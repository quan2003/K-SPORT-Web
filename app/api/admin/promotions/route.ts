import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_TOKEN_COOKIE } from "@/lib/admin-api";
import { getPublicSession } from "@/lib/auth";
import {
  getPromotionConfig,
  savePromotionConfig,
  type SeasonalPromotionConfig,
} from "@/lib/promotions";

export const dynamic = "force-dynamic";

async function isAuthorizedAdmin(): Promise<boolean> {
  const token = (await cookies()).get(ADMIN_TOKEN_COOKIE)?.value;
  if (token) return true;
  const session = await getPublicSession();
  return session?.role === "admin";
}

export async function GET() {
  if (!(await isAuthorizedAdmin())) {
    return NextResponse.json({ message: "Phiên quản trị hết hạn." }, { status: 401 });
  }
  return NextResponse.json({ promotion: getPromotionConfig() });
}

export async function PUT(request: Request) {
  if (!(await isAuthorizedAdmin())) {
    return NextResponse.json({ message: "Chỉ quản trị viên mới được chỉnh cấu hình khuyến mãi." }, { status: 401 });
  }
  try {
    const body = (await request.json()) as Partial<SeasonalPromotionConfig>;
    const promotion = savePromotionConfig(body);
    revalidatePath("/coming-soon");
    return NextResponse.json({
      success: true,
      promotion,
      message: "Đã lưu cấu hình khuyến mãi theo dịp.",
    });
  } catch {
    return NextResponse.json({ message: "Không thể lưu cấu hình khuyến mãi." }, { status: 400 });
  }
}


import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_TOKEN_COOKIE } from "@/lib/admin-api";
import { getPublicSession } from "@/lib/auth";
import { getSiteModeConfig, saveSiteModeConfig, type SiteModeConfig } from "@/lib/site-mode";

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
  return NextResponse.json({ config: getSiteModeConfig() });
}

export async function PUT(request: Request) {
  if (!(await isAuthorizedAdmin())) {
    return NextResponse.json({ message: "Chỉ quản trị viên mới được thay đổi chế độ website." }, { status: 401 });
  }
  try {
    const body = (await request.json()) as Partial<SiteModeConfig>;
    const config = saveSiteModeConfig(body);
    revalidatePath("/");
    revalidatePath("/maintenance");
    revalidatePath("/coming-soon");
    return NextResponse.json({
      success: true,
      config,
      message: "Đã cập nhật trạng thái hiển thị website.",
    });
  } catch {
    return NextResponse.json({ message: "Không thể lưu trạng thái website." }, { status: 400 });
  }
}


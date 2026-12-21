import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_TOKEN_COOKIE } from "@/lib/admin-api";
import {
  addTrustedClub,
  getTrustedClubsConfig,
  saveTrustedClubsConfig,
  type TrustedClubItem,
} from "@/lib/trusted-clubs";

export async function GET() {
  const token = (await cookies()).get(ADMIN_TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: "Phiên đăng nhập hết hạn" }, { status: 401 });
  }

  const config = await getTrustedClubsConfig();
  return NextResponse.json(config);
}

export async function PATCH(request: Request) {
  const token = (await cookies()).get(ADMIN_TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: "Phiên đăng nhập hết hạn" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      showOnHome?: boolean;
      heading?: string;
      subheading?: string;
    };

    const updated = await saveTrustedClubsConfig({
      showOnHome: body.showOnHome,
      heading: body.heading,
      subheading: body.subheading,
    });

    revalidatePath("/");
    return NextResponse.json({ ...updated, message: "Đã cập nhật cấu hình hiển thị trang chủ" });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Lỗi xử lý" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const token = (await cookies()).get(ADMIN_TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: "Phiên đăng nhập hết hạn" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<TrustedClubItem>;
    if (!body.name?.trim()) {
      return NextResponse.json({ message: "Vui lòng nhập tên CLB / Võ đường" }, { status: 400 });
    }

    const item = await addTrustedClub(body);
    revalidatePath("/");

    return NextResponse.json({ item, message: "Thêm CLB / Võ đường thành công" }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Lỗi xử lý" }, { status: 500 });
  }
}


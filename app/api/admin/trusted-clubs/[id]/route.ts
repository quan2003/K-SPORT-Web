import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { ADMIN_TOKEN_COOKIE } from "@/lib/admin-api";
import { deleteTrustedClub, updateTrustedClub, type TrustedClubItem } from "@/lib/trusted-clubs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(ADMIN_TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: "Phiên đăng nhập hết hạn" }, { status: 401 });
  }

  const { id } = await params;
  try {
    const updates = (await request.json()) as Partial<TrustedClubItem>;
    const updated = await updateTrustedClub(id, updates);
    if (!updated) {
      return NextResponse.json({ message: "Không tìm thấy CLB / Võ đường" }, { status: 404 });
    }

    revalidatePath("/");
    return NextResponse.json({ item: updated, message: "Cập nhật thành công" });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Lỗi xử lý" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const token = (await cookies()).get(ADMIN_TOKEN_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: "Phiên đăng nhập hết hạn" }, { status: 401 });
  }

  const { id } = await params;
  const deleted = await deleteTrustedClub(id);
  if (!deleted) {
    return NextResponse.json({ message: "Không tìm thấy CLB / Võ đường để xóa" }, { status: 404 });
  }

  revalidatePath("/");
  return NextResponse.json({ success: true, message: "Đã xóa CLB / Võ đường" });
}


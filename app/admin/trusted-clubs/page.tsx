import type { Metadata } from "next";
import { AdminTrustedClubsManager } from "@/components/admin-trusted-clubs-manager";

export const metadata: Metadata = {
  title: "CLB & Võ đường tin dùng · K-SPORT Admin",
  description: "Cấu hình hiển thị danh sách CLB, Võ đường, Liên đoàn tin tưởng sử dụng K-SPORT trên Trang chủ",
};

export default function AdminTrustedClubsPage() {
  return (
    <>
      <div className="admin-title">
        <h1>CLB &amp; Võ Đường Tin Dùng K-SPORT</h1>
        <p>Quản lý danh sách câu lạc bộ, võ đường, đơn vị hiển thị trên Trang chủ và cấu hình tiêu đề mục.</p>
      </div>
      <AdminTrustedClubsManager />
    </>
  );
}


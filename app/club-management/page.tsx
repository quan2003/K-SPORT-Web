import type { Metadata } from "next";
import Link from "next/link";
import { InternalLayout } from "@/components/portal-ui";
import { HomeCta } from "@/components/home/home-cta";

const CLUB_APP_URL = (process.env.NEXT_PUBLIC_CLUB_APP_URL || "https://clb.k-sport.net").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "Quản Lý CLB, Học Phí & Cổng Phụ Huynh | K-SPORT",
  description:
    "Nền tảng số hóa Câu lạc bộ & Võ đường Karate: Quản lý võ sinh, điểm danh lớp học, thu học phí VietQR, thi thăng đai và Cổng Phụ Huynh trực tuyến.",
};

const CLUB_MODULES = [
  {
    badge: "HỒ SƠ VÕ SINH & ĐIỂM DANH",
    title: "Quản Lý Võ Sinh, Lớp Học & Chuyên Cần",
    desc: "Lưu trữ tập trung hồ sơ võ sinh, cấp đai hiện tại, lịch tập theo ca và điểm danh nhanh ngay trên điện thoại tại võ đường.",
    bullets: [
      "Phân lớp theo cơ sở, khung giờ và HLV phụ trách riêng",
      "Điểm danh nhanh theo buổi tập, tự động cộng số buổi tích lũy",
      "Xuất danh sách VĐV chuẩn để đăng ký giải đấu K-SPORT",
    ],
  },
  {
    badge: "HỌC PHÍ & VIETQR",
    title: "Quản Lý Học Phí Tự Động & Nhắc Phí",
    desc: "Theo dõi công nợ học phí theo tháng, sinh mã thanh toán VietQR riêng cho từng võ sinh và ghi nhận đối soát minh bạch.",
    bullets: [
      "Tự động tính học phí theo kỳ và trạng thái đã đóng / chưa đóng",
      "Hỗ trợ mã VietQR chuyển khoản nhanh, hạn chế sai sót",
      "Nhắc lịch đóng học phí & báo vắng buổi học qua Zalo / SMS",
    ],
  },
  {
    badge: "CỔNG PHỤ HUYNH",
    title: "Cổng Phụ Huynh Trực Tuyến Không Cần Cài App",
    desc: "Mỗi võ sinh có một đường link riêng cho phụ huynh xem chuyên cần, học phí, cấp đai và thông báo từ võ đường ngay trên trình duyệt di động.",
    bullets: [
      "Phụ huynh mở link xem ngay, không cần tải ứng dụng hay nhớ mật khẩu",
      "Hiển thị rõ lịch sử điểm danh, số buổi đã tập và cấp đai hiện tại",
      "Xem hóa đơn học phí và quét mã VietQR đóng phí trực tiếp",
    ],
  },
  {
    badge: "THI THĂNG ĐAI",
    title: "Tổ Chức Kỳ Thi Lên Đai Định Kỳ",
    desc: "Lọc tự động võ sinh đủ số buổi dự thi lên đai, chấm điểm thực hành và cập nhật cấp đai mới đồng bộ vào hồ sơ.",
    bullets: [
      "Kiểm tra điều kiện số buổi tích lũy trước kỳ thi",
      "Quản lý danh sách thí sinh theo từng cấp đai mục tiêu",
      "Lưu giữ lịch sử thăng đai xuyên suốt quá trình tập luyện",
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "Bước 01",
    title: "Đăng nhập tại clb.k-sport.net",
    desc: "Truy cập ứng dụng Quản lý CLB K-SPORT bằng tài khoản Chủ CLB hoặc HLV được cấp.",
  },
  {
    step: "Bước 02",
    title: "Thiết lập lớp & võ sinh",
    desc: "Tạo lớp học, thêm danh sách võ sinh và thiết lập mức học phí hàng tháng cho từng nhóm.",
  },
  {
    step: "Bước 03",
    title: "Điểm danh & thu học phí",
    desc: "HLV điểm danh trên lớp, hệ thống tự động cập nhật chuyên cần và tạo mã VietQR thu học phí.",
  },
  {
    step: "Bước 04",
    title: "Gửi link Cổng Phụ Huynh",
    desc: "Chia sẻ link theo dõi riêng cho phụ huynh và đồng bộ VĐV đi thi đấu trên cổng K-SPORT.",
  },
];

export default function ClubManagementPage() {
  return (
    <InternalLayout>
      <section className="ks-events-hero-section">
        <div className="ks-section-container">
          <div className="ks-events-hero-content">
            <span className="ks-eyebrow-tag">QUẢN LÝ CÂU LẠC BỘ · HỌC PHÍ · CỔNG PHỤ HUYNH</span>
            <h1 className="ks-events-hero-title">Ứng Dụng Quản Lý Võ Đường K-SPORT</h1>
            <p className="ks-events-hero-sub">
              Một hệ sinh thái thống nhất cho Chủ CLB, Huấn luyện viên và Phụ huynh: điểm danh lớp tập, quản lý học phí VietQR, tổ chức thi thăng đai và theo dõi trực tuyến tại clb.k-sport.net.
            </p>
            <div className="ks-hero-download-actions">
              <a
                href={`${CLUB_APP_URL}/login`}
                target="_blank"
                rel="noopener noreferrer"
                className="ks-btn ks-btn-primary"
              >
                Dùng Thử / Đăng Nhập Ứng Dụng CLB
              </a>
              <Link href="/pricing#club-pricing" className="ks-btn ks-btn-outline-white">
                Xem Bảng Giá Gói CLB
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="ks-subpage-section">
        <div className="ks-section-container">
          <div className="ks-subpage-head">
            <span className="ks-why-eyebrow">4 PHÂN HỆ CỐT LÕI</span>
            <h2>Đầy Đủ Công Cụ Cho Võ Đường &amp; Cổng Phụ Huynh</h2>
          </div>

          <div className="ks-club-modules-grid">
            {CLUB_MODULES.map((mod) => (
              <article key={mod.title} className="ks-club-module-card">
                <span className="ks-club-mod-badge">{mod.badge}</span>
                <h3>{mod.title}</h3>
                <p>{mod.desc}</p>
                <ul>
                  {mod.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ks-subpage-section is-muted">
        <div className="ks-section-container">
          <div className="ks-subpage-head">
            <span className="ks-why-eyebrow">QUY TRÌNH VẬN HÀNH</span>
            <h2>Bắt Đầu Số Hóa Võ Đường Chỉ Trong 4 Bước</h2>
          </div>

          <div className="ks-why-pillars">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="ks-why-pillar-card">
                <span className="ks-why-num">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="ks-why-cta-bar">
            <a
              href={`${CLUB_APP_URL}/login`}
              target="_blank"
              rel="noopener noreferrer"
              className="ks-btn ks-btn-primary"
            >
              Mở Ứng Dụng Quản Lý CLB (clb.k-sport.net)
            </a>
            <Link href="/contact" className="ks-btn ks-btn-outline-dark">
              Đăng Ký Tư Vấn &amp; Cấp Tài Khoản
            </Link>
          </div>
        </div>
      </section>

      <HomeCta />
    </InternalLayout>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { InternalLayout } from "@/components/portal-ui";
import { HomeCta } from "@/components/home/home-cta";

export const metadata: Metadata = {
  title: "Module Quản Lý CLB & Võ Đường Karate | K-SPORT",
  description:
    "Giải pháp số hóa toàn diện cho Câu lạc bộ và Võ đường Karate: Quản lý võ sinh, điểm danh lớp học, thu học phí, tổ chức thi thăng đai và đăng ký giải đấu.",
};

const CLUB_MODULES = [
  {
    badge: "HỒ SƠ VÕ SINH",
    title: "Quản Lý Võ Sinh & Lịch Sử Cấp Đai",
    desc: "Lưu trữ tập trung thông tin võ sinh, phụ huynh, ảnh thẻ, cấp đai hiện tại, ngày nhập môn và lịch sử thi đấu tại các giải.",
    bullets: [
      "Phân nhóm theo cơ sở, lớp học và trình độ đai",
      "Theo dõi thâm niên tập luyện và điều kiện dự thi lên đai",
      "Xuất danh sách chuẩn để nộp đăng ký giải chỉ với 1 click",
    ],
  },
  {
    badge: "ĐIỂM DANH & LỊCH TẬP",
    title: "Điểm Danh Nhanh & Theo Dõi Chuyên Cần",
    desc: "HLV điểm danh ngay trên điện thoại hoặc máy tính bảng tại phòng tập, tự động thống kê tỷ lệ chuyên cần của từng võ sinh hàng tháng.",
    bullets: [
      "Điểm danh theo ca tập, điểm tập hoặc quét mã thẻ võ sinh",
      "Báo cáo chuyên cần gửi phụ huynh minh bạch",
      "Quản lý lịch dạy của trợ giảng và huấn luyện viên",
    ],
  },
  {
    badge: "HỌC PHÍ & TÀI CHÍNH",
    title: "Quản Lý Học Phí, Đồng Phục & Doanh Thu",
    desc: "Theo dõi công nợ học phí theo tháng/quý, ghi nhận thanh toán tiền mặt hoặc chuyển khoản VietQR, hạn chế thất thoát và quên thu.",
    bullets: [
      "Nhắc lịch đóng học phí tự động theo chu kỳ",
      "Quản lý thu chi võ phục, dụng cụ bảo hộ và lệ phí thi đai",
      "Báo cáo doanh thu theo từng cơ sở võ đường trực quan",
    ],
  },
  {
    badge: "THI THĂNG ĐAI & GIẢI NỘI BỘ",
    title: "Tổ Chức Kỳ Thi Lên Đai & Giải Giao Hữu",
    desc: "Chủ động tổ chức kỳ thi nâng đai định kỳ hoặc giải đấu nội bộ CLB ngay trên nền tảng K-SPORT với phiếu điểm chuẩn hóa.",
    bullets: [
      "Lập danh sách thí sinh dự thi theo từng cấp đai",
      "Chấm điểm Kata / Kihon / Kumite và in giấy chứng nhận",
      "Cập nhật cấp đai mới tự động vào hồ sơ võ sinh sau kỳ thi",
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "Bước 01",
    title: "Khởi tạo CLB / Võ đường",
    desc: "Thiết lập tên võ đường, các cơ sở tập luyện, khung giờ lớp học và mức học phí chuẩn.",
  },
  {
    step: "Bước 02",
    title: "Nhập danh sách võ sinh",
    desc: "Import nhanh từ file Excel hiện có hoặc thêm mới từng võ sinh kèm thông tin phụ huynh.",
  },
  {
    step: "Bước 03",
    title: "Vận hành hàng ngày",
    desc: "HLV điểm danh lớp, theo dõi học phí và cập nhật kết quả các kỳ thi thăng đai định kỳ.",
  },
  {
    step: "Bước 04",
    title: "Đồng bộ đi thi đấu giải",
    desc: "Chọn võ sinh đủ điều kiện và đẩy thẳng danh sách sang các giải đấu trên hệ thống K-SPORT.",
  },
];

export default function ClubManagementPage() {
  return (
    <InternalLayout>
      <section className="ks-events-hero-section">
        <div className="ks-section-container">
          <div className="ks-events-hero-content">
            <span className="ks-eyebrow-tag">MODULE QUẢN LÝ CÂU LẠC BỘ &amp; VÕ ĐƯỜNG</span>
            <h1 className="ks-events-hero-title">Quản Lý Võ Đường Chuyên Nghiệp Với K-SPORT</h1>
            <p className="ks-events-hero-sub">
              Số hóa toàn bộ hoạt động của CLB / Võ đường Karate: quản lý võ sinh, điểm danh, học phí, kỳ thi thăng đai và liên thông đăng ký giải đấu toàn quốc.
            </p>
            <div className="ks-hero-download-actions">
              <Link href="/pricing#club-pricing" className="ks-btn ks-btn-primary">
                Xem Bảng Giá Gói CLB
              </Link>
              <Link href="/contact" className="ks-btn ks-btn-outline-white">
                Đăng Ký Dùng Thử Miễn Phí
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="ks-subpage-section">
        <div className="ks-section-container">
          <div className="ks-subpage-head">
            <span className="ks-why-eyebrow">4 PHÂN HỆ CHỨC NĂNG</span>
            <h2>Đầy Đủ Công Cụ Cho Chủ CLB &amp; Huấn Luyện Viên</h2>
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
            <span className="ks-why-eyebrow">QUY TRÌNH ÁP DỤNG</span>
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
            <Link href="/pricing#club-pricing" className="ks-btn ks-btn-primary">
              Xem Bảng Giá Gói Quản Lý CLB
            </Link>
            <Link href="/why-ksport" className="ks-btn ks-btn-outline-dark">
              Tại Sao Chọn K-SPORT?
            </Link>
          </div>
        </div>
      </section>

      <HomeCta />
    </InternalLayout>
  );
}


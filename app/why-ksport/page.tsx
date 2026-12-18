import type { Metadata } from "next";
import Link from "next/link";
import { InternalLayout } from "@/components/portal-ui";
import { HomeCta } from "@/components/home/home-cta";

export const metadata: Metadata = {
  title: "Tại Sao Dùng K-SPORT? | Nền Tảng Karate Toàn Diện",
  description:
    "Khám phá lý do các Liên đoàn, Ban tổ chức giải đấu và hàng trăm CLB, Võ đường Karate tin tưởng lựa chọn hệ sinh thái K-SPORT.",
};

const COMPARISONS = [
  {
    criteria: "Tiếp nhận đăng ký đoàn & VĐV",
    manual: "Tổng hợp file Excel rời rạc, dễ sai tên, nhầm hạng cân/lứa tuổi và mất nhiều ngày rà soát.",
    ksport: "Đăng ký trực tuyến theo form chuẩn, tự động kiểm tra độ tuổi, hạng cân và xuất thẻ VĐV QR.",
  },
  {
    criteria: "Bốc thăm & Phân nhánh thi đấu",
    manual: "Xếp tay hoặc dùng phần mềm rời, dễ gặp lỗi cùng CLB đấu nhau ngay vòng đầu.",
    ksport: "Thuật toán WKF tự động tách đơn vị vòng đầu, hỗ trợ hạt giống và nhánh vớt Repechage.",
  },
  {
    criteria: "Điều hành bàn thư ký & Bảng điểm",
    manual: "Ghi giấy hoặc dùng phần mềm rời rạc, kết quả không cập nhật lên web công khai.",
    ksport: "Bảng điểm điện tử chuẩn WKF đồng bộ LED, cập nhật lịch thảm & kết quả thời gian thực.",
  },
  {
    criteria: "Quản lý CLB / Võ đường sau giải",
    manual: "Sổ sách giấy hoặc file riêng lẻ, không liên kết thành tích giải đấu vào hồ sơ võ sinh.",
    ksport: "Module Quản lý CLB đồng bộ võ sinh, điểm danh, học phí, thi lên đai và đăng ký giải 1 chạm.",
  },
];

const CORE_VALUES = [
  {
    code: "01",
    title: "Chuẩn Hóa Quy Trình WKF",
    desc: "Mọi quy tắc thi đấu Kata (bảng điểm, chia bảng, xếp hạng) và Kumite (tính điểm Yuko/Waza-ari/Ippon, Senshu, lỗi C1/C2) đều bám sát luật WKF mới nhất.",
  },
  {
    code: "02",
    title: "Tiết Kiệm 70% Nhân Sự & Thời Gian",
    desc: "Giảm tải tối đa công việc nhập liệu thủ công cho Ban Thư ký, giúp BTC tập trung vào chuyên môn và trải nghiệm giải đấu.",
  },
  {
    code: "03",
    title: "Trải Nghiệm Hiện Đại Cho Phụ Huynh & VĐV",
    desc: "Tra cứu lịch thi đấu theo từng thảm, xem kết quả trực tiếp và lưu giữ bảng thành tích cá nhân chuyên nghiệp trên cổng K-SPORT.",
  },
  {
    code: "04",
    title: "Hệ Sinh Thái Khép Kín & Mở Rộng Linh Hoạt",
    desc: "Từ giải nội bộ CLB 50 VĐV đến giải mở rộng, giải tỉnh/toàn quốc 1.000+ VĐV với nhiều thảm Tatami hoạt động song song.",
  },
];

export default function WhyKsportPage() {
  return (
    <InternalLayout>
      <section className="ks-events-hero-section">
        <div className="ks-section-container">
          <div className="ks-events-hero-content">
            <span className="ks-eyebrow-tag">GIÁ TRỊ CỐT LÕI CỦA HỆ SINH THÁI K-SPORT</span>
            <h1 className="ks-events-hero-title">Tại Sao Nên Chọn K-SPORT?</h1>
            <p className="ks-events-hero-sub">
              Được thiết kế chuyên biệt cho Karate Việt Nam — kết nối liền mạch giữa công tác quản lý võ đường hàng ngày và điều hành giải đấu chuyên nghiệp chuẩn WKF.
            </p>
            <div className="ks-hero-download-actions">
              <Link href="/pricing" className="ks-btn ks-btn-primary">
                Xem Bảng Giá Triển Khai
              </Link>
              <Link href="/club-management" className="ks-btn ks-btn-outline-white">
                Khám Phá Quản Lý CLB / Võ Đường
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="ks-subpage-section">
        <div className="ks-section-container">
          <div className="ks-subpage-head">
            <span className="ks-why-eyebrow">4 LỢI THẾ VƯỢT TRỘI</span>
            <h2>Giải Quyết Trọn Vẹn Bài Toán Của BTC &amp; Chủ CLB</h2>
          </div>

          <div className="ks-why-pillars">
            {CORE_VALUES.map((item) => (
              <article key={item.code} className="ks-why-pillar-card">
                <span className="ks-why-num">{item.code}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ks-subpage-section is-muted">
        <div className="ks-section-container">
          <div className="ks-subpage-head">
            <span className="ks-why-eyebrow">SO SÁNH HIỆU QUẢ</span>
            <h2>Phương Pháp Thủ Công vs. Hệ Thống K-SPORT</h2>
          </div>

          <div className="ks-compare-table-wrap">
            <table className="ks-compare-table">
              <thead>
                <tr>
                  <th>Tiêu chí vận hành</th>
                  <th>Cách làm thủ công (Excel / Giấy)</th>
                  <th>Hệ sinh thái K-SPORT</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISONS.map((row) => (
                  <tr key={row.criteria}>
                    <td>
                      <strong>{row.criteria}</strong>
                    </td>
                    <td className="is-manual">{row.manual}</td>
                    <td className="is-ksport">{row.ksport}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ks-why-cta-bar">
            <Link href="/software" className="ks-btn ks-btn-outline-dark">
              Xem Phần Mềm Điều Hành Giải
            </Link>
            <Link href="/contact" className="ks-btn ks-btn-primary">
              Đặt Lịch Demo Miễn Phí
            </Link>
          </div>
        </div>
      </section>

      <HomeCta />
    </InternalLayout>
  );
}


import Link from "next/link";

const WHY_PILLARS = [
  {
    num: "01",
    title: "Chuẩn Luật WKF & Giảm 70% Sai Sót",
    desc: "Thuật toán bốc thăm tránh trùng đơn vị, xếp nhánh Repechage, tính điểm Kata/Kumite và tổng sắp huy chương hoàn toàn tự động.",
  },
  {
    num: "02",
    title: "Liên Thông CLB → Giải Đấu",
    desc: "Dữ liệu võ sinh từ Module Quản lý CLB/Võ đường được đồng bộ thẳng lên cổng đăng ký giải chỉ với 1 lần bấm, không cần nhập tay lại Excel.",
  },
  {
    num: "03",
    title: "Minh Bạch Trực Tuyến Thời Gian Thực",
    desc: "Lịch thảm đấu, kết quả từng trận và bảng xếp hạng cập nhật tức thì lên cổng K-SPORT giúp HLV, phụ huynh và VĐV theo dõi mọi lúc.",
  },
  {
    num: "04",
    title: "Vận Hành Ổn Định & Hỗ Trợ Tại Sân",
    desc: "Phần mềm cài đặt nhẹ chạy mượt kể cả khi mạng yếu, kèm đội ngũ kỹ thuật K-SPORT đồng hành trực tiếp hoặc trực tuyến suốt giải.",
  },
];

const ROLE_BENEFITS = [
  {
    role: "Dành cho Ban Tổ Chức Giải",
    headline: "Tổ chức giải quy mô lớn nhẹ nhàng như giải nội bộ",
    points: [
      "Tiếp nhận đăng ký đoàn, kiểm duyệt hồ sơ & lệ phí tập trung",
      "Điều phối nhiều thảm Tatami song song, xuất bảng điểm LED không dây",
      "Xuất báo cáo, thẻ VĐV, giấy chứng nhận thành tích tự động",
    ],
    href: "/software",
    cta: "Xem Phần mềm Giải đấu",
  },
  {
    role: "Dành cho Chủ CLB / Võ Đường",
    headline: "Số hóa võ sinh, học phí & kỳ thi thăng đai",
    points: [
      "Quản lý hồ sơ võ sinh, lịch sử cấp đai và điểm danh buổi tập",
      "Theo dõi thu học phí hàng tháng, nhắc lịch đóng phí minh bạch",
      "Nộp danh sách VĐV đi thi đấu các giải toàn quốc chỉ trong 1 phút",
    ],
    href: "/club-management",
    cta: "Xem Module Quản lý CLB",
  },
  {
    role: "Dành cho Trọng Tài & VĐV",
    headline: "Tra cứu nhanh, ôn thi WKF chuẩn quốc tế",
    points: [
      "Ngân hàng đề thi Trọng tài Kata & Kumite chuẩn WKF cập nhật",
      "Thẻ VĐV điện tử tra cứu thảm đấu, giờ thi và đối thủ tức thì",
      "Lưu giữ lịch sử thành tích & bảng xếp hạng cá nhân chuyên nghiệp",
    ],
    href: "/wkf-exam",
    cta: "Trải nghiệm Thi Trọng tài",
  },
];

export function HomeWhyKsport() {
  return (
    <section className="ks-why-section" aria-labelledby="why-ksport-heading">
      <div className="ks-section-container">
        <div className="ks-why-head">
          <span className="ks-why-eyebrow">TẠI SAO CHỌN K-SPORT?</span>
          <h2 id="why-ksport-heading" className="ks-why-title">
            Nền Tảng Toàn Diện Cho Hệ Sinh Thái Karate Việt Nam
          </h2>
          <p className="ks-why-sub">
            Không chỉ là phần mềm điều hành bảng điểm giải đấu, K-SPORT kết nối trọn vẹn từ công tác quản lý võ đường hàng ngày đến sân đấu chuyên nghiệp.
          </p>
        </div>

        <div className="ks-why-pillars">
          {WHY_PILLARS.map((item) => (
            <div key={item.num} className="ks-why-pillar-card">
              <span className="ks-why-num">{item.num}</span>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="ks-why-roles">
          {ROLE_BENEFITS.map((group) => (
            <div key={group.role} className="ks-why-role-card">
              <span className="ks-why-role-tag">{group.role}</span>
              <h3>{group.headline}</h3>
              <ul>
                {group.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <Link href={group.href} className="ks-why-role-link">
                <span>{group.cta}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          ))}
        </div>

        <div className="ks-why-cta-bar">
          <Link href="/why-ksport" className="ks-btn ks-btn-outline-dark">
            Xem chi tiết: Tại sao dùng K-SPORT?
          </Link>
          <Link href="/pricing" className="ks-btn ks-btn-primary">
            Xem Bảng giá Phần mềm &amp; CLB
          </Link>
        </div>
      </div>
    </section>
  );
}


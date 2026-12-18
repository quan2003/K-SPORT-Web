import type { Metadata } from "next";
import Link from "next/link";
import { InternalLayout } from "@/components/portal-ui";
import { HomeCta } from "@/components/home/home-cta";
import { PricingEstimator } from "@/components/coming-soon/pricing-estimator";
import { formatVnd } from "@/lib/pricing-2027";
import { getCurrentPriceSchedule } from "@/lib/price-schedule";
import { markUpFee } from "@/lib/price-schedule-presets";
import { applySoftwareDiscountVnd, getActivePromotion } from "@/lib/promotions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bảng Giá Phần Mềm Giải Đấu & Quản Lý CLB | K-SPORT",
  description:
    "Bảng giá chính thức phần mềm điều hành giải đấu Karate K-SPORT (từ 1.500.000đ/giải) và Module Quản lý CLB / Võ đường.",
};

const TOURNAMENT_SCALES = [
  {
    name: "Dưới 150 VĐV",
    badge: "Giải CLB / Nội bộ",
    selfFee: 1_500_000,
    onsiteFee: 1_900_000,
    machinesSelf: 2,
    machinesOnsite: 3,
    desc: "Phù hợp giải giao hữu, giải nội bộ CLB hoặc võ đường quy mô nhỏ (tối đa 2–3 máy).",
    extraFeatures: [
      "Bốc thăm phân nhánh tự động chuẩn WKF",
      "Bảng điểm điện tử Kata & Kumite",
    ],
    highlighted: false,
  },
  {
    name: "150 – 350 VĐV",
    badge: "Phổ biến nhất",
    selfFee: 2_000_000,
    onsiteFee: 2_400_000,
    machinesSelf: 3,
    machinesOnsite: 4,
    desc: "Tối ưu cho giải cấp Tỉnh, Thành phố hoặc Giải các CLB mạnh quy mô vừa (tối đa 3–4 máy).",
    extraFeatures: [
      "Cổng đăng ký đoàn, thẻ VĐV QR & BXH huy chương",
      "Phần mềm từ ngày thi đấu thứ 2 không thu thêm phí",
    ],
    highlighted: true,
  },
  {
    name: "351 – 499 VĐV",
    badge: "Quy mô lớn",
    selfFee: 2_500_000,
    onsiteFee: 2_900_000,
    machinesSelf: 4,
    machinesOnsite: 5,
    desc: "Dành cho giải mở rộng liên tỉnh hoặc giải có nhiều nội dung & thảm đấu song song.",
    extraFeatures: [
      "Đồng bộ bảng điểm LED & lịch thảm trực tuyến",
      "Từ 500 VĐV trở lên: tính 5.000đ / VĐV thực tế",
    ],
    highlighted: false,
  },
];

const CLUB_PLANS = [
  {
    name: "CLB Khởi Đầu",
    badge: "Dưới 80 võ sinh",
    price: "Liên hệ",
    unit: "theo cơ sở",
    desc: "Phù hợp cho 1 điểm tập muốn số hóa danh sách võ sinh, điểm danh và theo dõi học phí.",
    features: [
      "Quản lý hồ sơ võ sinh & lịch sử cấp đai",
      "Điểm danh lớp học theo buổi tập",
      "Theo dõi thu học phí hàng tháng",
    ],
    highlighted: false,
  },
  {
    name: "Võ Đường Chuyên Nghiệp",
    badge: "Khuyên dùng",
    price: "Liên hệ",
    unit: "theo quy mô",
    desc: "Đầy đủ tính năng cho võ đường nhiều lớp học và thường xuyên đăng ký VĐV đi thi đấu.",
    features: [
      "Không giới hạn HLV & trợ giảng",
      "Tổ chức kỳ thi thăng đai & in chứng nhận",
      "Đồng bộ đăng ký giải đấu K-SPORT 1 chạm",
      "Báo cáo doanh thu, học phí & chuyên cần",
    ],
    highlighted: true,
  },
  {
    name: "Hệ Thống Nhiều Cơ Sở",
    badge: "Chuỗi CLB / Trung tâm",
    price: "Liên hệ",
    unit: "gói tùy chỉnh",
    desc: "Dành cho chuỗi CLB, trung tâm TDTT hoặc võ đường lớn có nhiều điểm tập.",
    features: [
      "Phân quyền quản lý theo từng chi nhánh",
      "Tổng hợp số liệu toàn hệ thống thời gian thực",
      "Hỗ trợ import dữ liệu & đào tạo riêng 1-1",
    ],
    highlighted: false,
  },
];

export default function PricingPage() {
  const { config: schedule, phase } = getCurrentPriceSchedule();
  const currentMarkup = phase === "standard" ? schedule.markupPercent : 0;
  const activePromo = getActivePromotion();
  const promoPct = activePromo?.discountPercent ?? 0;
  const showStandardStrike = phase === "launch" && !activePromo;

  return (
    <InternalLayout>
      <section className="ks-events-hero-section">
        <div className="ks-section-container">
          <div className="ks-events-hero-content">
            <span className="ks-eyebrow-tag">BẢNG GIÁ CHÍNH THỨC K-SPORT</span>
            <h1 className="ks-events-hero-title">Bảng Giá Giải Pháp K-SPORT</h1>
            <p className="ks-events-hero-sub">
              Phí phần mềm điều hành giải đấu được tính minh bạch theo số lượng VĐV thực tế (từ 1.500.000đ/giải) cùng chính sách ưu đãi cho đơn vị tổ chức nhiều giải.
            </p>
            <div className="ks-hero-download-actions">
              <a href="#tournament-pricing" className="ks-btn ks-btn-primary">
                Bảng Giá Điều Hành Giải
              </a>
              <a href="#club-pricing" className="ks-btn ks-btn-outline-white">
                Module Quản Lý CLB / Võ Đường
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Official Tournament Software Pricing (from pricing-2027.ts) */}
      <section id="tournament-pricing" className="ks-subpage-section">
        <div className="ks-section-container">
          <div className="ks-subpage-head">
            <span className="ks-why-eyebrow">PHẦN MỀM ĐIỀU HÀNH GIẢI ĐẤU</span>
            <h2>Bảng Giá Theo Quy Mô Vận Động Viên</h2>
            <p>
              Phần mềm từ ngày thi đấu thứ 2 không thu thêm phí. Từ 500 VĐV trở lên áp dụng đơn giá 5.000đ/VĐV.
            </p>
          </div>

          {activePromo && (
            <div
              role="status"
              style={{
                marginBottom: 24,
                padding: "14px 18px",
                borderRadius: 12,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#991b1b",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                fontSize: 14.5,
              }}
            >
              <div>
                <strong>{activePromo.title}</strong> — Giảm <strong>{promoPct}%</strong> trực tiếp trên phí phần mềm.
                {activePromo.note ? ` ${activePromo.note}` : ""}
              </div>
            </div>
          )}

          {showStandardStrike && (
            <div
              role="status"
              style={{
                marginBottom: 24,
                padding: "14px 18px",
                borderRadius: 12,
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                color: "#0f172a",
                fontSize: 14.5,
              }}
            >
              <strong>Đang áp dụng giá ra mắt</strong>
              {schedule.effectiveDate ? ` (trước ngày ${schedule.effectiveDate.split("-").reverse().join("/")})` : ""}
              {schedule.note ? ` — ${schedule.note}` : ""}
            </div>
          )}

          <div className="ks-pricing-grid">
            {TOURNAMENT_SCALES.map((plan) => {
              const baseSelfFee = currentMarkup > 0 ? markUpFee(plan.selfFee, currentMarkup) : plan.selfFee;
              const finalSelfFee = promoPct > 0 ? applySoftwareDiscountVnd(baseSelfFee, promoPct) : baseSelfFee;
              const onsiteDelta = plan.onsiteFee - plan.selfFee;
              const baseOnsiteFee = baseSelfFee + onsiteDelta;
              const finalOnsiteFee = finalSelfFee + onsiteDelta;
              const standardSelfFee = markUpFee(plan.selfFee, schedule.markupPercent);
              const strikeSelfFee = promoPct > 0 ? baseSelfFee : showStandardStrike ? standardSelfFee : null;

              return (
                <article
                  key={plan.name}
                  className={`ks-pricing-card ${plan.highlighted ? "is-highlighted" : ""}`}
                >
                  <div className="ks-pricing-card-head">
                    <span className="ks-pricing-badge">{plan.badge}</span>
                    <h3>{plan.name}</h3>
                    <div className="ks-pricing-price" style={{ flexWrap: "wrap" }}>
                      <strong>{formatVnd(finalSelfFee)}</strong>
                      {strikeSelfFee && strikeSelfFee > finalSelfFee && (
                        <s style={{ fontSize: 16, color: "#94a3b8", fontWeight: 600 }}>
                          {formatVnd(strikeSelfFee)}
                        </s>
                      )}
                      <span>/ giải (tự vận hành)</span>
                    </div>
                    <p style={{ fontWeight: 600, color: "#0f172a", marginBottom: 8 }}>
                      Hỗ trợ tại sân ngày đầu: {formatVnd(finalOnsiteFee)}
                      {promoPct > 0 && baseOnsiteFee > finalOnsiteFee && (
                        <>
                          {" "}
                          <s style={{ color: "#94a3b8", fontWeight: 500 }}>{formatVnd(baseOnsiteFee)}</s>
                        </>
                      )}
                    </p>
                    <p>{plan.desc}</p>
                  </div>

                  <ul className="ks-pricing-features">
                    <li>
                      Tự vận hành: {formatVnd(finalSelfFee)} / giải (tối đa {plan.machinesSelf} máy)
                    </li>
                    <li>
                      Hỗ trợ tại sân 1 ngày: {formatVnd(finalOnsiteFee)} / giải (tối đa {plan.machinesOnsite} máy)
                    </li>
                    {plan.extraFeatures.map((feat) => (
                      <li key={feat}>{feat}</li>
                    ))}
                  </ul>

                  <Link
                    href="/contact"
                    className={`ks-btn ${plan.highlighted ? "ks-btn-primary" : "ks-btn-outline-dark"} ks-pricing-btn`}
                  >
                    Đặt lịch / Nhận tư vấn
                  </Link>
                </article>
              );
            })}
          </div>

          <div style={{ marginTop: 36 }}>
            <PricingEstimator
              activePromotion={
                activePromo
                  ? { title: activePromo.title, discountPercent: activePromo.discountPercent, note: activePromo.note }
                  : null
              }
              feeMarkupPct={currentMarkup}
            />
          </div>
        </div>
      </section>

      {/* Section 2: Club Management Pricing */}
      <section id="club-pricing" className="ks-subpage-section is-muted">
        <div className="ks-section-container">
          <div className="ks-subpage-head">
            <span className="ks-why-eyebrow">MODULE QUẢN LÝ CLB / VÕ ĐƯỜNG</span>
            <h2>Gói Triển Khai Quản Lý Võ Đường</h2>
            <p>Liên hệ để nhận báo giá theo số lượng võ sinh và cơ sở thực tế của CLB / Võ đường.</p>
          </div>

          <div className="ks-pricing-grid">
            {CLUB_PLANS.map((plan) => (
              <article
                key={plan.name}
                className={`ks-pricing-card ${plan.highlighted ? "is-highlighted" : ""}`}
              >
                <div className="ks-pricing-card-head">
                  <span className="ks-pricing-badge">{plan.badge}</span>
                  <h3>{plan.name}</h3>
                  <div className="ks-pricing-price">
                    <strong>{plan.price}</strong>
                    <span>{plan.unit}</span>
                  </div>
                  <p>{plan.desc}</p>
                </div>

                <ul className="ks-pricing-features">
                  {plan.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>

                <Link
                  href="/contact"
                  className={`ks-btn ${plan.highlighted ? "ks-btn-primary" : "ks-btn-outline-dark"} ks-pricing-btn`}
                >
                  Nhận báo giá &amp; dùng thử
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <HomeCta />
    </InternalLayout>
  );
}

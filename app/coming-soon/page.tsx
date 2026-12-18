import type { Metadata } from "next";
import Image from "next/image";
import { Countdown } from "@/components/coming-soon/countdown";
import { ComingSoonMotion } from "@/components/coming-soon/coming-soon-motion";
import { QuickBookingButton } from "@/components/coming-soon/quick-booking-modal";
import { PricingEstimator } from "@/components/coming-soon/pricing-estimator";
import { TermsAccordion } from "@/components/coming-soon/terms-accordion";
import { COMING_SOON_LAUNCH_ISO } from "@/lib/coming-soon";
import { formatVnd } from "@/lib/pricing-2027";
import { applySoftwareDiscountVnd, getActivePromotion } from "@/lib/promotions";
import { getCurrentPriceSchedule } from "@/lib/price-schedule";
import { markUpFee } from "@/lib/price-schedule-presets";
import styles from "./coming-soon.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "K-SPORT 2027 | Sắp ra mắt",
  description: "K-SPORT chính thức ra mắt ngày 01/01/2027 — công nghệ tổ chức và điều hành giải đấu.",
  robots: { index: true, follow: true },
  openGraph: {
    title: "K-SPORT 2027 — Sắp ra mắt",
    description: "Nâng tầm công nghệ tổ chức giải đấu. Chính thức ra mắt ngày 01/01/2027.",
    url: "https://k-sport.net",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "K-SPORT 2027 — Sắp ra mắt" }],
  },
};

const features = [
  ["Web + Desktop", "Hệ sinh thái offline, sẵn sàng vận hành khi kết nối không ổn định."],
  ["Đăng ký trực tuyến", "Tiếp nhận danh sách vận động viên và chuẩn hóa dữ liệu đầu vào."],
  ["Điều hành đa thảm", "Bốc thăm, xếp lịch và phối hợp nhiều thảm thi đấu trong một luồng."],
  ["Live TV Dashboard", "Theo dõi tổng sắp huy chương trực tiếp trên màn hình công cộng."],
  ["Ban Thư Ký", "Tự động hóa các nghiệp vụ lặp lại trong suốt quá trình tổ chức."],
  ["CLB / Võ đường", "Không gian quản lý đơn vị đang được chuẩn bị cho giai đoạn tiếp theo."],
] as const;

type PricingTierSpec = {
  scale: string;
  featured?: boolean;
  prefix?: string;
  softMin: number;
  softMax?: number;
};

const pricingTiers: PricingTierSpec[] = [
  { scale: "Dưới 150 VĐV", softMin: 1_500_000 },
  { scale: "150–350 VĐV", softMin: 2_000_000, featured: true },
  { scale: "351–499 VĐV", softMin: 2_500_000 },
  { scale: "500–700 VĐV", softMin: 2_500_000, softMax: 3_500_000 },
  { scale: "701–1.000 VĐV", softMin: 3_505_000, softMax: 5_000_000 },
  { scale: "Trên 1.000 VĐV", softMin: 5_005_000, prefix: "Từ " },
];

function formatPriceCell(
  tier: PricingTierSpec,
  onsiteExtra: number,
  discountPct: number,
  markupPct = 0,
): string {
  const minVal = applySoftwareDiscountVnd(markUpFee(tier.softMin, markupPct), discountPct) + onsiteExtra;
  if (typeof tier.softMax === "number") {
    const maxVal = applySoftwareDiscountVnd(markUpFee(tier.softMax, markupPct), discountPct) + onsiteExtra;
    const minNum = new Intl.NumberFormat("vi-VN").format(minVal);
    return `${minNum}–${formatVnd(maxVal)}`;
  }
  return `${tier.prefix || ""}${formatVnd(minVal)}`;
}

function formatViDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

const selfScope = [
  "Sử dụng phần mềm K-SPORT.",
  "Hướng dẫn sử dụng ban đầu.",
  "Hỗ trợ kỹ thuật từ xa theo thỏa thuận.",
  "BTC tự thiết lập và điều hành giải đấu.",
] as const;

const onsiteScope = [
  "Bao gồm toàn bộ quyền lợi của gói tự vận hành.",
  "Hỗ trợ thiết lập hệ thống trực tiếp tại giải.",
  "Có 01 kỹ thuật viên đồng hành trong ngày thi đấu đầu tiên.",
  "Hỗ trợ xử lý sự cố kỹ thuật trong quá trình vận hành giải đấu.",
] as const;

const partnerPrograms = [
  {
    title: "Khách hàng thân thiết",
    items: [
      "Giải thứ 2: Giảm 5% phí phần mềm.",
      "Giải thứ 3–4: Giảm 10% phí phần mềm.",
      "Từ giải thứ 5: Giảm 15% phí phần mềm.",
    ],
  },
  {
    title: "Đăng ký nhiều giải",
    items: [
      "Đăng ký cùng lúc 2 giải: Giảm 5% mỗi giải.",
      "Đăng ký cùng lúc 3–4 giải: Giảm 10% mỗi giải.",
      "Đăng ký cùng lúc từ 5 giải: Giảm 15% mỗi giải.",
    ],
  },
  {
    title: "Giới thiệu đối tác",
    items: [
      "Người giới thiệu được nhận 200.000đ ưu đãi phí phần mềm cho giải tiếp theo.",
      "Khách hàng mới được giới thiệu giảm 5% phí phần mềm giải đầu tiên.",
    ],
  },
] as const;

const termsList = [
  "Phí phần mềm chỉ thu một lần cho toàn bộ giải đấu.",
  "Gói hỗ trợ tại sân đã bao gồm 01 kỹ thuật viên trong ngày đầu tiên.",
  "Chi phí ăn uống, lưu trú và di chuyển của đội ngũ K-SPORT do Ban Tổ chức bố trí hoặc thanh toán.",
  "Ưu đãi chỉ áp dụng trên phí phần mềm, không áp dụng trên chi phí nhân sự và công tác.",
  "Các chương trình ưu đãi không được cộng dồn.",
  "Ưu đãi đăng ký nhiều giải áp dụng sau khi xác nhận lịch và đặt cọc.",
  "Ưu đãi giới thiệu được ghi nhận sau khi khách hàng mới hoàn tất thanh toán.",
  "Chính sách khách hàng thân thiết áp dụng cho cùng một đơn vị tổ chức trong năm 2027.",
  "Phần mềm cung cấp trên toàn quốc. Dịch vụ hỗ trợ tại sân phụ thuộc vào lịch trình, địa điểm và khả năng bố trí nhân sự.",
  "Giải đấu có yêu cầu đặc biệt được tư vấn và báo giá riêng.",
] as const;

export default function ComingSoonPage() {
  const activePromo = getActivePromotion();
  const promoPct = activePromo?.discountPercent ?? 0;
  const { config: schedule, phase } = getCurrentPriceSchedule();
  // Sau ngày áp dụng, giá chuẩn trở thành giá bán thật; trước đó chỉ hiển thị giá chuẩn ở dạng thông báo có ngày.
  const currentMarkup = phase === "standard" ? schedule.markupPercent : 0;
  const showStandardStrike = phase === "launch" && !activePromo;
  const pricingRows = pricingTiers.map((tier) => ({
    scale: tier.scale,
    featured: Boolean(tier.featured),
    baseSelf: formatPriceCell(tier, 0, 0, currentMarkup),
    self: formatPriceCell(tier, 0, promoPct, currentMarkup),
    baseOnsite: formatPriceCell(tier, 400_000, 0, currentMarkup),
    onsite: formatPriceCell(tier, 400_000, promoPct, currentMarkup),
    standardSelf: formatPriceCell(tier, 0, 0, schedule.markupPercent),
    standardOnsite: formatPriceCell(tier, 400_000, 0, schedule.markupPercent),
  }));
  const feeMarkupPct = currentMarkup;

  return (
    <div className={styles.page}>
      <ComingSoonMotion />
      <header className="cs-header">
        <a className="cs-brand" href="#top" aria-label="K-SPORT — về đầu trang">
          <Image src="/images/logo-header.png" alt="K-SPORT" width={288} height={86} priority />
        </a>
        <nav aria-label="Điều hướng trang giới thiệu">
          <a href="#nang-luc">Năng lực</a>
          <a href="#bang-gia">Bảng giá</a>
          <a href="#uu-dai">Ưu đãi 2027</a>
          <a href="#lien-he">Liên hệ</a>
        </nav>
      </header>
      <main id="main-content">
        <section className="cs-hero" id="top">
          <div className="cs-hero-copy">
            <h1>
              K-SPORT 2027<span className="sr-only"> — Công nghệ tổ chức giải đấu</span>
            </h1>
            <p className="cs-hero-title">
              Nâng tầm công nghệ
              <br />
              tổ chức giải đấu
            </p>
            <p className="cs-launch-line">
              Chính thức ra mắt ngày <strong>01/01/2027</strong>
            </p>
            <p className="cs-hero-lead">
              Một hệ thống thống nhất cho đăng ký, bốc thăm, điều hành đa thảm và công bố kết quả — được thiết kế cho nhịp vận hành thực tế tại sân đấu.
            </p>
            <div className="cs-hero-actions">
              <QuickBookingButton className="cs-button cs-button-primary" />
              <a className="cs-text-link" href="tel:+84336440523">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span>Gọi tư vấn: 0336 440 523</span>
              </a>
            </div>
            <ul className="cs-hero-pillars" aria-label="Tiêu chuẩn vận hành K-SPORT">
              <li>Chuẩn quy chế WKF · Kumite &amp; Kata</li>
              <li>Offline tại nhà thi đấu</li>
              <li>Hỗ trợ kỹ thuật trực tiếp</li>
            </ul>
          </div>
          <div className="cs-scoreboard" data-ui aria-label="Bảng đếm ngược ra mắt K-SPORT">
            <div className="cs-scoreboard-top">
              <span>K-SPORT</span>
              <span>PHIÊN BẢN 2027</span>
            </div>
            <div className="cs-arena-ring" aria-hidden="true" />
            <div className="cs-scoreboard-body">
              <p className="cs-scoreboard-lead">Đếm ngược đến ngày K-SPORT chính thức vận hành toàn quốc.</p>
              <div className="cs-countdown-panel">
                <p>Thời gian còn lại</p>
                <Countdown target={COMING_SOON_LAUNCH_ISO} />
                <small>Ra mắt 00:00, 01/01/2027 (UTC+7)</small>
              </div>
            </div>
            <div className="cs-scoreboard-foot" aria-hidden="true">
              <span>TATAMI · ĐĂNG KÝ · BỐC THĂM · BẢNG ĐIỂM</span>
            </div>
          </div>
        </section>

        <section className="cs-features" id="nang-luc" aria-labelledby="features-title">
          <div className="cs-section-intro">
            <h2 id="features-title">
              Từ đăng ký
              <br />
              đến huy chương.
            </h2>
            <p>K-SPORT kết nối các công việc vốn rời rạc thành một quy trình rõ ràng cho Ban Tổ Chức và Ban Thư Ký.</p>
          </div>
          <div className="cs-feature-list">
            {features.map(([title, description], index) => (
              <article key={title}>
                <span aria-hidden="true" className={index % 2 ? "is-blue" : ""} />
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="cs-pricing" id="bang-gia" aria-labelledby="pricing-title">
          <div className="cs-pricing-top">
            <div className="cs-pricing-heading">
              <h2 id="pricing-title">Bảng giá</h2>
              <p className="cs-pricing-effective">
                Áp dụng từ <strong>01/01/2027</strong> · Tính theo từng giải đấu.
              </p>
            </div>
            <p className="cs-pricing-desc">
              Phí phần mềm thu một lần cho toàn bộ giải đấu. Gói Hỗ trợ tại sân đã bao gồm 01 kỹ thuật viên trong ngày thi đấu đầu tiên.
            </p>
          </div>

          {phase === "launch" && (
            <div className="cs-promo-banner" role="status">
              <div className="cs-promo-badge">
                <strong>Giá ra mắt 2027</strong>
                <span>Áp dụng trước {formatViDate(schedule.effectiveDate)}</span>
              </div>
              <p>
                Từ ngày <strong>{formatViDate(schedule.effectiveDate)}</strong> áp dụng giá chuẩn (mức gạch ngang trong bảng).{" "}
                {schedule.note}
              </p>
            </div>
          )}

          {activePromo && (
            <div className="cs-promo-banner" role="status">
              <div className="cs-promo-badge">
                <strong>{activePromo.title}</strong>
                <span>Giảm {activePromo.discountPercent}% phí phần mềm</span>
              </div>
              <p>
                {activePromo.note || "Áp dụng trực tiếp trên phí phần mềm (không áp dụng trên chi phí kỹ thuật viên & nhân sự)."}
                {(activePromo.startDate || activePromo.endDate) && (
                  <>
                    {" "}
                    (
                    {activePromo.startDate ? `Từ ${formatViDate(activePromo.startDate)}` : ""}
                    {activePromo.startDate && activePromo.endDate ? " – " : ""}
                    {activePromo.endDate ? `Đến ${formatViDate(activePromo.endDate)}` : ""}
                    )
                  </>
                )}
              </p>
            </div>
          )}

          <div className="cs-pricing-main-row">
            <div className="cs-price-table-wrap">
              <table>
                <caption className="sr-only">Bảng giá K-SPORT theo quy mô giải đấu (tính theo từng giải đấu)</caption>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="cs-th-title">Quy mô giải đấu</span>
                      <span className="cs-th-sub">Số VĐV tham dự</span>
                    </th>
                    <th scope="col">
                      <span className="cs-th-title">Tự vận hành</span>
                      <span className="cs-th-sub">Phí phần mềm / giải</span>
                    </th>
                    <th scope="col">
                      <span className="cs-th-title">Hỗ trợ tại sân (1 ngày)</span>
                      <span className="cs-th-sub">Phần mềm + 01 kỹ thuật viên ngày đầu</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pricingRows.map((row) => (
                    <tr key={row.scale} className={row.featured ? "cs-row-featured" : undefined}>
                      <th scope="row">
                        <span className="cs-scale-label">{row.scale}</span>
                        {row.featured && <span className="cs-row-tag">Phổ biến</span>}
                      </th>
                      <td>
                        {activePromo ? (
                          <del className="cs-price-old">{row.baseSelf}</del>
                        ) : showStandardStrike ? (
                          <del className="cs-price-old" title={`Giá chuẩn từ ${formatViDate(schedule.effectiveDate)}`}>
                            {row.standardSelf}
                          </del>
                        ) : null}
                        <span className="cs-price-val">
                          {row.self}
                          <span className="cs-unit">/ giải</span>
                        </span>
                      </td>
                      <td>
                        {activePromo ? (
                          <del className="cs-price-old">{row.baseOnsite}</del>
                        ) : showStandardStrike ? (
                          <del className="cs-price-old" title={`Giá chuẩn từ ${formatViDate(schedule.effectiveDate)}`}>
                            {row.standardOnsite}
                          </del>
                        ) : null}
                        <span className="cs-price-val">
                          {row.onsite}
                          <span className="cs-unit">/ giải</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="cs-price-notes">
                <p className="cs-price-note">Giá từ 500 VĐV trở lên được xác định theo số lượng VĐV thực tế.</p>
                <p className="cs-price-note">Giá hỗ trợ tại sân đã bao gồm một kỹ thuật viên trong ngày thi đấu đầu tiên.</p>
              </div>
            </div>

            {/* Công cụ ước tính tự động đặt ngang bên phải bảng */}
            <PricingEstimator activePromotion={activePromo} feeMarkupPct={feeMarkupPct} />
          </div>

          {/* Hàng ngang 3 cột: Tự vận hành | Hỗ trợ tại sân | Dịch vụ bổ sung */}
          <div className="cs-pricing-details-row">
            <article className="cs-scope-card">
              <h3>Tự vận hành</h3>
              <ul>
                {selfScope.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>

            <article className="cs-scope-card is-onsite">
              <h3>Hỗ trợ tại sân</h3>
              <ul>
                {onsiteScope.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>

            <div className="cs-addons-box" aria-label="Dịch vụ bổ sung">
              <div className="cs-addons-head">
                <h3>Dịch vụ bổ sung</h3>
                <p>BTC có thể lựa chọn thuê bổ sung nhân sự theo nhu cầu thực tế.</p>
              </div>
              <div className="cs-addons-rates">
                <div className="cs-addon-item">
                  <span>Kỹ thuật viên từ ngày thứ hai</span>
                  <strong>400.000đ/ngày</strong>
                </div>
                <div className="cs-addon-item">
                  <span>Nhân sự thư ký</span>
                  <strong>320.000đ/người/ngày</strong>
                </div>
                <div className="cs-addon-item is-free">
                  <span>Phần mềm từ ngày thứ hai</span>
                  <strong>Không thu thêm phí</strong>
                </div>
              </div>
              <p className="cs-addons-note">Khuyến nghị bố trí 01 thư ký/thảm thi đấu.</p>
              <div className="cs-pricing-cta">
                <QuickBookingButton className="cs-button cs-button-primary" label="Nhận báo giá & giữ lịch" />
                <a className="cs-text-link" href="tel:+84336440523">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>0336 440 523</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Chính sách ưu đãi năm 2027 */}
        <section className="cs-partners" id="uu-dai" aria-labelledby="partners-title">
          <div className="cs-partners-inner">
            <div className="cs-partners-head">
              <h2 id="partners-title">Chính sách đồng hành 2027</h2>
              <p>Chính sách ưu đãi phí phần mềm dành cho đơn vị tổ chức thường xuyên, đăng ký nhiều giải và giới thiệu đối tác.</p>
            </div>

            <div className="cs-partners-grid">
              {partnerPrograms.map((group) => (
                <article className="cs-partner-card" key={group.title}>
                  <h3>{group.title}</h3>
                  <ul>
                    {group.items.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            {/* Điều khoản áp dụng (Accordion) */}
            <TermsAccordion terms={termsList} />
          </div>
        </section>

        <section className="cs-offer" aria-labelledby="offer-title">
          <div className="cs-offer-mark" aria-hidden="true">
            <span />
            <span />
          </div>
          <div>
            <h2 id="offer-title">Ưu đãi đặt lịch sớm</h2>
            <p className="cs-offer-policy">Giữ chính sách ưu đãi 2026</p>
            <p>
              Các đơn vị xác nhận đặt lịch trước ngày 01/01/2027 được áp dụng chính sách ưu đãi năm 2026 cho các giải đấu diễn ra trong Quý I/2027. Mức phí cụ thể được xác nhận theo quy mô và hình thức hỗ trợ.
            </p>
            <QuickBookingButton className="cs-button cs-button-light" />
          </div>
        </section>

        <section className="cs-contact" id="lien-he" aria-labelledby="contact-title">
          <div>
            <h2 id="contact-title">
              Chuẩn bị giải đấu
              <br />
              cùng K-SPORT.
            </h2>
            <p>Trao đổi trực tiếp với Lưu Quân để giữ lịch hỗ trợ và chọn phương án phù hợp với quy mô giải.</p>
          </div>
          <address>
            <a href="tel:+84336440523">
              <span>Điện thoại</span>0336 440 523
            </a>
            <a href="https://zalo.me/0336440523" target="_blank" rel="noreferrer">
              <span>Zalo</span>zalo.me/0336440523
            </a>
            <a href="https://k-sport.net">
              <span>Website</span>k-sport.net
            </a>
            <p>
              <span>Người liên hệ</span>Lưu Quân
            </p>
          </address>
        </section>
      </main>
      <footer className="cs-footer">
        <div className="cs-footer-wordmark" aria-hidden="true">
          <span>K-</span>
          <span>SPORT</span>
          <span>2027</span>
        </div>
        <div className="cs-footer-bottom">
          <p>© 2027 K-SPORT. Công nghệ tổ chức giải đấu.</p>
        </div>
      </footer>
    </div>
  );
}

import Link from "next/link";
import type { TrustedClubsConfig } from "@/lib/trusted-clubs-types";

export function HomeTrustedClubs({ config }: { config: TrustedClubsConfig }) {
  const activeItems = config.items.filter((item) => item.isActive).sort((a, b) => a.order - b.order);

  if (!config.showOnHome || activeItems.length === 0) {
    return null;
  }

  // Repeat items enough times so the marquee fills wide screens seamlessly
  const repeatCount = Math.max(1, Math.ceil(8 / activeItems.length));
  const baseTrack = Array.from({ length: repeatCount }, () => activeItems).flat();

  return (
    <section className="ks-trusted-section" aria-labelledby="trusted-clubs-heading">
      <div className="ks-section-container">
        <div className="ks-trusted-head is-centered">
          <span className="ks-trusted-eyebrow">
            <span className="ks-trusted-dot" />
            MẠNG LƯỚI ĐƠN VỊ TIN DÙNG K-SPORT
          </span>
          <h2 id="trusted-clubs-heading" className="ks-trusted-title">
            {config.heading}
          </h2>
          {config.subheading && <p className="ks-trusted-sub">{config.subheading}</p>}
        </div>
      </div>

      <div className="ks-trusted-marquee" aria-label="Danh sách CLB và Võ đường tin dùng K-SPORT">
        <div className="ks-trusted-track">
          {[0, 1].map((dupIndex) => (
            <div key={dupIndex} className="ks-trusted-group" aria-hidden={dupIndex === 1}>
              {baseTrack.map((club, idx) => (
                <div key={`${dupIndex}-${club.id}-${idx}`} className="ks-trusted-pill">
                  <div className="ks-trusted-avatar" aria-hidden="true">
                    {club.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={club.logo} alt={club.name} />
                    ) : (
                      <span>{club.shortName}</span>
                    )}
                  </div>
                  <span className="ks-trusted-name">{club.name}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="ks-section-container">
        <div className="ks-trusted-actions">
          <Link href="/club-management" className="ks-btn ks-btn-outline-dark">
            Khám phá Module Quản lý CLB / Võ đường
          </Link>
          <Link href="/contact" className="ks-btn ks-btn-primary">
            Đăng ký dùng thử cho CLB của bạn
          </Link>
        </div>
      </div>
    </section>
  );
}

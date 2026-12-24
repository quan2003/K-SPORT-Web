import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getSiteModeConfig } from "@/lib/site-mode";
import styles from "./maintenance.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bảo trì hệ thống",
  description: "Hệ thống K-SPORT đang được bảo trì và nâng cấp.",
  robots: { index: false, follow: false },
};

export default function MaintenancePage() {
  const config = getSiteModeConfig();

  return (
    <main id="main-content" className={styles.page}>
      <section aria-labelledby="maintenance-title" className={styles.card}>
        <div className={styles.topbar}>
          <Image
            src="/images/logo-header.png"
            alt="K-SPORT"
            width={150}
            height={42}
            className={styles.logo}
            priority
          />
          <span className={styles.statusPill}>
            <span className={styles.statusDot} aria-hidden="true" />
            Đang bảo trì hệ thống
          </span>
        </div>

        <div className={styles.heroRow}>
          <div className={styles.iconBadge} aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <g className={styles.gearLarge}>
                <circle cx="12" cy="12" r="3.2" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </g>
            </svg>
          </div>

          <h1 id="maintenance-title" className={styles.title}>
            {config.maintenanceTitle}
          </h1>
        </div>

        <p className={styles.message}>{config.maintenanceMessage}</p>

        {(config.estimatedResume || config.contactHotline) && (
          <div className={styles.metaGrid}>
            {config.estimatedResume && (
              <div>
                <div className={styles.metaLabel}>Dự kiến hoạt động lại</div>
                <div className={styles.metaValue}>{config.estimatedResume}</div>
              </div>
            )}
            {config.contactHotline && (
              <div>
                <div className={styles.metaLabel}>Hỗ trợ khẩn cấp (Zalo / Điện thoại)</div>
                <div className={styles.metaValue}>{config.contactHotline}</div>
              </div>
            )}
          </div>
        )}

        <div className={styles.actions}>
          <Link href="/" className={styles.reloadBtn}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            <span>Tải lại trang</span>
          </Link>
        </div>
      </section>
    </main>
  );
}

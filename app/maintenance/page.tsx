import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { getSiteModeConfig } from "@/lib/site-mode";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bảo trì hệ thống",
  description: "Hệ thống K-SPORT đang được bảo trì và nâng cấp.",
  robots: { index: false, follow: false },
};

export default function MaintenancePage() {
  const config = getSiteModeConfig();

  return (
    <main
      id="main-content"
      style={{
        minHeight: "100vh",
        background: "#071121",
        color: "#f8fafc",
        display: "grid",
        placeItems: "center",
        padding: "32px 20px",
      }}
    >
      <section
        aria-labelledby="maintenance-title"
        style={{
          width: "min(100%, 640px)",
          background: "#0d1b33",
          border: "1px solid #1e3358",
          borderRadius: 16,
          padding: "40px 32px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Image
              src="/images/logo-header.png"
              alt="K-SPORT"
              width={140}
              height={40}
              style={{ height: 36, width: "auto", objectFit: "contain" }}
              priority
            />
          </div>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 12px",
              borderRadius: 999,
              background: "#451a03",
              border: "1px solid #92400e",
              color: "#fcd34d",
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            Đang bảo trì hệ thống
          </span>
        </div>

        <h1
          id="maintenance-title"
          style={{
            margin: "0 0 14px",
            fontFamily: '"Barlow Condensed", Arial, sans-serif',
            fontSize: "clamp(2rem, 4vw, 2.75rem)",
            lineHeight: 1.08,
            fontWeight: 700,
            color: "#ffffff",
          }}
        >
          {config.maintenanceTitle}
        </h1>

        <p
          style={{
            margin: "0 0 24px",
            fontSize: 16,
            lineHeight: 1.65,
            color: "#cbd5e1",
          }}
        >
          {config.maintenanceMessage}
        </p>

        {(config.estimatedResume || config.contactHotline) && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 12,
              padding: 16,
              background: "#081427",
              border: "1px solid #1e3358",
              borderRadius: 10,
              marginBottom: 28,
            }}
          >
            {config.estimatedResume && (
              <div>
                <div style={{ fontSize: 12, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
                  Dự kiến hoạt động lại
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#f8fafc" }}>{config.estimatedResume}</div>
              </div>
            )}
            {config.contactHotline && (
              <div>
                <div style={{ fontSize: 12, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>
                  Hỗ trợ khẩn cấp (Zalo / Điện thoại)
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#f8fafc" }}>{config.contactHotline}</div>
              </div>
            )}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", borderTop: "1px solid #1e3358", paddingTop: 20 }}>
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 44,
              padding: "10px 18px",
              borderRadius: 8,
              background: "#dc2626",
              color: "#ffffff",
              fontWeight: 700,
              textDecoration: "none",
            }}
          >
            Tải lại trang
          </Link>
          <Link
            href="/login"
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 44,
              padding: "10px 14px",
              color: "#94a3b8",
              fontSize: 14,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Đăng nhập Quản trị / BTC →
          </Link>
        </div>
      </section>
    </main>
  );
}


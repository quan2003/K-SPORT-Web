"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminNoticeModal, normalizeAdminNotice } from "@/components/admin/notice-modal";
import type { SiteGateMode, SiteModeConfig } from "@/lib/site-mode";

const MODE_OPTIONS: { value: SiteGateMode; label: string; desc: string; badge: string }[] = [
  {
    value: "normal",
    label: "Hoạt động bình thường",
    desc: "Mở toàn bộ website công khai cho VĐV, CLB và khán giả theo dõi giải đấu.",
    badge: "Đang mở",
  },
  {
    value: "maintenance",
    label: "Chế độ bảo trì",
    desc: "Khách truy cập sẽ thấy trang thông báo bảo trì. Tài khoản Admin / BTC đã đăng nhập vẫn vào quản trị bình thường.",
    badge: "Bảo trì",
  },
  {
    value: "coming-soon",
    label: "Chế độ Coming Soon",
    desc: "Hiển thị trang đếm ngược ra mắt & bảng giá 2027 cho khách truy cập công khai.",
    badge: "Ra mắt",
  },
];

export function SiteModeManager({ initialConfig }: { initialConfig: SiteModeConfig }) {
  const [config, setConfig] = useState<SiteModeConfig>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/site-mode", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { config?: SiteModeConfig };
        if (data.config) setConfig(data.config);
      })
      .catch(() => {
        // Keep initial server config
      });
  }, []);

  async function save(nextConfig: SiteModeConfig = config) {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/site-mode", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextConfig),
      });
      const payload = (await res.json().catch(() => ({}))) as { config?: SiteModeConfig; message?: string };
      if (!res.ok) {
        throw new Error(payload.message || "Không thể lưu chế độ hiển thị website.");
      }
      if (payload.config) setConfig(payload.config);
      setMessage(payload.message || "Đã lưu trạng thái hiển thị website.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể lưu trạng thái website.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="payment-config-page" aria-labelledby="site-mode-title">
      <header className="payment-config-heading">
        <div>
          <p className="admin-eyebrow">Quản trị hệ thống</p>
          <h1 id="site-mode-title">Chế độ bảo trì &amp; Ra mắt</h1>
          <p>Bật/tắt nhanh giao diện bảo trì hoặc Coming Soon mà không cần sửa file cấu hình máy chủ.</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link
            href="/maintenance"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              minHeight: 42,
              padding: "0 16px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Xem thử trang bảo trì ↗
          </Link>
          <button type="button" className="payment-save-button" onClick={() => void save()} disabled={saving}>
            {saving ? "Đang lưu…" : "Lưu cấu hình"}
          </button>
        </div>
      </header>

      <section className="payment-config-card">
        <h2>Trạng thái hiển thị website</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, marginTop: 12 }}>
          {MODE_OPTIONS.map((option) => {
            const active = config.mode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  const updated = { ...config, mode: option.value };
                  setConfig(updated);
                  void save(updated);
                }}
                disabled={saving}
                style={{
                  textAlign: "left",
                  padding: 16,
                  borderRadius: 10,
                  border: active ? "2px solid #dc2626" : "1px solid #cbd5e1",
                  background: active ? "#fef2f2" : "#ffffff",
                  cursor: saving ? "wait" : "pointer",
                  display: "grid",
                  gap: 6,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <strong style={{ fontSize: 15, color: "#0f172a" }}>{option.label}</strong>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: active ? "#dc2626" : "#e2e8f0",
                      color: active ? "#ffffff" : "#475569",
                    }}
                  >
                    {active ? "Đang chọn" : option.badge}
                  </span>
                </div>
                <span style={{ fontSize: 13.5, lineHeight: 1.5, color: "#475569" }}>{option.desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="payment-config-card" style={{ marginTop: 16 }}>
        <h2>Nội dung trang bảo trì</h2>
        <div className="payment-settings-grid" style={{ marginTop: 12 }}>
          <label>
            Tiêu đề thông báo
            <input
              value={config.maintenanceTitle}
              onChange={(e) => setConfig({ ...config, maintenanceTitle: e.target.value })}
              placeholder="Hệ thống K-SPORT đang bảo trì nâng cấp"
            />
          </label>
          <label>
            Dự kiến hoạt động lại (tùy chọn)
            <input
              value={config.estimatedResume}
              onChange={(e) => setConfig({ ...config, estimatedResume: e.target.value })}
              placeholder="Ví dụ: 21:30 hôm nay hoặc 08:00 ngày 25/12/2026"
            />
          </label>
          <label>
            Hotline / Zalo hỗ trợ
            <input
              value={config.contactHotline}
              onChange={(e) => setConfig({ ...config, contactHotline: e.target.value })}
              placeholder="0336 440 523"
            />
          </label>
        </div>
        <label className="payment-wide" style={{ marginTop: 12 }}>
          Nội dung chi tiết hiển thị cho khách
          <textarea
            rows={4}
            value={config.maintenanceMessage}
            onChange={(e) => setConfig({ ...config, maintenanceMessage: e.target.value })}
            placeholder="Chúng tôi đang cập nhật dữ liệu giải đấu và tối ưu hệ thống..."
          />
        </label>
      </section>

      <AdminNoticeModal notice={normalizeAdminNotice(message)} onClose={() => setMessage("")} />
    </section>
  );
}


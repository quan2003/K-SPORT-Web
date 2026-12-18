"use client";
import { useEffect, useState } from "react";
import { DISCOUNT_POLICIES_2027, OFFICIAL_PRICING_PLANS_2027 } from "@/lib/pricing-2027";

type Settings = {
  bank_id: string;
  account_no: string;
  account_name: string;
  qr_template: string;
  qr_image_url: string;
  contact_phone: string;
  contact_email: string;
  instructions: string;
};

type Plan = {
  id?: string;
  name: string;
  description?: string;
  price_vnd: number;
  license_type: string;
  duration_days: number;
  max_machines: number;
  is_active: boolean;
};

const initial: Settings = {
  bank_id: "",
  account_no: "",
  account_name: "",
  qr_template: "compact2",
  qr_image_url: "",
  contact_phone: "",
  contact_email: "",
  instructions: "",
};

const DISCOUNT_NOTE_2027 = [
  "Chính sách đồng hành 2027 (chỉ áp dụng trên phí phần mềm, không cộng dồn):",
  "- Khách hàng thân thiết: Giải thứ 2 giảm 5%; Giải 3–4 giảm 10%; Từ giải thứ 5 giảm 15%.",
  "- Đăng ký nhiều giải: 2 giải giảm 5%/giải; 3–4 giải giảm 10%/giải; Từ 5 giải giảm 15%/giải.",
  "- Giới thiệu đối tác: Người giới thiệu nhận 200.000đ cho giải tiếp theo; Khách mới giảm 5% giải đầu tiên.",
  "- Từ 500 VĐV trở lên tính đơn giá 5.000đ/VĐV. KTV ngày 2+: 400.000đ/ngày. Thư ký: 320.000đ/người/ngày.",
].join("\n");

export function PaymentConfigManager() {
  const [settings, setSettings] = useState<Settings>(initial);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/remote/admin/pricing"),
      fetch("/api/admin/remote/admin/payment-settings"),
    ])
      .then(async ([plansRes, settingsRes]) => {
        const p = await plansRes.json();
        const s = await settingsRes.json();
        setPlans(Array.isArray(p.plans) ? p.plans : []);
        setSettings({ ...initial, ...(s.settings || {}) });
      })
      .catch(() => setMessage("Không tải được cấu hình thanh toán."))
      .finally(() => setLoading(false));
  }, []);

  function updatePlan(index: number, patch: Partial<Plan>) {
    setPlans((current) => current.map((plan, i) => (i === index ? { ...plan, ...patch } : plan)));
  }

  function applyOfficial2027Plans() {
    setPlans(OFFICIAL_PRICING_PLANS_2027.map((item) => ({ ...item })));
    setMessage("Đã nạp danh sách gói theo Bảng giá chính thức 2027. Bấm 'Lưu cấu hình' để lưu lên máy chủ.");
  }

  function appendDiscountPolicy2027() {
    setSettings((prev) => ({
      ...prev,
      instructions: DISCOUNT_NOTE_2027,
    }));
    setMessage("Đã cập nhật nội dung Chính sách đồng hành & giảm giá 2027 vào hướng dẫn thanh toán. Bấm 'Lưu cấu hình' để lưu.");
  }

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      const [settingsRes, plansRes] = await Promise.all([
        fetch("/api/admin/remote/admin/payment-settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        }),
        fetch("/api/admin/remote/admin/pricing", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ plans }),
        }),
      ]);
      if (!settingsRes.ok || !plansRes.ok) throw new Error();
      setMessage("Đã lưu cấu hình thành công.");
    } catch {
      setMessage("Không thể lưu cấu hình.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-loading" role="status">
        <span className="admin-loading-spinner" aria-hidden="true" />
        Đang tải cấu hình thanh toán…
      </div>
    );
  }

  const formatPrice = (value: number) => new Intl.NumberFormat("vi-VN").format(Number(value || 0));

  return (
    <section className="payment-config-page" aria-labelledby="payment-config-title">
      <header className="payment-config-heading">
        <div>
          <p className="admin-eyebrow">Karate Admin</p>
          <h1 id="payment-config-title">Cấu hình thanh toán &amp; Bảng giá 2027</h1>
          <p>Tài khoản VietQR, các gói license chính thức 2027 và chính sách đồng hành giảm giá.</p>
        </div>
        <button className="payment-save-button" onClick={save} disabled={saving}>
          {saving ? "Đang lưu…" : "Lưu cấu hình"}
        </button>
      </header>
      {message && (
        <p className="payment-config-message" role="status">
          {message}
        </p>
      )}

      <section className="payment-config-card">
        <h2>▣ Tài khoản VietQR</h2>
        <div className="payment-settings-grid">
          {(["bank_id", "account_no", "account_name", "qr_template", "contact_phone", "contact_email"] as const).map(
            (key) => (
              <label key={key}>
                {
                  {
                    bank_id: "Mã ngân hàng",
                    account_no: "Số tài khoản",
                    account_name: "Tên chủ tài khoản",
                    qr_template: "Mẫu QR",
                    contact_phone: "Điện thoại/Zalo",
                    contact_email: "Email liên hệ",
                  }[key]
                }
                <input
                  value={settings[key]}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.value })}
                />
              </label>
            ),
          )}
        </div>
        <label className="payment-wide">
          Hướng dẫn thanh toán &amp; ghi chú ưu đãi
          <textarea
            rows={5}
            value={settings.instructions}
            onChange={(e) => setSettings({ ...settings, instructions: e.target.value })}
          />
        </label>
      </section>

      <section className="payment-config-card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>◈ Chính sách đồng hành &amp; giảm giá 2027</h2>
          <button type="button" onClick={appendDiscountPolicy2027} style={{ padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#f8fafc", fontWeight: 700, cursor: "pointer" }}>
            Áp dụng ghi chú ưu đãi 2027
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, fontSize: 13.5 }}>
          {DISCOUNT_POLICIES_2027.filter((p) => p.group !== "Không ưu đãi" && p.group !== "Khác").map((policy) => (
            <div key={policy.id} style={{ padding: "10px 12px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6 }}>
              <strong style={{ display: "block", color: "#061a34", marginBottom: 3 }}>{policy.label}</strong>
              <span style={{ color: "#475569" }}>{policy.description}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="payment-plans-heading">
        <h2>◉ Gói License</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" onClick={applyOfficial2027Plans}>
            ↻ Nạp Bảng giá chính thức 2027
          </button>
          <button
            type="button"
            onClick={() =>
              setPlans([
                ...plans,
                { name: "Gói mới", description: "", price_vnd: 0, license_type: "tournament", duration_days: 30, max_machines: 1, is_active: true },
              ])
            }
          >
            ＋ Thêm gói mới
          </button>
        </div>
      </div>

      <div className="payment-plans-grid">
        {plans.length === 0 ? (
          <p>Chưa có gói license.</p>
        ) : (
          plans.map((plan, index) => (
            <article className="payment-plan-card" key={plan.id || index}>
              <label>
                Tên gói
                <input value={plan.name} onChange={(e) => updatePlan(index, { name: e.target.value })} />
              </label>
              <label>
                Giá (VNĐ)
                <span className="price-input">
                  <input
                    inputMode="numeric"
                    value={formatPrice(plan.price_vnd)}
                    onChange={(e) => updatePlan(index, { price_vnd: Number(e.target.value.replace(/\D/g, "")) })}
                  />
                  <b>đ</b>
                </span>
              </label>
              <label>
                Thời hạn (ngày)
                <input
                  type="number"
                  value={plan.duration_days}
                  onChange={(e) => updatePlan(index, { duration_days: Number(e.target.value) })}
                />
              </label>
              <label>
                Số máy tối đa
                <input
                  type="number"
                  value={plan.max_machines}
                  onChange={(e) => updatePlan(index, { max_machines: Number(e.target.value) })}
                />
              </label>
              <label className="payment-check">
                <input
                  type="checkbox"
                  checked={plan.is_active}
                  onChange={(e) => updatePlan(index, { is_active: e.target.checked })}
                />{" "}
                Hiển thị
              </label>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

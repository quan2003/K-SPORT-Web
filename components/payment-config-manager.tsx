"use client";
import { useEffect, useState } from "react";
import { AdminNoticeModal, normalizeAdminNotice } from "@/components/admin/notice-modal";
import { InvoiceExportModal } from "@/components/admin/invoice-export-modal";
import { DISCOUNT_POLICIES_2027, OFFICIAL_PRICING_PLANS_2027, formatVnd } from "@/lib/pricing-2027";
import {
  PROMOTION_PRESETS,
  applySoftwareDiscountVnd,
  type PromotionOccasion,
  type SeasonalPromotionConfig,
} from "@/lib/promotion-presets";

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

type PromoCodeRow = {
  code: string;
  description?: string | null;
  discount_type: "percent" | "fixed";
  discount_value: number;
  max_uses?: number | null;
  used_count?: number;
  expires_at?: string | null;
  is_active?: boolean;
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
  sort_order?: number;
  features?: string[] | string;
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

const defaultPromotion: SeasonalPromotionConfig = {
  enabled: false,
  occasion: "tet",
  title: PROMOTION_PRESETS.tet.title,
  discountPercent: 15,
  startDate: "",
  endDate: "",
  note: PROMOTION_PRESETS.tet.note,
  updatedAt: "",
};

function isoToViDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function viDateToIso(vi: string): string | null {
  const trimmed = vi.trim();
  if (!trimmed) return "";
  const match = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const d = Number(match[1]);
  const m = Number(match[2]);
  const y = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function ViDateInput({
  value,
  onChange,
  pickerLabel,
}: {
  value: string;
  onChange: (iso: string) => void;
  pickerLabel: string;
}) {
  const [text, setText] = useState(() => isoToViDate(value));
  const [lastPropIso, setLastPropIso] = useState(value);

  if (value !== lastPropIso) {
    setLastPropIso(value);
    setText(isoToViDate(value));
  }

  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
      <input
        type="text"
        inputMode="numeric"
        placeholder="dd/mm/yyyy"
        maxLength={10}
        value={text}
        style={{ paddingRight: 38 }}
        onChange={(e) => {
          let next = e.target.value.replace(/[^0-9/]/g, "");
          if (next.length > text.length) {
            const digits = next.replace(/\D/g, "").slice(0, 8);
            if (digits.length >= 5) {
              next = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
            } else if (digits.length >= 3) {
              next = `${digits.slice(0, 2)}/${digits.slice(2)}`;
            } else if (digits.length === 2 && !next.endsWith("/")) {
              next = `${digits}/`;
            }
          }
          setText(next);
          const parsed = viDateToIso(next);
          if (parsed !== null) {
            setLastPropIso(parsed);
            onChange(parsed);
          }
        }}
        onBlur={() => {
          const parsed = viDateToIso(text);
          if (parsed === null) {
            setText(isoToViDate(value));
          } else {
            setText(isoToViDate(parsed));
          }
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          right: 8,
          width: 26,
          height: 26,
          display: "grid",
          placeItems: "center",
          color: "#475569",
          pointerEvents: "none",
        }}
      >
        <svg viewBox="0 0 24 24" width="16" height="16">
          <rect x="3" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      </span>
      <input
        type="date"
        aria-label={pickerLabel}
        value={value}
        onChange={(e) => {
          const iso = e.target.value;
          setLastPropIso(iso);
          setText(isoToViDate(iso));
          onChange(iso);
        }}
        style={{
          position: "absolute",
          right: 4,
          width: 32,
          height: 32,
          opacity: 0,
          cursor: "pointer",
          padding: 0,
          border: 0,
        }}
      />
    </div>
  );
}

import {
  DEFAULT_PRICE_SCHEDULE,
  markUpFee,
  type PriceScheduleConfig,
} from "@/lib/price-schedule-presets";

export function PaymentConfigManager() {
  const [settings, setSettings] = useState<Settings>(initial);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [promotion, setPromotion] = useState<SeasonalPromotionConfig>(defaultPromotion);
  const [schedule, setSchedule] = useState<PriceScheduleConfig>(DEFAULT_PRICE_SCHEDULE);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [savingPromo, setSavingPromo] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [promoCodes, setPromoCodes] = useState<PromoCodeRow[]>([]);
  const [newPromoCode, setNewPromoCode] = useState({
    code: "",
    discountType: "percent" as "percent" | "fixed",
    discountValue: 10,
    maxUses: "",
    description: "",
  });
  const [savingVoucher, setSavingVoucher] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/price-schedule", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (payload?.schedule) setSchedule(payload.schedule as PriceScheduleConfig);
      })
      .catch(() => {});
  }, []);

  async function saveScheduleOnly() {
    setSavingSchedule(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/price-schedule", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(schedule),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.message || "Không thể lưu lịch giá.");
      if (payload.schedule) setSchedule(payload.schedule as PriceScheduleConfig);
      setMessage(
        schedule.enabled
          ? `Đã lưu: giá ra mắt hiện tại, giá chuẩn (+${schedule.markupPercent}%) áp dụng từ ngày ${schedule.effectiveDate.split("-").reverse().join("/")}.`
          : "Đã lưu cấu hình (đang tắt hiển thị giá chuẩn).",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể lưu lịch giá.");
    } finally {
      setSavingSchedule(false);
    }
  }

  useEffect(() => {
    Promise.allSettled([
      fetch("/api/admin/remote/admin/pricing"),
      fetch("/api/admin/remote/admin/payment-settings"),
      fetch("/api/admin/promotions", { cache: "no-store" }),
      fetch("/api/admin/remote/admin/promo-codes"),
    ])
      .then(async ([plansRes, settingsRes, promoRes, voucherRes]) => {
        if (plansRes.status === "fulfilled" && plansRes.value.ok) {
          const p = await plansRes.value.json();
          setPlans(Array.isArray(p.plans) ? p.plans : []);
        }
        if (settingsRes.status === "fulfilled" && settingsRes.value.ok) {
          const s = await settingsRes.value.json();
          setSettings({ ...initial, ...(s.settings || {}) });
        }
        if (promoRes.status === "fulfilled" && promoRes.value.ok) {
          const pr = await promoRes.value.json();
          if (pr?.promotion) setPromotion(pr.promotion as SeasonalPromotionConfig);
        }
        if (voucherRes.status === "fulfilled" && voucherRes.value.ok) {
          const vc = await voucherRes.value.json();
          if (Array.isArray(vc?.promoCodes)) setPromoCodes(vc.promoCodes as PromoCodeRow[]);
        }
      })
      .catch(() => setMessage("Không tải được cấu hình thanh toán."))
      .finally(() => setLoading(false));
  }, []);

  function updatePlan(index: number, patch: Partial<Plan>) {
    setPlans((current) => current.map((plan, i) => (i === index ? { ...plan, ...patch } : plan)));
  }

  async function applyOfficial2027Plans() {
    const nextPlans: Plan[] = OFFICIAL_PRICING_PLANS_2027.map((item) => ({ ...item }));
    const nextIds = new Set(nextPlans.map((item) => item.id).filter(Boolean));
    const retiredOldPlans: Plan[] = plans
      .filter((item) => item.id && !nextIds.has(item.id) && item.license_type !== "addon")
      .map((item) => ({ ...item, is_active: false }));

    setPlans(nextPlans);
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/remote/admin/pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plans: [...nextPlans, ...retiredOldPlans] }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.message || "Không thể lưu Bảng giá chính thức 2027 lên máy chủ.");
      }
      setMessage("Đã nạp và lưu Bảng giá chính thức 2027 lên máy chủ thành công (các gói cũ đã được ẩn).");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? `Không thể lưu Bảng giá chính thức 2027 lên máy chủ (đã nạp tạm trên giao diện): ${error.message}`
          : "Không thể lưu Bảng giá chính thức 2027 lên máy chủ. Hãy kiểm tra lại kết nối và bấm 'Lưu cấu hình'.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function createVoucher() {
    const cleanCode = newPromoCode.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    if (!cleanCode) {
      setMessage("Vui lòng nhập mã giảm giá (chỉ gồm chữ cái không dấu, số, - hoặc _).");
      return;
    }
    setSavingVoucher(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/remote/admin/promo-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cleanCode,
          discountType: newPromoCode.discountType,
          discountValue: Number(newPromoCode.discountValue) || 0,
          maxUses: newPromoCode.maxUses ? Number(newPromoCode.maxUses) : null,
          description: newPromoCode.description.trim(),
          isActive: true,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.message || "Không thể tạo mã giảm giá.");
      const listRes = await fetch("/api/admin/remote/admin/promo-codes");
      const listData = await listRes.json().catch(() => ({}));
      if (Array.isArray(listData?.promoCodes)) setPromoCodes(listData.promoCodes as PromoCodeRow[]);
      setNewPromoCode({ code: "", discountType: "percent", discountValue: 10, maxUses: "", description: "" });
      setMessage(`Đã tạo mã giảm giá ${cleanCode} thành công.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể tạo mã giảm giá.");
    } finally {
      setSavingVoucher(false);
    }
  }

  async function deleteVoucher(code: string) {
    try {
      const res = await fetch(`/api/admin/remote/admin/promo-codes/${encodeURIComponent(code)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Không thể xóa mã giảm giá.");
      setPromoCodes((prev) => prev.filter((item) => item.code !== code));
      setMessage(`Đã xóa mã giảm giá ${code}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể xóa mã giảm giá.");
    }
  }

  function appendDiscountPolicy2027() {
    setSettings((prev) => ({
      ...prev,
      instructions: DISCOUNT_NOTE_2027,
    }));
    setMessage("Đã cập nhật nội dung Chính sách đồng hành & giảm giá 2027 vào hướng dẫn thanh toán. Bấm 'Lưu cấu hình' để lưu.");
  }

  function selectOccasion(occasion: PromotionOccasion) {
    const preset = PROMOTION_PRESETS[occasion];
    setPromotion((prev) => ({
      ...prev,
      occasion,
      title: preset.title,
      discountPercent: preset.discountPercent,
      startDate: preset.startDate,
      endDate: preset.endDate,
      note: preset.note,
    }));
  }

  async function savePromotionOnly() {
    setSavingPromo(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/promotions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(promotion),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.message || "Không thể lưu khuyến mãi.");
      if (payload.promotion) setPromotion(payload.promotion as SeasonalPromotionConfig);
      setMessage(
        promotion.enabled
          ? `Đã bật "${promotion.title}" (-${promotion.discountPercent}% phí phần mềm) trên trang bảng giá.`
          : "Đã lưu cấu hình khuyến mãi (đang tắt hiển thị công khai).",
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể lưu khuyến mãi.");
    } finally {
      setSavingPromo(false);
    }
  }

  async function save() {
    setSaving(true);
    setMessage("");
    try {
      const [settingsRes, plansRes, promoRes] = await Promise.all([
        fetch("/api/admin/remote/admin/payment-settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(settings),
        }),
        fetch("/api/admin/remote/admin/pricing", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plans: plans.map((plan, index) => ({
              ...plan,
              id: plan.id || `plan_${Date.now()}_${index + 1}`,
              sort_order: plan.sort_order ?? index + 1,
            })),
          }),
        }),
        fetch("/api/admin/promotions", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(promotion),
        }),
      ]);
      if (!settingsRes.ok || !plansRes.ok || !promoRes.ok) throw new Error();
      setMessage("Đã lưu cấu hình thanh toán & khuyến mãi thành công.");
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0 }}>◆ Giá ra mắt &amp; giá chuẩn (tăng giá theo lịch)</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Bảng giá hiện tại là giá ra mắt. Giá chuẩn cao hơn hiển thị gạch ngang kèm ngày áp dụng; đến ngày đó website tự chuyển sang giá chuẩn.
            </p>
          </div>
          <button
            type="button"
            onClick={saveScheduleOnly}
            disabled={savingSchedule}
            style={{ padding: "8px 14px", borderRadius: 6, border: 0, background: "#061a34", color: "#fff", fontWeight: 700, cursor: "pointer" }}
          >
            {savingSchedule ? "Đang lưu…" : "Lưu lịch giá"}
          </button>
        </div>

        <label className="payment-check" style={{ marginBottom: 12, fontWeight: 700, color: "#061a34" }}>
          <input
            type="checkbox"
            checked={schedule.enabled}
            onChange={(e) => setSchedule({ ...schedule, enabled: e.target.checked })}
          />
          <span>Bật hiển thị giá chuẩn (gạch ngang) trên Bảng giá</span>
        </label>

        <div className="payment-settings-grid">
          <label>
            Mức tăng của giá chuẩn so với giá ra mắt (%)
            <input
              type="number"
              min={0}
              max={300}
              value={schedule.markupPercent}
              onChange={(e) =>
                setSchedule({ ...schedule, markupPercent: Math.max(0, Math.min(300, Number(e.target.value) || 0)) })
              }
            />
          </label>
          <label>
            Áp dụng giá chuẩn từ ngày (dd/mm/yyyy)
            <ViDateInput
              value={schedule.effectiveDate}
              onChange={(iso) => setSchedule({ ...schedule, effectiveDate: iso })}
              pickerLabel="Chọn ngày bắt đầu áp dụng giá chuẩn trên lịch"
            />
          </label>
          <label className="payment-wide">
            Ghi chú hiển thị trên bảng giá
            <input
              value={schedule.note}
              onChange={(e) => setSchedule({ ...schedule, note: e.target.value })}
            />
          </label>
        </div>

        <div style={{ marginTop: 12, padding: "10px 12px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 13, color: "#334155" }}>
          <strong>Xem trước (giá chuẩn +{schedule.markupPercent}%): </strong>
          Dưới 150 VĐV:{" "}
          <del style={{ color: "#94a3b8" }}>{formatVnd(markUpFee(1_500_000, schedule.markupPercent))}</del>{" "}
          <strong style={{ color: "#d50b27" }}>1.500.000đ</strong>
          {" · "}
          150–350 VĐV:{" "}
          <del style={{ color: "#94a3b8" }}>{formatVnd(markUpFee(2_000_000, schedule.markupPercent))}</del>{" "}
          <strong style={{ color: "#d50b27" }}>2.000.000đ</strong>
          {" · "}
          351–499 VĐV:{" "}
          <del style={{ color: "#94a3b8" }}>{formatVnd(markUpFee(2_500_000, schedule.markupPercent))}</del>{" "}
          <strong style={{ color: "#d50b27" }}>2.500.000đ</strong>
        </div>
      </section>

      <section className="payment-config-card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0 }}>✦ Khuyến mãi theo dịp (Tết, Trung Thu, Noel…)</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Khi bật, bảng giá 2027 (/coming-soon) sẽ gạch ngang giá niêm yết gốc và hiển thị giá sau ưu đãi thật (chỉ trừ trên phí phần mềm).
            </p>
          </div>
          <button
            type="button"
            onClick={savePromotionOnly}
            disabled={savingPromo}
            style={{ padding: "8px 14px", borderRadius: 6, border: 0, background: "#061a34", color: "#fff", fontWeight: 700, cursor: "pointer" }}
          >
            {savingPromo ? "Đang lưu…" : "Lưu khuyến mãi"}
          </button>
        </div>

        <label className="payment-check" style={{ marginBottom: 12, fontWeight: 700, color: "#061a34" }}>
          <input
            type="checkbox"
            checked={promotion.enabled}
            onChange={(e) => setPromotion({ ...promotion, enabled: e.target.checked })}
          />
          <span>Bật hiển thị chương trình giảm giá này trên Bảng giá &amp; Ước tính chi phí</span>
        </label>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {(Object.entries(PROMOTION_PRESETS) as [PromotionOccasion, (typeof PROMOTION_PRESETS)[PromotionOccasion]][]).map(
            ([key, preset]) => (
              <button
                key={key}
                type="button"
                onClick={() => selectOccasion(key)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: promotion.occasion === key ? "1.5px solid #d50b27" : "1px solid #cbd5e1",
                  background: promotion.occasion === key ? "#fff1f2" : "#f8fafc",
                  color: promotion.occasion === key ? "#b91c1c" : "#334155",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {preset.label}
              </button>
            ),
          )}
        </div>

        <div className="payment-settings-grid">
          <label>
            Tên chương trình ưu đãi
            <input
              value={promotion.title}
              onChange={(e) => setPromotion({ ...promotion, title: e.target.value })}
              placeholder="VD: Ưu đãi Tết Nguyên Đán"
            />
          </label>
          <label>
            Mức giảm trên phí phần mềm (%)
            <input
              type="number"
              min={0}
              max={80}
              value={promotion.discountPercent}
              onChange={(e) =>
                setPromotion({
                  ...promotion,
                  discountPercent: Math.max(0, Math.min(80, Number(e.target.value) || 0)),
                })
              }
            />
          </label>
          <label>
            Từ ngày (ngày/tháng/năm)
            <ViDateInput
              value={promotion.startDate}
              onChange={(iso) => setPromotion({ ...promotion, startDate: iso })}
              pickerLabel="Chọn ngày bắt đầu khuyến mãi trên lịch"
            />
          </label>
          <label>
            Đến ngày (ngày/tháng/năm)
            <ViDateInput
              value={promotion.endDate}
              onChange={(iso) => setPromotion({ ...promotion, endDate: iso })}
              pickerLabel="Chọn ngày kết thúc khuyến mãi trên lịch"
            />
          </label>
          <label className="payment-wide">
            Ghi chú điều kiện hiển thị
            <input
              value={promotion.note}
              onChange={(e) => setPromotion({ ...promotion, note: e.target.value })}
              placeholder="VD: Áp dụng cho giải xác nhận lịch trong dịp Tết."
            />
          </label>
        </div>

        <div style={{ marginTop: 12, padding: "10px 12px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6, fontSize: 13, color: "#334155" }}>
          <strong>Xem trước hiển thị (giảm {promotion.discountPercent}% phí phần mềm): </strong>
          <span>
            Dưới 150 VĐV:{" "}
            <del style={{ color: "#94a3b8" }}>1.500.000đ</del>{" "}
            <strong style={{ color: "#d50b27" }}>{formatVnd(applySoftwareDiscountVnd(1_500_000, promotion.discountPercent))}</strong>
            {" · "}
            150–350 VĐV:{" "}
            <del style={{ color: "#94a3b8" }}>2.000.000đ</del>{" "}
            <strong style={{ color: "#d50b27" }}>{formatVnd(applySoftwareDiscountVnd(2_000_000, promotion.discountPercent))}</strong>
            {" · "}
            Hỗ trợ tại sân (150–350 VĐV):{" "}
            <del style={{ color: "#94a3b8" }}>2.400.000đ</del>{" "}
            <strong style={{ color: "#d50b27" }}>{formatVnd(applySoftwareDiscountVnd(2_000_000, promotion.discountPercent) + 400_000)}</strong>
          </span>
        </div>
      </section>

      <section className="payment-config-card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>◈ Chính sách đồng hành &amp; giảm giá 2027</h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setShowInvoiceModal(true)}
              style={{ padding: "8px 14px", borderRadius: 6, border: "1px solid #dc2626", background: "#dc2626", color: "#ffffff", fontWeight: 700, cursor: "pointer" }}
            >
              🧾 Xuất hóa đơn &amp; Tính ưu đãi
            </button>
            <button type="button" onClick={appendDiscountPolicy2027} style={{ padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#f8fafc", fontWeight: 700, cursor: "pointer" }}>
              Áp dụng ghi chú ưu đãi 2027
            </button>
          </div>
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

      <section className="payment-config-card" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
          <div>
            <h2 style={{ margin: 0 }}>🎟️ Mã giảm giá (Voucher cho app Desktop)</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Khách nhập mã này trong cửa sổ Mua License K-SPORT trên Desktop để tự động trừ tiền trước khi tạo mã QR.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void createVoucher()}
            disabled={savingVoucher}
            style={{ padding: "8px 14px", borderRadius: 6, border: 0, background: "#0f172a", color: "#ffffff", fontWeight: 700, cursor: "pointer" }}
          >
            {savingVoucher ? "Đang tạo…" : "+ Tạo mã giảm giá"}
          </button>
        </div>

        <div className="payment-settings-grid">
          <label>
            Mã giảm giá
            <input
              value={newPromoCode.code}
              onChange={(e) => setNewPromoCode({ ...newPromoCode, code: e.target.value.toUpperCase() })}
              placeholder="VD: KSPORT2027, THANTUONG5"
            />
          </label>
          <label>
            Kiểu giảm
            <select
              value={newPromoCode.discountType}
              onChange={(e) => setNewPromoCode({ ...newPromoCode, discountType: e.target.value === "fixed" ? "fixed" : "percent" })}
            >
              <option value="percent">Giảm theo %</option>
              <option value="fixed">Giảm số tiền cố định (VNĐ)</option>
            </select>
          </label>
          <label>
            {newPromoCode.discountType === "percent" ? "Mức giảm (%)" : "Số tiền giảm (VNĐ)"}
            <input
              type="number"
              min={0}
              max={newPromoCode.discountType === "percent" ? 100 : 50000000}
              value={newPromoCode.discountValue}
              onChange={(e) => setNewPromoCode({ ...newPromoCode, discountValue: Number(e.target.value) || 0 })}
            />
          </label>
          <label>
            Giới hạn lượt dùng (để trống = không giới hạn)
            <input
              type="number"
              min={1}
              value={newPromoCode.maxUses}
              onChange={(e) => setNewPromoCode({ ...newPromoCode, maxUses: e.target.value })}
              placeholder="VD: 1 hoặc 10"
            />
          </label>
          <label>
            Ghi chú ngắn (VD: Khách thân thiết -10%)
            <input
              value={newPromoCode.description}
              onChange={(e) => setNewPromoCode({ ...newPromoCode, description: e.target.value })}
              placeholder="Khách hàng thân thiết giải thứ 3"
            />
          </label>
        </div>

        {promoCodes.length > 0 && (
          <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
            {promoCodes.map((voucher) => (
              <div
                key={voucher.code}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  background: "#f8fafc",
                  fontSize: 13.5,
                }}
              >
                <div>
                  <strong style={{ color: "#0f172a", marginRight: 8 }}>{voucher.code}</strong>
                  <span style={{ color: "#15803d", fontWeight: 700 }}>
                    {voucher.discount_type === "fixed"
                      ? `-${formatVnd(voucher.discount_value)}`
                      : `-${voucher.discount_value}%`}
                  </span>
                  {voucher.description ? <span style={{ color: "#475569", marginLeft: 8 }}>• {voucher.description}</span> : null}
                  <span style={{ color: "#64748b", marginLeft: 8 }}>
                    (Đã dùng: {voucher.used_count || 0}{voucher.max_uses ? `/${voucher.max_uses}` : ""})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteVoucher(voucher.code)}
                  style={{ padding: "5px 10px", borderRadius: 6, border: "1px solid #fecaca", background: "#fef2f2", color: "#b91c1c", fontWeight: 600, cursor: "pointer" }}
                >
                  Xóa
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="payment-plans-heading">
        <h2>◉ Gói License</h2>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" onClick={applyOfficial2027Plans} disabled={saving}>
            {saving ? "Đang nạp & lưu…" : "↻ Nạp Bảng giá chính thức 2027"}
          </button>
          <button
            type="button"
            onClick={() =>
              setPlans([
                ...plans,
                {
                  id: `plan_${Date.now()}`,
                  sort_order: plans.length + 1,
                  name: "Gói mới",
                  description: "",
                  price_vnd: 0,
                  license_type: "tournament",
                  duration_days: 30,
                  max_machines: 1,
                  is_active: true,
                },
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

      {showInvoiceModal && (
        <InvoiceExportModal
          seed={{ customerName: "Khách lẻ", status: "pending" }}
          onClose={() => setShowInvoiceModal(false)}
        />
      )}

      <AdminNoticeModal notice={normalizeAdminNotice(message)} onClose={() => setMessage("")} />
    </section>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { generateQrSvg } from "@/lib/qr-svg";
import {
  buildInvoiceQrPayload,
  buildVietQrUrl,
  printCustomerInvoicePdf,
  type InvoiceBankSettings,
} from "@/lib/invoice-pdf-export";
import {
  calculateInvoiceBreakdown,
  DISCOUNT_POLICIES_2027,
  formatVnd,
  getScaleLabel2027,
  readVietnameseMoney,
  type DeploymentMode,
  type DiscountPolicyId,
} from "@/lib/pricing-2027";

export type InvoiceSeed = {
  orderCode?: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  organization?: string;
  licenseKey?: string;
  planName?: string;
  amountVnd?: number;
  status?: "paid" | "pending";
  createdAt?: string;
  note?: string;
};

type PresetKey = "order" | "u150" | "150_350" | "351_499" | "500_plus" | "custom";

function inferDefaultsFromSeed(seed: InvoiceSeed): {
  preset: PresetKey;
  pricingMode: "matrix_2027" | "manual";
  athletes: number;
  mode: DeploymentMode;
  overrideFee: number;
} {
  const plan = (seed.planName || "").toLowerCase();
  const amt = Number(seed.amountVnd || 0);
  const isOnsite = plan.includes("tại sân") || plan.includes("onsite");

  if (amt > 0) {
    return {
      preset: "order",
      pricingMode: "manual",
      athletes: 250,
      mode: isOnsite ? "onsite" : "self",
      overrideFee: amt,
    };
  }
  if (plan.includes("dưới 150")) {
    return { preset: "u150", pricingMode: "matrix_2027", athletes: 120, mode: isOnsite ? "onsite" : "self", overrideFee: 1_500_000 };
  }
  if (plan.includes("351")) {
    return { preset: "351_499", pricingMode: "matrix_2027", athletes: 400, mode: isOnsite ? "onsite" : "self", overrideFee: 2_500_000 };
  }
  return {
    preset: "150_350",
    pricingMode: "matrix_2027",
    athletes: 250,
    mode: isOnsite ? "onsite" : "self",
    overrideFee: 2_000_000,
  };
}

export function InvoiceExportModal({
  seed,
  onClose,
}: {
  seed: InvoiceSeed;
  onClose: () => void;
}) {
  const inferred = useMemo(() => inferDefaultsFromSeed(seed), [seed]);
  const hasOrderAmount = Number(seed.amountVnd || 0) > 0;

  const [invoiceNumber, setInvoiceNumber] = useState(() => {
    const base = (seed.orderCode || "KS").replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase() || "KS2027";
    return `INV-${base}`;
  });
  const [customerName, setCustomerName] = useState(seed.customerName || "Khách lẻ");
  const [customerPhone, setCustomerPhone] = useState(seed.customerPhone || "");
  const [customerEmail, setCustomerEmail] = useState(seed.customerEmail || "");
  const [organization, setOrganization] = useState(seed.organization || "");
  const [status, setStatus] = useState<"paid" | "pending">(seed.status || "paid");
  const [preset, setPreset] = useState<PresetKey>(inferred.preset);
  const [pricingMode, setPricingMode] = useState<"matrix_2027" | "manual">(inferred.pricingMode);
  const [athletes, setAthletes] = useState<number>(inferred.athletes);
  const [mode, setMode] = useState<DeploymentMode>(inferred.mode);
  const [days, setDays] = useState<number>(1);
  const [secretaries, setSecretaries] = useState<number>(0);
  const [manualSoftwareFee, setManualSoftwareFee] = useState<number>(inferred.overrideFee);
  const [discountPolicy, setDiscountPolicy] = useState<DiscountPolicyId>("none");
  const [customDiscountValue, setCustomDiscountValue] = useState<number>(0);
  const [customDiscountLabel, setCustomDiscountLabel] = useState<string>("");
  const [activePromo, setActivePromo] = useState<{ title: string; discountPercent: number } | null>(null);
  const [note, setNote] = useState(seed.note || "");
  const [includeVietQr, setIncludeVietQr] = useState((seed.status || "paid") === "pending");
  const [bankSettings, setBankSettings] = useState<InvoiceBankSettings | null>(null);
  const [copiedQrText, setCopiedQrText] = useState(false);

  useEffect(() => {
    let cancel = false;
    Promise.allSettled([
      fetch("/api/admin/remote/admin/payment-settings"),
      fetch("/api/promotions", { cache: "no-store" }),
    ])
      .then(async ([bankRes, promoRes]) => {
        if (!cancel && bankRes.status === "fulfilled" && bankRes.value.ok) {
          const payload = await bankRes.value.json().catch(() => null);
          if (payload?.settings) setBankSettings(payload.settings as InvoiceBankSettings);
        }
        if (!cancel && promoRes.status === "fulfilled" && promoRes.value.ok) {
          const promoPayload = await promoRes.value.json().catch(() => null);
          if (promoPayload?.promotion?.enabled && promoPayload?.promotion?.discountPercent > 0) {
            setActivePromo({
              title: String(promoPayload.promotion.title),
              discountPercent: Number(promoPayload.promotion.discountPercent),
            });
          }
        }
      })
      .catch(() => {});
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const applyPreset = (next: PresetKey) => {
    setPreset(next);
    if (next === "order") {
      setPricingMode("manual");
      setManualSoftwareFee(Number(seed.amountVnd || 0));
      setMode("self");
      return;
    }
    if (next === "u150") {
      setPricingMode("matrix_2027");
      setAthletes(120);
      return;
    }
    if (next === "150_350") {
      setPricingMode("matrix_2027");
      setAthletes(250);
      return;
    }
    if (next === "351_499") {
      setPricingMode("matrix_2027");
      setAthletes(400);
      return;
    }
    if (next === "500_plus") {
      setPricingMode("matrix_2027");
      setAthletes((prev) => (prev >= 500 ? prev : 600));
      return;
    }
    setPricingMode("manual");
  };

  const breakdown = useMemo(
    () =>
      calculateInvoiceBreakdown({
        athletes,
        mode,
        days,
        secretaries,
        discountPolicy,
        customDiscountValue,
        customDiscountLabel: customDiscountLabel || undefined,
        overrideSoftwareFee: pricingMode === "manual" ? manualSoftwareFee : null,
      }),
    [athletes, mode, days, secretaries, discountPolicy, customDiscountValue, customDiscountLabel, pricingMode, manualSoftwareFee],
  );

  const invoicePayload = useMemo(
    () => ({
      invoiceNumber: invoiceNumber.trim() || "INV-KS2027",
      orderCode: seed.orderCode || "",
      issuedAt: seed.createdAt || new Date().toISOString(),
      status,
      customerName: customerName.trim() || "Khách lẻ",
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      organization: organization.trim(),
      licenseKey: seed.licenseKey,
      planTitle:
        pricingMode === "manual" && seed.planName
          ? seed.planName
          : `${getScaleLabel2027(athletes)} (${mode === "onsite" ? "Hỗ trợ tại sân" : "Tự vận hành"})`,
      athletes,
      mode,
      days,
      secretaries,
      pricingMode,
      breakdown,
      note: note.trim(),
      bankSettings,
      includeVietQr,
    }),
    [
      invoiceNumber,
      seed.orderCode,
      seed.createdAt,
      seed.licenseKey,
      seed.planName,
      status,
      customerName,
      customerPhone,
      customerEmail,
      organization,
      athletes,
      mode,
      days,
      secretaries,
      pricingMode,
      breakdown,
      note,
      bankSettings,
      includeVietQr,
    ],
  );

  const qrPayload = useMemo(() => buildInvoiceQrPayload(invoicePayload), [invoicePayload]);

  const qrSvg = useMemo(
    () => generateQrSvg(qrPayload, { sizePx: 148, label: "QR Hóa đơn K-SPORT" }),
    [qrPayload],
  );

  const vietQrPreview = useMemo(
    () =>
      includeVietQr || status === "pending"
        ? buildVietQrUrl(bankSettings, breakdown.total, seed.orderCode || invoiceNumber)
        : null,
    [includeVietQr, status, bankSettings, breakdown.total, seed.orderCode, invoiceNumber],
  );

  const copyQrContent = async () => {
    try {
      await navigator.clipboard.writeText(qrPayload);
      setCopiedQrText(true);
      window.setTimeout(() => setCopiedQrText(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div
      className="admin-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="admin-modal-box invoice-modal-box">
        <div className="admin-modal-header">
          <div>
            <h2 id="invoice-modal-title" style={{ margin: 0 }}>
              Xuất Hóa Đơn PDF &amp; Mã QR
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Mã đơn: <strong>{seed.orderCode || "Tạo trực tiếp"}</strong> · Chỉnh bên trái, xem trước &amp; in PDF ở bên phải
            </p>
          </div>
          <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>

        <div className="invoice-modal-grid">
          {/* Cột trái: Thiết lập nhanh */}
          <div className="license-modal-form invoice-modal-controls">
            <div className="invoice-preset-group">
              <span className="invoice-section-label">1. Chọn nhanh gói / mức phí</span>
              <div className="invoice-preset-chips">
                {hasOrderAmount && (
                  <button
                    type="button"
                    className={preset === "order" ? "is-active" : ""}
                    onClick={() => applyPreset("order")}
                  >
                    Theo đơn ({formatVnd(Number(seed.amountVnd || 0))})
                  </button>
                )}
                <button
                  type="button"
                  className={preset === "u150" ? "is-active" : ""}
                  onClick={() => applyPreset("u150")}
                >
                  &lt; 150 VĐV (1,5tr)
                </button>
                <button
                  type="button"
                  className={preset === "150_350" ? "is-active" : ""}
                  onClick={() => applyPreset("150_350")}
                >
                  150–350 VĐV (2tr)
                </button>
                <button
                  type="button"
                  className={preset === "351_499" ? "is-active" : ""}
                  onClick={() => applyPreset("351_499")}
                >
                  351–499 VĐV (2,5tr)
                </button>
                <button
                  type="button"
                  className={preset === "500_plus" ? "is-active" : ""}
                  onClick={() => applyPreset("500_plus")}
                >
                  ≥ 500 VĐV (5k/VĐV)
                </button>
                <button
                  type="button"
                  className={preset === "custom" ? "is-active" : ""}
                  onClick={() => applyPreset("custom")}
                >
                  Nhập số khác
                </button>
              </div>
            </div>

            <div className="form-row-2">
              {pricingMode === "matrix_2027" ? (
                <label>
                  Số lượng VĐV {athletes >= 500 ? "(5.000đ/VĐV)" : "(theo bảng 2027)"}
                  <input
                    type="number"
                    min={1}
                    value={athletes}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value) || 1);
                      setAthletes(val);
                      if (val < 150) setPreset("u150");
                      else if (val <= 350) setPreset("150_350");
                      else if (val <= 499) setPreset("351_499");
                      else setPreset("500_plus");
                    }}
                  />
                </label>
              ) : (
                <label>
                  Phí phần mềm gốc
                  <span className="price-input">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={new Intl.NumberFormat("vi-VN").format(manualSoftwareFee)}
                      onChange={(e) => {
                        setPreset("custom");
                        setManualSoftwareFee(Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0));
                      }}
                    />
                    <b>đ</b>
                  </span>
                </label>
              )}

              <label>
                Hình thức triển khai
                <select value={mode} onChange={(e) => setMode(e.target.value === "onsite" ? "onsite" : "self")}>
                  <option value="self">Tự vận hành</option>
                  <option value="onsite">Hỗ trợ tại sân (+400k ngày đầu)</option>
                </select>
              </label>
            </div>

            <div className="form-row-2">
              <label>
                Số ngày thi đấu
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={days}
                  onChange={(e) => setDays(Math.max(1, Number(e.target.value) || 1))}
                />
              </label>
              <label>
                Thuê thêm thư ký (320k/ngày)
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={secretaries}
                  onChange={(e) => setSecretaries(Math.max(0, Number(e.target.value) || 0))}
                />
              </label>
            </div>

            {activePromo && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "8px 10px", background: "#fff5f6", border: "1px solid #fecdd3", borderRadius: 7, fontSize: 12.5 }}>
                <span>
                  Đang có ưu đãi: <strong>{activePromo.title}</strong> (-{activePromo.discountPercent}% phí phần mềm)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDiscountPolicy("custom_percent");
                    setCustomDiscountValue(activePromo.discountPercent);
                    setCustomDiscountLabel(`${activePromo.title} (-${activePromo.discountPercent}%)`);
                  }}
                  style={{ padding: "5px 10px", border: 0, borderRadius: 5, background: "#d50b27", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}
                >
                  Áp dụng ngay
                </button>
              </div>
            )}

            <div className="form-row-2">
              <label>
                Chính sách ưu đãi 2027
                <select
                  value={discountPolicy}
                  onChange={(e) => {
                    setDiscountPolicy(e.target.value as DiscountPolicyId);
                    setCustomDiscountLabel("");
                  }}
                >
                  {DISCOUNT_POLICIES_2027.map((policy) => (
                    <option key={policy.id} value={policy.id}>
                      {policy.label}
                    </option>
                  ))}
                </select>
              </label>

              {discountPolicy === "custom_percent" ? (
                <label>
                  Phần trăm giảm (%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={customDiscountValue}
                    onChange={(e) => {
                      setCustomDiscountLabel("");
                      setCustomDiscountValue(Math.max(0, Math.min(100, Number(e.target.value) || 0)));
                    }}
                  />
                </label>
              ) : discountPolicy === "custom_fixed" ? (
                <label>
                  Số tiền giảm
                  <span className="price-input">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={new Intl.NumberFormat("vi-VN").format(customDiscountValue)}
                      onChange={(e) =>
                        setCustomDiscountValue(Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0))
                      }
                    />
                    <b>đ</b>
                  </span>
                </label>
              ) : (
                <label>
                  Trạng thái thanh toán
                  <select
                    value={status}
                    onChange={(e) => {
                      const next = e.target.value === "pending" ? "pending" : "paid";
                      setStatus(next);
                      setIncludeVietQr(next === "pending");
                    }}
                  >
                    <option value="paid">Đã thanh toán</option>
                    <option value="pending">Chờ thanh toán</option>
                  </select>
                </label>
              )}
            </div>

            {(discountPolicy === "custom_percent" || discountPolicy === "custom_fixed") && (
              <label>
                Trạng thái thanh toán
                <select
                  value={status}
                  onChange={(e) => {
                    const next = e.target.value === "pending" ? "pending" : "paid";
                    setStatus(next);
                    setIncludeVietQr(next === "pending");
                  }}
                >
                  <option value="paid">Đã thanh toán</option>
                  <option value="pending">Chờ thanh toán</option>
                </select>
              </label>
            )}

            <div className="form-row-2">
              <label>
                Khách hàng / Đơn vị *
                <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
              </label>
              <label>
                Số hóa đơn
                <input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
              </label>
            </div>

            <div className="form-row-2">
              <label>
                Số điện thoại
                <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
              </label>
              <label>
                Email
                <input value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
              </label>
            </div>

            <div className="form-row-2">
              <label>
                Giải đấu / Tổ chức
                <input
                  placeholder="VD: Giải Karate Trẻ Mở Rộng 2027"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                />
              </label>
              <label>
                Ghi chú trên hóa đơn
                <input
                  placeholder="VD: Đã đặt cọc, miễn phí ngày thứ 2..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
            </div>
          </div>

          {/* Cột phải: Xem trước hóa đơn & QR + Nút xuất PDF */}
          <div className="invoice-modal-preview">
            <div className="invoice-preview-head">
              <div>
                <strong>{invoiceNumber || "INV-KS2027"}</strong>
                <span>{customerName || "Khách lẻ"}</span>
              </div>
              <span className={`order-status ${status === "paid" ? "is-paid" : "is-pending"}`}>
                {status === "paid" ? "Đã thanh toán" : "Chờ thanh toán"}
              </span>
            </div>

            <div className="invoice-preview-rows">
              <div>
                <span>Phí phần mềm gốc</span>
                <strong>{formatVnd(breakdown.softwareFee)}</strong>
              </div>
              {breakdown.discountAmount > 0 && (
                <div className="is-discount">
                  <span>Giảm giá ({breakdown.discountLabel})</span>
                  <strong>-{formatVnd(breakdown.discountAmount)}</strong>
                </div>
              )}
              {breakdown.onsiteDayOneFee + breakdown.extraTechFee > 0 && (
                <div>
                  <span>KTV hỗ trợ tại sân</span>
                  <strong>{formatVnd(breakdown.onsiteDayOneFee + breakdown.extraTechFee)}</strong>
                </div>
              )}
              {breakdown.secretaryFee > 0 && (
                <div>
                  <span>Thư ký ({secretaries} người × {days} ngày)</span>
                  <strong>{formatVnd(breakdown.secretaryFee)}</strong>
                </div>
              )}
            </div>

            <div className="invoice-preview-total">
              <span>Tổng thanh toán</span>
              <strong>{formatVnd(breakdown.total)}</strong>
            </div>
            <p className="invoice-preview-words">Bằng chữ: {readVietnameseMoney(breakdown.total)}.</p>

            <div className="invoice-preview-qr-box">
              <div className="invoice-qr-item">
                <div
                  className="invoice-qr-frame"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
                <span>QR Hóa đơn (quét đối chiếu)</span>
                <button type="button" className="invoice-copy-qr-btn" onClick={copyQrContent}>
                  {copiedQrText ? "✓ Đã sao chép nội dung QR" : "Sao chép nội dung QR"}
                </button>
              </div>

              {vietQrPreview && (
                <div className="invoice-qr-item">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={vietQrPreview}
                    alt="Mã VietQR chuyển khoản"
                    className="invoice-vietqr-img"
                  />
                  <span>QR Chuyển khoản VietQR</span>
                </div>
              )}
            </div>

            <label className="invoice-vietqr-toggle">
              <input
                type="checkbox"
                checked={includeVietQr}
                onChange={(e) => setIncludeVietQr(e.target.checked)}
              />
              <span>
                Kèm QR chuyển khoản VietQR
                {!bankSettings?.bank_id || !bankSettings?.account_no
                  ? " (chưa cấu hình STK)"
                  : ` (${bankSettings.bank_id})`}
              </span>
            </label>

            <div className="invoice-preview-actions">
              <button
                type="button"
                className="button red invoice-print-btn"
                onClick={() => printCustomerInvoicePdf(invoicePayload)}
              >
                In / Lưu PDF Hóa Đơn
              </button>
              <button type="button" className="button ghost" onClick={onClose}>
                Đóng
              </button>
            </div>
            <p className="invoice-print-hint">
              Mẹo: Chọn <strong>Lưu dưới dạng PDF (Save as PDF)</strong> và đặt <strong>Màu sắc: Có màu (Color)</strong> để giữ nguyên màu thương hiệu.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

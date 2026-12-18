"use client";

import { useState } from "react";
import { QuickBookingButton } from "@/components/coming-soon/quick-booking-modal";
import { calculateInvoiceBreakdown, calculateSoftwareFee2027, formatVnd, type DeploymentMode } from "@/lib/pricing-2027";
import { markUpFee } from "@/lib/price-schedule-presets";

export type EstimatorPromotion = {
  title: string;
  discountPercent: number;
  note?: string;
} | null;

export function PricingEstimator({
  activePromotion = null,
  feeMarkupPct = 0,
}: {
  activePromotion?: EstimatorPromotion;
  feeMarkupPct?: number;
}) {
  const [athletes, setAthletes] = useState<number>(250);
  const [mode, setMode] = useState<DeploymentMode>("onsite");
  const [days, setDays] = useState<number>(2);
  const [secretaries, setSecretaries] = useState<number>(0);

  const safeAthletes = Math.max(20, Math.min(3000, Number.isFinite(athletes) ? athletes : 20));
  const safeDays = Math.max(1, Math.min(10, Number.isFinite(days) ? days : 1));
  const safeSecretaries = Math.max(0, Math.min(20, Number.isFinite(secretaries) ? secretaries : 0));

  const promoPct = activePromotion?.discountPercent ? Math.max(0, Math.min(80, activePromotion.discountPercent)) : 0;
  const breakdown = calculateInvoiceBreakdown({
    athletes: safeAthletes,
    mode,
    days: safeDays,
    secretaries: safeSecretaries,
    discountPolicy: promoPct > 0 ? "custom_percent" : "none",
    customDiscountValue: promoPct,
    customDiscountLabel: activePromotion ? `${activePromotion.title} (-${promoPct}%)` : undefined,
    overrideSoftwareFee: feeMarkupPct > 0 ? markUpFee(calculateSoftwareFee2027(safeAthletes), feeMarkupPct) : null,
  });
  const {
    softwareFee,
    discountAmount,
    discountLabel,
    onsiteDayOneFee: dayOneOnsiteFee,
    extraTechDays,
    extraTechFee,
    secretaryFee,
    total: totalEstimate,
  } = breakdown;

  const summaryNote = `Dự kiến ${safeAthletes} VĐV · ${mode === "onsite" ? "Hỗ trợ tại sân" : "Tự vận hành"} · ${safeDays} ngày${safeSecretaries > 0 ? ` · ${safeSecretaries} thư ký` : ""} (ước tính ${formatVnd(totalEstimate)})`;

  return (
    <div className="cs-estimator" aria-label="Công cụ ước tính chi phí giải đấu">
      <div className="cs-estimator-head">
        <div>
          <h3>Ước tính nhanh chi phí giải đấu</h3>
          <p>
            Từ 500 VĐV trở lên, phí phần mềm được tính theo đơn giá <strong>5.000đ/VĐV</strong>. Phần mềm từ ngày thứ hai không thu thêm phí.
          </p>
        </div>
      </div>

      <div className="cs-estimator-grid">
        <div className="cs-estimator-controls">
          <div className="cs-est-field">
            <div className="cs-est-label-row">
              <label htmlFor="cs-est-athletes">Số lượng VĐV dự kiến</label>
              <strong className="cs-est-val">{new Intl.NumberFormat("vi-VN").format(safeAthletes)} VĐV</strong>
            </div>
            <div className="cs-est-range-wrap">
              <input
                id="cs-est-athletes"
                type="range"
                min={50}
                max={1500}
                step={10}
                value={Math.min(1500, safeAthletes)}
                onChange={(e) => setAthletes(Number(e.target.value))}
              />
              <input
                type="number"
                aria-label="Nhập số lượng VĐV dự kiến"
                min={20}
                max={3000}
                value={athletes}
                onChange={(e) => setAthletes(Number(e.target.value) || 0)}
                className="cs-est-num"
              />
            </div>
          </div>

          <div className="cs-est-field">
            <span className="cs-est-group-label">Hình thức triển khai</span>
            <div className="cs-est-mode-row" role="radiogroup" aria-label="Hình thức triển khai">
              <button
                type="button"
                role="radio"
                aria-checked={mode === "self"}
                className={`cs-est-mode-btn ${mode === "self" ? "is-active" : ""}`}
                onClick={() => setMode("self")}
              >
                Tự vận hành
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === "onsite"}
                className={`cs-est-mode-btn ${mode === "onsite" ? "is-active" : ""}`}
                onClick={() => setMode("onsite")}
              >
                Hỗ trợ tại sân
              </button>
            </div>
          </div>

          <div className={mode === "onsite" || secretaries > 0 ? "cs-est-row-two" : "cs-est-field"}>
            {(mode === "onsite" || secretaries > 0) && (
              <div className="cs-est-field">
                <label htmlFor="cs-est-days">
                  {mode === "onsite" ? "Hỗ trợ tại sân mấy ngày?" : "Số ngày thuê thư ký"}
                </label>
                <div className="cs-est-stepper">
                  <button
                    type="button"
                    onClick={() => setDays((d) => Math.max(1, d - 1))}
                    aria-label="Giảm số ngày thi đấu"
                  >
                    −
                  </button>
                  <input
                    id="cs-est-days"
                    type="number"
                    min={1}
                    max={10}
                    value={days}
                    onChange={(e) => setDays(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                  />
                  <button
                    type="button"
                    onClick={() => setDays((d) => Math.min(10, d + 1))}
                    aria-label="Tăng số ngày thi đấu"
                  >
                    +
                  </button>
                </div>
                {mode === "onsite" && (
                  <small className="cs-est-day-hint">
                    {safeDays > 1
                      ? `Ngày đầu gồm KTV · thêm ${safeDays - 1} ngày × 400.000đ`
                      : "Đã gồm 01 KTV ngày đầu (+400k/ngày từ ngày thứ 2)"}
                  </small>
                )}
              </div>
            )}

            <div className="cs-est-field">
              <label htmlFor="cs-est-sec">Thuê thêm thư ký (320k/ngày)</label>
              <div className="cs-est-stepper">
                <button
                  type="button"
                  onClick={() => setSecretaries((s) => Math.max(0, s - 1))}
                  aria-label="Giảm số lượng thư ký"
                >
                  −
                </button>
                <input
                  id="cs-est-sec"
                  type="number"
                  min={0}
                  max={20}
                  value={secretaries}
                  onChange={(e) => setSecretaries(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                />
                <button
                  type="button"
                  onClick={() => setSecretaries((s) => Math.min(20, s + 1))}
                  aria-label="Tăng số lượng thư ký"
                >
                  +
                </button>
              </div>
              <small className="cs-est-day-hint">Khuyến nghị 01 thư ký/thảm đấu</small>
            </div>
          </div>
        </div>

        <div className="cs-estimator-summary">
          <div className="cs-est-breakdown">
            <div>
              <span>
                {mode === "onsite"
                  ? "Gói Hỗ trợ tại sân (gồm ngày đầu)"
                  : "Phí phần mềm tự vận hành"}
              </span>
              <strong>{formatVnd(softwareFee + dayOneOnsiteFee)}</strong>
            </div>
            {discountAmount > 0 && (
              <div className="is-free">
                <span>{discountLabel}</span>
                <strong>-{formatVnd(discountAmount)}</strong>
              </div>
            )}
            {mode === "onsite" && extraTechDays > 0 && (
              <div>
                <span>Kỹ thuật viên từ ngày thứ 2 ({extraTechDays} ngày)</span>
                <strong>{formatVnd(extraTechFee)}</strong>
              </div>
            )}
            {safeSecretaries > 0 && (
              <div>
                <span>Nhân sự thư ký ({safeSecretaries} người × {safeDays} ngày)</span>
                <strong>{formatVnd(secretaryFee)}</strong>
              </div>
            )}
            {safeDays > 1 && (
              <div className="is-free">
                <span>Phần mềm từ ngày thứ hai</span>
                <strong>0đ</strong>
              </div>
            )}
          </div>

          <div className="cs-est-total">
            <span>Ước tính tổng chi phí</span>
            <strong>{formatVnd(totalEstimate)}</strong>
          </div>

          <p className="cs-est-disclaimer">
            Chưa gồm ưu đãi 2027 (nếu đủ điều kiện) và chi phí ăn uống, lưu trú, di chuyển đội ngũ K-SPORT (nếu hỗ trợ tại sân).
          </p>

          <QuickBookingButton
            className="cs-button cs-button-primary"
            label="Gửi cấu hình để giữ lịch"
            defaultOrganization={summaryNote}
            defaultMode={mode}
            defaultDays={safeDays}
          />
        </div>
      </div>
    </div>
  );
}


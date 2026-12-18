export type PriceSchedulePhase = "off" | "launch" | "standard";

export type PriceScheduleConfig = {
  enabled: boolean;
  /** Mức tăng của giá chuẩn so với giá ra mắt hiện tại (%), áp dụng trên phí phần mềm. */
  markupPercent: number;
  /** Ngày bắt đầu áp dụng giá chuẩn (YYYY-MM-DD). */
  effectiveDate: string;
  note: string;
  updatedAt: string;
};

export const DEFAULT_PRICE_SCHEDULE: PriceScheduleConfig = {
  enabled: false,
  markupPercent: 50,
  effectiveDate: "",
  note: "Giá ra mắt dành cho giải xác nhận lịch trước ngày áp dụng giá chuẩn.",
  updatedAt: "",
};

/** Làm tròn về bội số 50.000đ cho giá dễ đọc. */
export function markUpFee(feeVnd: number, markupPercent: number): number {
  const pct = Math.max(0, Math.min(300, Number(markupPercent) || 0));
  if (pct === 0) return feeVnd;
  return Math.round((feeVnd * (100 + pct)) / 100 / 50_000) * 50_000;
}

export function getPriceSchedulePhase(config: PriceScheduleConfig, todayIso: string): PriceSchedulePhase {
  if (!config.enabled || !config.effectiveDate || config.markupPercent <= 0) return "off";
  return todayIso >= config.effectiveDate ? "standard" : "launch";
}


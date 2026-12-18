export type PromotionOccasion = "tet" | "trung_thu" | "noel" | "jan_2027" | "custom";

export type SeasonalPromotionConfig = {
  enabled: boolean;
  occasion: PromotionOccasion;
  title: string;
  discountPercent: number;
  startDate: string;
  endDate: string;
  note: string;
  updatedAt: string;
};

export const PROMOTION_PRESETS: Record<
  PromotionOccasion,
  { label: string; title: string; discountPercent: number; startDate: string; endDate: string; note: string }
> = {
  tet: {
    label: "Tết Nguyên Đán",
    title: "Ưu đãi Tết Nguyên Đán",
    discountPercent: 15,
    startDate: "",
    endDate: "",
    note: "Áp dụng trên phí phần mềm cho các giải đấu đăng ký trong dịp Tết.",
  },
  trung_thu: {
    label: "Trung Thu",
    title: "Ưu đãi Mùa Giải Trung Thu",
    discountPercent: 10,
    startDate: "",
    endDate: "",
    note: "Ưu đãi phí phần mềm dành cho các giải phong trào và giải trẻ dịp Trung Thu.",
  },
  noel: {
    label: "Noel / Giáng Sinh",
    title: "Ưu đãi Giáng Sinh (Noel)",
    discountPercent: 15,
    startDate: "",
    endDate: "",
    note: "Ưu đãi cuối năm áp dụng trực tiếp trên phí phần mềm.",
  },
  jan_2027: {
    label: "Tháng 01/2027",
    title: "Ưu đãi Khai Xuân Tháng 01/2027",
    discountPercent: 15,
    startDate: "2027-01-01",
    endDate: "2027-01-31",
    note: "Áp dụng trong tháng 01/2027 khi xác nhận lịch tổ chức giải.",
  },
  custom: {
    label: "Tùy chỉnh dịp khác",
    title: "Chương trình ưu đãi đặc biệt",
    discountPercent: 10,
    startDate: "",
    endDate: "",
    note: "Ưu đãi áp dụng trực tiếp trên phí phần mềm.",
  },
};

export const DEFAULT_PROMOTION: SeasonalPromotionConfig = {
  enabled: false,
  occasion: "tet",
  title: PROMOTION_PRESETS.tet.title,
  discountPercent: 15,
  startDate: "",
  endDate: "",
  note: PROMOTION_PRESETS.tet.note,
  updatedAt: "",
};

export function applySoftwareDiscountVnd(softwareFeeVnd: number, discountPercent: number): number {
  const pct = Math.max(0, Math.min(80, discountPercent));
  return Math.round((softwareFeeVnd * (100 - pct)) / 100);
}


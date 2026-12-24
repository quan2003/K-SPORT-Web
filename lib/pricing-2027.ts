export type DeploymentMode = "self" | "onsite";

export type DiscountPolicyId =
  | "none"
  | "loyal_2"
  | "loyal_3_4"
  | "loyal_5_plus"
  | "multi_2"
  | "multi_3_4"
  | "multi_5_plus"
  | "ref_new"
  | "ref_referrer"
  | "early_2026"
  | "custom_percent"
  | "custom_fixed";

export type DiscountPolicyOption = {
  id: DiscountPolicyId;
  group: "Không ưu đãi" | "Khách hàng thân thiết" | "Đăng ký nhiều giải" | "Giới thiệu đối tác" | "Khác";
  label: string;
  description: string;
  kind: "none" | "percent" | "fixed";
  value: number;
};

export const DISCOUNT_POLICIES_2027: DiscountPolicyOption[] = [
  {
    id: "none",
    group: "Không ưu đãi",
    label: "Không áp dụng giảm giá",
    description: "Áp dụng nguyên giá niêm yết 2027.",
    kind: "none",
    value: 0,
  },
  {
    id: "loyal_2",
    group: "Khách hàng thân thiết",
    label: "Khách hàng thân thiết — Giải thứ 2 (-5%)",
    description: "Giảm 5% phí phần mềm cho giải thứ 2 trong năm 2027.",
    kind: "percent",
    value: 5,
  },
  {
    id: "loyal_3_4",
    group: "Khách hàng thân thiết",
    label: "Khách hàng thân thiết — Giải thứ 3–4 (-10%)",
    description: "Giảm 10% phí phần mềm cho giải thứ 3–4 trong năm 2027.",
    kind: "percent",
    value: 10,
  },
  {
    id: "loyal_5_plus",
    group: "Khách hàng thân thiết",
    label: "Khách hàng thân thiết — Từ giải thứ 5 (-15%)",
    description: "Giảm 15% phí phần mềm từ giải thứ 5 trong năm 2027.",
    kind: "percent",
    value: 15,
  },
  {
    id: "multi_2",
    group: "Đăng ký nhiều giải",
    label: "Đăng ký cùng lúc 2 giải (-5% mỗi giải)",
    description: "Giảm 5% phí phần mềm mỗi giải khi xác nhận lịch & đặt cọc.",
    kind: "percent",
    value: 5,
  },
  {
    id: "multi_3_4",
    group: "Đăng ký nhiều giải",
    label: "Đăng ký cùng lúc 3–4 giải (-10% mỗi giải)",
    description: "Giảm 10% phí phần mềm mỗi giải khi xác nhận lịch & đặt cọc.",
    kind: "percent",
    value: 10,
  },
  {
    id: "multi_5_plus",
    group: "Đăng ký nhiều giải",
    label: "Đăng ký cùng lúc từ 5 giải (-15% mỗi giải)",
    description: "Giảm 15% phí phần mềm mỗi giải khi xác nhận lịch & đặt cọc.",
    kind: "percent",
    value: 15,
  },
  {
    id: "ref_new",
    group: "Giới thiệu đối tác",
    label: "Khách hàng mới được giới thiệu (-5% giải đầu)",
    description: "Giảm 5% phí phần mềm giải đầu tiên cho khách hàng mới được giới thiệu.",
    kind: "percent",
    value: 5,
  },
  {
    id: "ref_referrer",
    group: "Giới thiệu đối tác",
    label: "Người giới thiệu đối tác (-200.000đ)",
    description: "Nhận 200.000đ ưu đãi phí phần mềm cho giải tiếp theo sau khi khách mới thanh toán.",
    kind: "fixed",
    value: 200_000,
  },
  {
    id: "early_2026",
    group: "Khác",
    label: "Đặt lịch sớm trước 01/01/2027 (chính sách 2026)",
    description: "Áp dụng mức ưu đãi đặt lịch sớm cho giải Quý I/2027.",
    kind: "percent",
    value: 10,
  },
  {
    id: "custom_percent",
    group: "Khác",
    label: "Giảm theo % tùy chỉnh (trên phí phần mềm)",
    description: "Nhập phần trăm giảm giá thỏa thuận riêng trên phí phần mềm.",
    kind: "percent",
    value: 0,
  },
  {
    id: "custom_fixed",
    group: "Khác",
    label: "Giảm số tiền cố định (trên phí phần mềm)",
    description: "Nhập số tiền giảm trực tiếp (VNĐ) trên phí phần mềm.",
    kind: "fixed",
    value: 0,
  },
];

export const OFFICIAL_PRICING_PLANS_2027 = [
  {
    id: "plan_2027_u150_self",
    sort_order: 1,
    name: "Dưới 150 VĐV — Tự vận hành",
    description: "Phí phần mềm / giải (dưới 150 VĐV, tự thiết lập & điều hành)",
    price_vnd: 1_500_000,
    license_type: "tournament",
    duration_days: 30,
    max_machines: 2,
    is_active: true,
  },
  {
    id: "plan_2027_u150_onsite",
    sort_order: 2,
    name: "Dưới 150 VĐV — Hỗ trợ tại sân (1 ngày)",
    description: "Phần mềm + 01 kỹ thuật viên ngày thi đấu đầu tiên",
    price_vnd: 1_900_000,
    license_type: "tournament",
    duration_days: 30,
    max_machines: 3,
    is_active: true,
  },
  {
    id: "plan_2027_150_350_self",
    sort_order: 3,
    name: "150–350 VĐV — Tự vận hành",
    description: "Phí phần mềm / giải (150–350 VĐV, tự thiết lập & điều hành)",
    price_vnd: 2_000_000,
    license_type: "tournament",
    duration_days: 30,
    max_machines: 3,
    is_active: true,
  },
  {
    id: "plan_2027_150_350_onsite",
    sort_order: 4,
    name: "150–350 VĐV — Hỗ trợ tại sân (1 ngày)",
    description: "Phần mềm + 01 kỹ thuật viên ngày thi đấu đầu tiên (mức phổ biến)",
    price_vnd: 2_400_000,
    license_type: "tournament",
    duration_days: 30,
    max_machines: 4,
    is_active: true,
  },
  {
    id: "plan_2027_351_499_self",
    sort_order: 5,
    name: "351–499 VĐV — Tự vận hành",
    description: "Phí phần mềm / giải (351–499 VĐV, tự thiết lập & điều hành)",
    price_vnd: 2_500_000,
    license_type: "tournament",
    duration_days: 30,
    max_machines: 4,
    is_active: true,
  },
  {
    id: "plan_2027_351_499_onsite",
    sort_order: 6,
    name: "351–499 VĐV — Hỗ trợ tại sân (1 ngày)",
    description: "Phần mềm + 01 kỹ thuật viên ngày thi đấu đầu tiên",
    price_vnd: 2_900_000,
    license_type: "tournament",
    duration_days: 30,
    max_machines: 5,
    is_active: true,
  },
  {
    id: "plan_2027_500_700_self",
    sort_order: 7,
    name: "500–700 VĐV — Tự vận hành (từ 5.000đ/VĐV)",
    description: "Xác định theo số lượng VĐV thực tế (2.500.000–3.500.000đ)",
    price_vnd: 2_500_000,
    license_type: "tournament",
    duration_days: 30,
    max_machines: 6,
    is_active: true,
  },
  {
    id: "plan_2027_500_700_onsite",
    sort_order: 8,
    name: "500–700 VĐV — Hỗ trợ tại sân (1 ngày)",
    description: "Phần mềm theo VĐV thực tế + 01 kỹ thuật viên ngày đầu (2.900.000–3.900.000đ)",
    price_vnd: 2_900_000,
    license_type: "tournament",
    duration_days: 30,
    max_machines: 6,
    is_active: true,
  },
] as const;

export function calculateSoftwareFee2027(athletes: number): number {
  const safe = Math.max(1, Math.round(Number(athletes) || 0));
  if (safe < 150) return 1_500_000;
  if (safe <= 350) return 2_000_000;
  if (safe <= 499) return 2_500_000;
  return safe * 5_000;
}

export function getScaleLabel2027(athletes: number): string {
  if (athletes < 150) return "Dưới 150 VĐV";
  if (athletes <= 350) return "150–350 VĐV";
  if (athletes <= 499) return "351–499 VĐV";
  if (athletes <= 700) return `500–700 VĐV (${athletes} VĐV)`;
  if (athletes <= 1000) return `701–1.000 VĐV (${athletes} VĐV)`;
  return `Trên 1.000 VĐV (${athletes} VĐV)`;
}

export function calculateDiscountAmount(
  softwareFee: number,
  policyId: DiscountPolicyId,
  customValue = 0,
  customLabel?: string,
): { discountAmount: number; label: string } {
  const policy = DISCOUNT_POLICIES_2027.find((p) => p.id === policyId) || DISCOUNT_POLICIES_2027[0];
  if (policy.kind === "none") return { discountAmount: 0, label: policy.label };
  if (policy.id === "custom_percent") {
    const pct = Math.max(0, Math.min(100, Number(customValue) || 0));
    return {
      discountAmount: Math.round((softwareFee * pct) / 100),
      label: customLabel?.trim() || `Giảm ${pct}% phí phần mềm (thỏa thuận riêng)`,
    };
  }
  if (policy.id === "custom_fixed") {
    const amt = Math.max(0, Math.min(softwareFee, Math.round(Number(customValue) || 0)));
    return {
      discountAmount: amt,
      label: `Giảm trực tiếp ${formatVnd(amt)} trên phí phần mềm`,
    };
  }
  if (policy.kind === "percent") {
    return {
      discountAmount: Math.round((softwareFee * policy.value) / 100),
      label: policy.label,
    };
  }
  return {
    discountAmount: Math.min(softwareFee, policy.value),
    label: policy.label,
  };
}

export type InvoiceCalculationInput = {
  athletes: number;
  mode: DeploymentMode;
  days: number;
  secretaries: number;
  discountPolicy: DiscountPolicyId;
  customDiscountValue?: number;
  customDiscountLabel?: string;
  overrideSoftwareFee?: number | null;
};

export type InvoiceCalculationResult = {
  softwareFee: number;
  discountAmount: number;
  discountLabel: string;
  softwareAfterDiscount: number;
  onsiteDayOneFee: number;
  extraTechDays: number;
  extraTechFee: number;
  secretaryFee: number;
  total: number;
};

export function calculateInvoiceBreakdown(input: InvoiceCalculationInput): InvoiceCalculationResult {
  const days = Math.max(1, Math.round(input.days || 1));
  const secretaries = Math.max(0, Math.round(input.secretaries || 0));
  const softwareFee =
    typeof input.overrideSoftwareFee === "number" && input.overrideSoftwareFee >= 0
      ? Math.round(input.overrideSoftwareFee)
      : calculateSoftwareFee2027(input.athletes);

  const { discountAmount, label } = calculateDiscountAmount(
    softwareFee,
    input.discountPolicy,
    input.customDiscountValue,
    input.customDiscountLabel,
  );
  const softwareAfterDiscount = Math.max(0, softwareFee - discountAmount);
  const onsiteDayOneFee = input.mode === "onsite" ? 400_000 : 0;
  const extraTechDays = input.mode === "onsite" ? Math.max(0, days - 1) : 0;
  const extraTechFee = extraTechDays * 400_000;
  const secretaryFee = secretaries * days * 320_000;
  const total = softwareAfterDiscount + onsiteDayOneFee + extraTechFee + secretaryFee;

  return {
    softwareFee,
    discountAmount,
    discountLabel: label,
    softwareAfterDiscount,
    onsiteDayOneFee,
    extraTechDays,
    extraTechFee,
    secretaryFee,
    total,
  };
}

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount || 0))}đ`;
}

export function readVietnameseMoney(amount: number): string {
  const value = Math.round(Math.max(0, amount || 0));
  if (value === 0) return "Không đồng";
  const digits = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
  const units = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ"];

  const readTriple = (n: number, full: boolean): string => {
    const h = Math.floor(n / 100);
    const t = Math.floor((n % 100) / 10);
    const o = n % 10;
    const parts: string[] = [];
    if (h > 0 || full) {
      parts.push(`${digits[h]} trăm`);
    }
    if (t > 1) {
      parts.push(`${digits[t]} mươi`);
      if (o === 1) parts.push("mốt");
      else if (o === 4) parts.push("tư");
      else if (o === 5) parts.push("lăm");
      else if (o > 0) parts.push(digits[o]);
    } else if (t === 1) {
      parts.push("mười");
      if (o === 5) parts.push("lăm");
      else if (o > 0) parts.push(digits[o]);
    } else if (o > 0) {
      if (h > 0 || full) parts.push("linh");
      parts.push(digits[o]);
    }
    return parts.join(" ");
  };

  const groups: number[] = [];
  let rem = value;
  while (rem > 0) {
    groups.push(rem % 1000);
    rem = Math.floor(rem / 1000);
  }

  const out: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const full = i < groups.length - 1;
    out.push(`${readTriple(g, full)} ${units[i]}`.trim());
  }
  const text = `${out.join(" ")} đồng`.replace(/\s+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}


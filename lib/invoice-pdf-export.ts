"use client";

import { escapeHtml } from "@/lib/btc-pdf-export";
import { generateQrSvg } from "@/lib/qr-svg";
import {
  formatVnd,
  getScaleLabel2027,
  readVietnameseMoney,
  type DeploymentMode,
  type InvoiceCalculationResult,
} from "@/lib/pricing-2027";

export type InvoiceBankSettings = {
  bank_id?: string;
  account_no?: string;
  account_name?: string;
  qr_template?: string;
  contact_phone?: string;
  contact_email?: string;
};

export type CustomerInvoicePayload = {
  invoiceNumber: string;
  orderCode: string;
  issuedAt: string;
  status: "paid" | "pending";
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  organization?: string;
  licenseKey?: string;
  planTitle: string;
  athletes: number;
  mode: DeploymentMode;
  days: number;
  secretaries: number;
  pricingMode: "matrix_2027" | "manual";
  breakdown: InvoiceCalculationResult;
  note?: string;
  bankSettings?: InvoiceBankSettings | null;
  includeVietQr?: boolean;
};

export function buildVietQrUrl(
  bank: InvoiceBankSettings | null | undefined,
  amount: number,
  addInfo: string,
): string | null {
  const bankId = bank?.bank_id?.trim();
  const accountNo = bank?.account_no?.trim();
  if (!bankId || !accountNo || amount <= 0) return null;
  const template = bank?.qr_template?.trim() || "compact2";
  const params = new URLSearchParams({
    amount: String(Math.round(amount)),
    addInfo: addInfo.slice(0, 50),
  });
  if (bank?.account_name?.trim()) {
    params.set("accountName", bank.account_name.trim());
  }
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNo)}-${encodeURIComponent(template)}.png?${params.toString()}`;
}

export function buildInvoiceQrPayload(data: CustomerInvoicePayload): string {
  const lines = [
    "HOA DON K-SPORT",
    `So: ${data.invoiceNumber}`,
    `Don: ${data.orderCode || "Truc tiep"}`,
    `KH: ${(data.customerName || "Khach le").trim().slice(0, 48)}`,
    `Tong: ${formatVnd(data.breakdown.total)}`,
    `TT: ${data.status === "paid" ? "Da thanh toan" : "Cho thanh toan"}`,
    "https://k-sport.net",
  ];
  return lines.join("\n");
}

export function printCustomerInvoicePdf(data: CustomerInvoicePayload) {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://k-sport.net";
  const logoUrl = `${origin}/images/logo-header.png`;
  const qrPayload = buildInvoiceQrPayload(data);
  const qrSvg = generateQrSvg(qrPayload, {
    sizePx: 140,
    label: `Mã QR hóa đơn ${data.invoiceNumber}`,
  });

  const vietQrUrl = buildVietQrUrl(
    data.bankSettings,
    data.breakdown.total,
    data.orderCode || data.invoiceNumber,
  );

  const issuedFormatted = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(data.issuedAt));

  const scaleSummary =
    data.pricingMode === "matrix_2027"
      ? `${getScaleLabel2027(data.athletes)} · ${data.mode === "onsite" ? "Hỗ trợ tại sân" : "Tự vận hành"} (${data.days} ngày)`
      : data.planTitle;

  const lineItems: Array<{ name: string; detail: string; qty: string; unitPrice: string; total: string; isDiscount?: boolean }> = [
    {
      name: data.pricingMode === "matrix_2027" ? `Phí phần mềm K-SPORT (${getScaleLabel2027(data.athletes)})` : data.planTitle,
      detail: data.pricingMode === "matrix_2027" && data.athletes >= 500
        ? `Tính theo đơn giá 5.000đ/VĐV × ${new Intl.NumberFormat("vi-VN").format(data.athletes)} VĐV · Phần mềm từ ngày 2: 0đ`
        : "Thu một lần cho toàn bộ giải đấu (phần mềm từ ngày thứ hai không thu thêm phí)",
      qty: "1 giải",
      unitPrice: formatVnd(data.breakdown.softwareFee),
      total: formatVnd(data.breakdown.softwareFee),
    },
  ];

  if (data.breakdown.discountAmount > 0) {
    lineItems.push({
      name: "Ưu đãi chính sách đồng hành 2027",
      detail: `${data.breakdown.discountLabel} (chỉ áp dụng trên phí phần mềm)`,
      qty: "1",
      unitPrice: `-${formatVnd(data.breakdown.discountAmount)}`,
      total: `-${formatVnd(data.breakdown.discountAmount)}`,
      isDiscount: true,
    });
  }

  if (data.breakdown.onsiteDayOneFee > 0) {
    lineItems.push({
      name: "Kỹ thuật viên hỗ trợ tại sân (Ngày thi đấu đầu tiên)",
      detail: "Thiết lập hệ thống trực tiếp & xử lý kỹ thuật tại nhà thi đấu",
      qty: "1 ngày",
      unitPrice: formatVnd(data.breakdown.onsiteDayOneFee),
      total: formatVnd(data.breakdown.onsiteDayOneFee),
    });
  }

  if (data.breakdown.extraTechDays > 0) {
    lineItems.push({
      name: "Kỹ thuật viên từ ngày thi đấu thứ hai",
      detail: "400.000đ/ngày theo số ngày thi đấu thực tế",
      qty: `${data.breakdown.extraTechDays} ngày`,
      unitPrice: "400.000đ",
      total: formatVnd(data.breakdown.extraTechFee),
    });
  }

  if (data.secretaries > 0 && data.breakdown.secretaryFee > 0) {
    lineItems.push({
      name: "Nhân sự thư ký thảm đấu",
      detail: `320.000đ/người/ngày × ${data.secretaries} người × ${data.days} ngày`,
      qty: `${data.secretaries * data.days} công`,
      unitPrice: "320.000đ",
      total: formatVnd(data.breakdown.secretaryFee),
    });
  }

  const rowsHtml = lineItems
    .map(
      (item, idx) => `
      <tr class="${item.isDiscount ? "row-discount" : ""}">
        <td class="text-center">${idx + 1}</td>
        <td>
          <strong>${escapeHtml(item.name)}</strong>
          <div class="item-sub">${escapeHtml(item.detail)}</div>
        </td>
        <td class="text-center">${escapeHtml(item.qty)}</td>
        <td class="text-right tabular">${escapeHtml(item.unitPrice)}</td>
        <td class="text-right tabular bold">${escapeHtml(item.total)}</td>
      </tr>`,
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Hóa đơn ${escapeHtml(data.invoiceNumber)} - ${escapeHtml(data.customerName)}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm 14mm; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      font-size: 13px;
      line-height: 1.45;
    }
    .inv-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      border-bottom: 3px solid #061a34;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .inv-brand img {
      height: 44px;
      width: auto;
      display: block;
      margin-bottom: 6px;
    }
    .inv-brand p {
      margin: 0;
      font-size: 11.5px;
      color: #475569;
    }
    .inv-meta {
      text-align: right;
    }
    .inv-title {
      margin: 0 0 6px;
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.02em;
      color: #061a34;
      text-transform: uppercase;
    }
    .inv-meta-line {
      font-size: 12px;
      color: #334155;
      margin: 2px 0;
    }
    .inv-badge {
      display: inline-block;
      margin-top: 6px;
      padding: 3px 10px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      border-radius: 3px;
    }
    .inv-badge.paid { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
    .inv-badge.pending { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }

    .inv-parties {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 16px;
      margin-bottom: 18px;
    }
    .inv-box {
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      padding: 12px 14px;
    }
    .inv-box h2 {
      margin: 0 0 8px;
      font-size: 11.5px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #073b7a;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 5px;
    }
    .inv-kv {
      margin: 4px 0;
      font-size: 12.5px;
    }
    .inv-kv span { color: #475569; }
    .inv-kv strong { color: #061a34; }
    .inv-kv code {
      font-family: Consolas, monospace;
      font-size: 11px;
      background: #e2e8f0;
      padding: 1px 5px;
      word-break: break-all;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      font-size: 12.5px;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 8px 10px;
      vertical-align: top;
    }
    th {
      background: #061a34;
      color: #ffffff;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 11px;
      letter-spacing: 0.04em;
    }
    .item-sub {
      font-size: 11px;
      color: #475569;
      margin-top: 2px;
    }
    .row-discount td {
      background: #fef2f2;
      color: #b91c1c;
    }
    .row-discount .item-sub {
      color: #991b1b;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .bold { font-weight: 700; }
    .tabular { font-variant-numeric: tabular-nums; white-space: nowrap; }

    .inv-totals-qr {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 20px;
      align-items: start;
      margin-top: 12px;
    }
    .inv-summary {
      border: 1px solid #cbd5e1;
      padding: 12px 14px;
      background: #ffffff;
    }
    .inv-summary-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 13px;
    }
    .inv-summary-total {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-top: 2px solid #061a34;
      margin-top: 8px;
      padding-top: 10px;
      font-size: 16px;
      font-weight: 800;
      color: #d50b27;
    }
    .inv-words {
      margin: 8px 0 0;
      font-size: 12px;
      font-style: italic;
      color: #334155;
    }
    .inv-note {
      margin: 10px 0 0;
      padding: 8px 10px;
      background: #f8fafc;
      border-left: 3px solid #073b7a;
      font-size: 11.5px;
      color: #334155;
    }

    .inv-qr-group {
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }
    .inv-qr-card {
      border: 1px solid #cbd5e1;
      padding: 10px;
      text-align: center;
      background: #ffffff;
      width: 158px;
    }
    .inv-qr-card img,
    .inv-qr-card svg {
      display: block;
      margin: 0 auto 6px;
      width: 124px;
      height: 124px;
      object-fit: contain;
    }
    .inv-qr-title {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      color: #061a34;
      margin-bottom: 2px;
    }
    .inv-qr-sub {
      font-size: 10px;
      color: #475569;
      line-height: 1.3;
    }

    .inv-terms {
      margin-top: 16px;
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      font-size: 11px;
      color: #475569;
      display: flex;
      justify-content: space-between;
      gap: 20px;
    }
    .inv-sign {
      text-align: center;
      min-width: 180px;
      color: #061a34;
    }
  </style>
</head>
<body>
  <header class="inv-header">
    <div class="inv-brand">
      <img src="${escapeHtml(logoUrl)}" alt="K-SPORT" />
      <p>Hệ thống quản lý &amp; điều hành giải đấu Karate K-SPORT</p>
      <p>Website: k-sport.net · Hotline/Zalo: ${escapeHtml(data.bankSettings?.contact_phone || "0336 440 523")} · Email: ${escapeHtml(data.bankSettings?.contact_email || "lienhe@k-sport.net")}</p>
    </div>
    <div class="inv-meta">
      <h1 class="inv-title">Hóa Đơn Dịch Vụ</h1>
      <div class="inv-meta-line">Số hóa đơn: <strong>${escapeHtml(data.invoiceNumber)}</strong></div>
      <div class="inv-meta-line">Mã đơn hàng: <strong>${escapeHtml(data.orderCode || "Tạo trực tiếp")}</strong></div>
      <div class="inv-meta-line">Ngày lập: <strong>${escapeHtml(issuedFormatted)}</strong></div>
      <span class="inv-badge ${data.status}">${data.status === "paid" ? "Đã thanh toán" : "Chờ thanh toán"}</span>
    </div>
  </header>

  <section class="inv-parties">
    <div class="inv-box">
      <h2>Thông tin khách hàng</h2>
      <div class="inv-kv"><span>Khách hàng / Đơn vị: </span><strong>${escapeHtml(data.customerName || "Khách lẻ")}</strong></div>
      ${data.organization ? `<div class="inv-kv"><span>Giải đấu / Tổ chức: </span><strong>${escapeHtml(data.organization)}</strong></div>` : ""}
      <div class="inv-kv"><span>Số điện thoại: </span><strong>${escapeHtml(data.customerPhone || "—")}</strong></div>
      <div class="inv-kv"><span>Email: </span><strong>${escapeHtml(data.customerEmail || "—")}</strong></div>
    </div>
    <div class="inv-box">
      <h2>Thông tin gói &amp; License</h2>
      <div class="inv-kv"><span>Phương án: </span><strong>${escapeHtml(scaleSummary)}</strong></div>
      <div class="inv-kv"><span>Số ngày thi đấu: </span><strong>${data.days} ngày</strong></div>
      ${data.licenseKey ? `<div class="inv-kv"><span>License Key: </span><code>${escapeHtml(data.licenseKey.slice(0, 32))}${data.licenseKey.length > 32 ? "…" : ""}</code></div>` : ""}
      ${data.bankSettings?.bank_id && data.bankSettings?.account_no ? `<div class="inv-kv"><span>Tài khoản nhận: </span><strong>${escapeHtml(data.bankSettings.bank_id)} · ${escapeHtml(data.bankSettings.account_no)}</strong></div>` : ""}
    </div>
  </section>

  <table>
    <thead>
      <tr>
        <th style="width: 40px;">STT</th>
        <th>Hạng mục dịch vụ</th>
        <th style="width: 78px;">Số lượng</th>
        <th style="width: 112px;">Đơn giá</th>
        <th style="width: 118px;">Thành tiền</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <section class="inv-totals-qr">
    <div>
      <div class="inv-summary">
        <div class="inv-summary-row">
          <span>Phí phần mềm gốc</span>
          <strong class="tabular">${escapeHtml(formatVnd(data.breakdown.softwareFee))}</strong>
        </div>
        ${
          data.breakdown.discountAmount > 0
            ? `<div class="inv-summary-row" style="color: #b91c1c;">
                 <span>Giảm giá (${escapeHtml(data.breakdown.discountLabel)})</span>
                 <strong class="tabular">-${escapeHtml(formatVnd(data.breakdown.discountAmount))}</strong>
               </div>`
            : ""
        }
        ${
          data.breakdown.onsiteDayOneFee + data.breakdown.extraTechFee > 0
            ? `<div class="inv-summary-row">
                 <span>Kỹ thuật viên hỗ trợ tại sân</span>
                 <strong class="tabular">${escapeHtml(formatVnd(data.breakdown.onsiteDayOneFee + data.breakdown.extraTechFee))}</strong>
               </div>`
            : ""
        }
        ${
          data.breakdown.secretaryFee > 0
            ? `<div class="inv-summary-row">
                 <span>Nhân sự thư ký thảm đấu</span>
                 <strong class="tabular">${escapeHtml(formatVnd(data.breakdown.secretaryFee))}</strong>
               </div>`
            : ""
        }
        <div class="inv-summary-total">
          <span>Tổng cộng thanh toán</span>
          <span class="tabular">${escapeHtml(formatVnd(data.breakdown.total))}</span>
        </div>
        <p class="inv-words">Bằng chữ: ${escapeHtml(readVietnameseMoney(data.breakdown.total))}.</p>
      </div>

      ${data.note ? `<div class="inv-note"><strong>Ghi chú:</strong> ${escapeHtml(data.note)}</div>` : ""}
    </div>

    <div class="inv-qr-group">
      ${
        vietQrUrl && (data.status !== "paid" || data.includeVietQr)
          ? `<div class="inv-qr-card">
               <img src="${escapeHtml(vietQrUrl)}" alt="Mã VietQR thanh toán" />
               <div class="inv-qr-title">QR Chuyển khoản</div>
               <div class="inv-qr-sub">${escapeHtml(data.bankSettings?.bank_id || "")} · ${escapeHtml(data.bankSettings?.account_no || "")}<br />${escapeHtml(data.bankSettings?.account_name || "")}</div>
             </div>`
          : ""
      }
      <div class="inv-qr-card">
        ${qrSvg}
        <div class="inv-qr-title">QR Hóa đơn</div>
        <div class="inv-qr-sub">Mã: ${escapeHtml(data.orderCode || data.invoiceNumber)}<br />Quét để đối chiếu thông tin</div>
      </div>
    </div>
  </section>

  <footer class="inv-terms">
    <div>
      <strong>Lưu ý áp dụng:</strong> Phí phần mềm thu 01 lần cho toàn bộ giải đấu. Ưu đãi chỉ áp dụng trên phí phần mềm và không cộng dồn. Chi phí ăn uống, lưu trú, di chuyển đội ngũ hỗ trợ tại sân (nếu có) do BTC bố trí hoặc thanh toán.
    </div>
    <div class="inv-sign">
      <strong>ĐẠI DIỆN K-SPORT</strong>
      <div style="margin-top: 28px; font-style: italic; color: #64748b;">(Xác nhận điện tử)</div>
    </div>
  </footer>
</body>
</html>`;

  const printFrame = document.createElement("iframe");
  printFrame.style.position = "fixed";
  printFrame.style.right = "0";
  printFrame.style.bottom = "0";
  printFrame.style.width = "0";
  printFrame.style.height = "0";
  printFrame.style.border = "0";
  document.body.appendChild(printFrame);

  const frameDoc = printFrame.contentDocument || printFrame.contentWindow?.document;
  if (!frameDoc || !printFrame.contentWindow) {
    document.body.removeChild(printFrame);
    return;
  }

  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();

  // Wait briefly for logo / optional VietQR image so print preview renders cleanly
  const cleanup = () => {
    if (printFrame.parentNode) printFrame.parentNode.removeChild(printFrame);
  };

  const triggerPrint = () => {
    const win = printFrame.contentWindow;
    if (!win) {
      cleanup();
      return;
    }
    win.addEventListener("afterprint", cleanup, { once: true });
    win.focus();
    win.print();
    // Fallback cleanup if browser omits afterprint event
    window.setTimeout(cleanup, 60_000);
  };

  const images = Array.from(frameDoc.images || []);
  if (images.length === 0) {
    window.setTimeout(triggerPrint, 250);
    return;
  }

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    window.setTimeout(triggerPrint, 180);
  };

  Promise.all(
    images.map(
      (img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
            }),
    ),
  ).then(finish);

  window.setTimeout(finish, 2_200);
}


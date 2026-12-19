"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const CONTACT_EMAIL = "lienhe@k-sport.net";
const ZALO_URL = "https://zalo.me/0336440523";

export function QuickBookingButton({
  className = "cs-button cs-button-primary",
  label = "Đăng ký giữ lịch ưu đãi",
  defaultOrganization = "",
  defaultMode = "self",
  defaultDays = 1,
}: {
  className?: string;
  label?: string;
  defaultOrganization?: string;
  defaultMode?: "self" | "onsite";
  defaultDays?: number;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState(defaultOrganization);
  const [mode, setMode] = useState<"self" | "onsite">(defaultMode);
  const [days, setDays] = useState<number>(defaultDays);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const titleId = useId();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => nameInputRef.current?.focus(), 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setError("");
        setNotice("");
        window.setTimeout(() => triggerRef.current?.focus(), 10);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const closeModal = () => {
    setOpen(false);
    setError("");
    setNotice("");
    window.setTimeout(() => triggerRef.current?.focus(), 10);
  };

  const buildSummary = () => {
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanOrg = organization.trim() || "Chưa cung cấp";
    const safeDays = Math.max(1, Math.min(15, Number(days) || 1));
    const modeLine =
      mode === "onsite"
        ? `Hỗ trợ tại sân (${safeDays} ngày${safeDays > 1 ? ` · thêm ${safeDays - 1} ngày KTV × 400.000đ` : ""})`
        : "Tự vận hành";
    return {
      subject: `[K-SPORT 2027] Giữ lịch ưu đãi - ${cleanOrg !== "Chưa cung cấp" ? cleanOrg : cleanName}`,
      body: [
        "YÊU CẦU GIỮ LỊCH ƯU ĐÃI K-SPORT 2027",
        "",
        `- Họ và tên: ${cleanName}`,
        `- Số điện thoại / Zalo: ${cleanPhone}`,
        `- Hình thức dự kiến: ${modeLine}`,
        `- Đơn vị / Giải dự kiến: ${cleanOrg}`,
        "",
        "Gửi từ trang giới thiệu K-SPORT 2027.",
      ].join("\n"),
    };
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError("Vui lòng nhập họ tên và số điện thoại liên hệ.");
      return;
    }
    setError("");
    const { subject, body } = buildSummary();
    setNotice(`Đang mở ứng dụng email để gửi thông tin tới ${CONTACT_EMAIL}.`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleOpenZalo = () => {
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanOrg = organization.trim();
    const safeDays = Math.max(1, Math.min(15, Number(days) || 1));
    const modeLabel = mode === "onsite" ? `Hỗ trợ tại sân (${safeDays} ngày)` : "Tự vận hành";
    if (cleanName || cleanPhone || cleanOrg) {
      const text = `Đăng ký giữ lịch K-SPORT 2027 - ${cleanName || "Khách hàng"} (${cleanPhone || "SĐT"}) - ${modeLabel} - ${cleanOrg || "Đơn vị"}`;
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
        setNotice("Đã sao chép nhanh thông tin đăng ký để bạn dán vào khung chat Zalo.");
      }
    }
    window.open(ZALO_URL, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={className}
        onClick={() => {
          if (defaultOrganization) setOrganization(defaultOrganization);
          setMode(defaultMode);
          setDays(defaultDays);
          setOpen(true);
        }}
      >
        <span>{label}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="cs-modal-backdrop"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div
              className="cs-modal-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
            >
              <div className="cs-modal-head">
                <div>
                  <h2 id={titleId} className="cs-modal-title">
                    Giữ lịch ưu đãi 2026
                  </h2>
                  <p className="cs-modal-sub">
                    Điền thông tin ngắn gọn để mở email gửi trực tiếp tới {CONTACT_EMAIL} hoặc nhắn Zalo với Lưu Quân.
                  </p>
                </div>
                <button
                  type="button"
                  className="cs-modal-close"
                  onClick={closeModal}
                  aria-label="Đóng hộp thoại đăng ký"
                >
                  ✕
                </button>
              </div>

              <form className="cs-modal-form" onSubmit={handleSubmit} noValidate>
                <div className="cs-field">
                  <label htmlFor="cs-book-name">
                    Họ và tên <span aria-hidden="true">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="cs-book-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Ví dụ: Nguyễn Văn A"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="cs-field">
                  <label htmlFor="cs-book-phone">
                    Số điện thoại / Zalo <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="cs-book-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="Ví dụ: 09xx xxx xxx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="cs-field">
                  <label htmlFor="cs-book-org">
                    Tên đơn vị / CLB / Giải dự kiến
                  </label>
                  <input
                    id="cs-book-org"
                    name="organization"
                    type="text"
                    autoComplete="organization"
                    placeholder="Ví dụ: CLB Karate Quận 1 · Giải trẻ tháng 02/2027"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                  />
                </div>

                <div className="cs-field">
                  <span className="cs-field-label">Hình thức triển khai dự kiến</span>
                  <div className="cs-modal-mode-row" role="radiogroup" aria-label="Hình thức triển khai dự kiến">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={mode === "self"}
                      className={`cs-modal-mode-btn ${mode === "self" ? "is-active" : ""}`}
                      onClick={() => setMode("self")}
                    >
                      Tự vận hành
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={mode === "onsite"}
                      className={`cs-modal-mode-btn ${mode === "onsite" ? "is-active" : ""}`}
                      onClick={() => setMode("onsite")}
                    >
                      Hỗ trợ tại sân
                    </button>
                  </div>
                </div>

                {mode === "onsite" && (
                  <div className="cs-field">
                    <label htmlFor="cs-book-days">
                      Giải diễn ra mấy ngày? (tính phí KTV hỗ trợ tại sân)
                    </label>
                    <input
                      id="cs-book-days"
                      name="days"
                      type="number"
                      min={1}
                      max={15}
                      value={days}
                      onChange={(e) => setDays(Math.max(1, Math.min(15, Number(e.target.value) || 1)))}
                    />
                    <small className="cs-field-hint">
                      {days > 1
                        ? `Ngày đầu đã gồm trong gói Hỗ trợ tại sân · từ ngày thứ 2 tính thêm ${days - 1} ngày × 400.000đ = ${new Intl.NumberFormat("vi-VN").format((days - 1) * 400_000)}đ.`
                        : "Đã gồm 01 kỹ thuật viên trong ngày thi đấu đầu tiên. Từ ngày thứ 2: +400.000đ/ngày."}
                    </small>
                  </div>
                )}

                {error && (
                  <p className="cs-modal-error" role="alert">
                    {error}
                  </p>
                )}
                {notice && (
                  <p className="cs-modal-notice" role="status">
                    {notice}
                  </p>
                )}

                <div className="cs-modal-actions">
                  <button type="submit" className="cs-button cs-button-primary">
                    Gửi thông tin qua Email
                  </button>
                  <button
                    type="button"
                    className="cs-button cs-button-zalo"
                    onClick={handleOpenZalo}
                  >
                    Nhắn Zalo 0336 440 523
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}


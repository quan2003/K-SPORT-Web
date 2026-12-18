"use client";

import { useEffect } from "react";

export type AdminNotice = {
  type?: "success" | "error" | "info";
  title?: string;
  message: string;
};

export function normalizeAdminNotice(
  value: string | { type?: "success" | "error" | "info"; text: string; title?: string } | null | undefined,
): AdminNotice | null {
  if (!value) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const isError = /^(không thể|lỗi|chưa|vui lòng|thất bại|hết hạn|sai)/i.test(trimmed);
    return { type: isError ? "error" : "success", message: trimmed };
  }
  if (!value.text?.trim()) return null;
  return {
    type: value.type || "info",
    title: value.title,
    message: value.text,
  };
}

export function AdminNoticeModal({
  notice,
  onClose,
}: {
  notice: AdminNotice | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!notice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [notice, onClose]);

  if (!notice) return null;

  const kind = notice.type || "info";
  const defaultTitle =
    kind === "success" ? "Thao tác thành công" : kind === "error" ? "Thông báo lỗi" : "Thông báo";
  const iconTone = kind === "success" ? "green" : kind === "error" ? "red" : "blue";

  return (
    <div
      className="admin-modal-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="admin-notice-modal-title"
      aria-describedby="admin-notice-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="admin-confirm-box">
        <div className={`confirm-icon-wrap ${iconTone}`} aria-hidden="true">
          {kind === "success" ? (
            <svg viewBox="0 0 24 24" width="28" height="28">
              <polyline
                points="20 6 9 17 4 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : kind === "error" ? (
            <svg viewBox="0 0 24 24" width="28" height="28">
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
              <line x1="12" y1="8" x2="12" y2="13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="12" cy="16.5" r="1.2" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="28" height="28">
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.2" />
              <line x1="12" y1="11" x2="12" y2="16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="12" cy="7.5" r="1.2" fill="currentColor" />
            </svg>
          )}
        </div>
        <h3 id="admin-notice-modal-title">{notice.title || defaultTitle}</h3>
        <p id="admin-notice-modal-desc">{notice.message}</p>
        <div className="admin-notice-single-action">
          <button
            type="button"
            className={`button ${kind === "error" ? "red" : "primary"}`}
            onClick={onClose}
            autoFocus
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}


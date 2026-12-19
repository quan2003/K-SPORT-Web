"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  TRUSTED_CLUB_TYPE_LABELS,
  type TrustedClubItem,
  type TrustedClubType,
  type TrustedClubsConfig,
} from "@/lib/trusted-clubs-types";

const EMPTY_FORM: Partial<TrustedClubItem> = {
  name: "",
  shortName: "",
  type: "club",
  location: "",
  logo: "",
  athleteCount: 150,
  tournamentsUsed: 1,
  quote: "",
  contactPerson: "",
  website: "",
  isActive: true,
  featured: false,
  order: 1,
};

export function AdminTrustedClubsManager() {
  const [config, setConfig] = useState<TrustedClubsConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [showOnHome, setShowOnHome] = useState(true);
  const [heading, setHeading] = useState("");
  const [subheading, setSubheading] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<TrustedClubItem>>(EMPTY_FORM);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/trusted-clubs");
      const data = (await res.json()) as TrustedClubsConfig & { message?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.message || "Không thể tải danh sách CLB / Võ đường" });
        return;
      }
      setConfig(data);
      setShowOnHome(data.showOnHome);
      setHeading(data.heading);
      setSubheading(data.subheading);
      setForm((prev) => ({ ...prev, order: (data.items?.length ?? 0) + 1 }));
    } catch {
      setMessage({ type: "err", text: "Lỗi kết nối máy chủ" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveDisplayConfig = async (e: FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/trusted-clubs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showOnHome, heading, subheading }),
      });
      const data = (await res.json()) as TrustedClubsConfig & { message?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.message || "Lỗi cập nhật cấu hình" });
        return;
      }
      setConfig(data);
      setMessage({ type: "ok", text: data.message || "Đã lưu cấu hình hiển thị Trang chủ" });
    } catch {
      setMessage({ type: "err", text: "Lỗi kết nối khi lưu cấu hình" });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleUploadLogo = async (file: File) => {
    setUploadingLogo(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/content/upload-local", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { fileUrl?: string; url?: string; message?: string };
      const uploadedUrl = data.fileUrl || data.url;
      if (!res.ok || !uploadedUrl) {
        setMessage({ type: "err", text: data.message || "Tải ảnh logo thất bại" });
        return;
      }
      setForm((prev) => ({ ...prev, logo: uploadedUrl }));
      setMessage({ type: "ok", text: "Đã tải lên logo CLB / Võ đường" });
    } catch {
      setMessage({ type: "err", text: "Lỗi kết nối khi tải ảnh logo" });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmitItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name?.trim()) {
      setMessage({ type: "err", text: "Vui lòng nhập tên CLB / Võ đường" });
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const url = editingId ? `/api/admin/trusted-clubs/${editingId}` : "/api/admin/trusted-clubs";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { item?: TrustedClubItem; message?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.message || "Không thể lưu dữ liệu" });
        return;
      }
      setMessage({ type: "ok", text: data.message || "Lưu thành công" });
      setEditingId(null);
      setForm({ ...EMPTY_FORM, order: (config?.items.length ?? 0) + 2 });
      await loadData();
    } catch {
      setMessage({ type: "err", text: "Lỗi kết nối khi lưu CLB / Võ đường" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (item: TrustedClubItem) => {
    setEditingId(item.id);
    setForm({ ...item });
    setMessage(null);
  };

  const handleToggleField = async (item: TrustedClubItem, field: "isActive" | "featured") => {
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/trusted-clubs/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: !item[field] }),
      });
      if (res.ok) {
        await loadData();
      }
    } catch {
      setMessage({ type: "err", text: "Không thể cập nhật trạng thái" });
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Xóa "${name}" khỏi danh sách tin dùng trên Trang chủ?`)) return;
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/trusted-clubs/${id}`, { method: "DELETE" });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.message || "Xóa thất bại" });
        return;
      }
      setMessage({ type: "ok", text: data.message || "Đã xóa" });
      if (editingId === id) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      await loadData();
    } catch {
      setMessage({ type: "err", text: "Lỗi kết nối khi xóa" });
    }
  };

  if (loading && !config) {
    return <div className="admin-panel" style={{ padding: 24 }}>Đang tải cấu hình CLB / Võ đường...</div>;
  }

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {message && (
        <div
          role="status"
          style={{
            padding: "12px 16px",
            borderRadius: 10,
            fontWeight: 600,
            background: message.type === "ok" ? "#ecfdf3" : "#fef2f2",
            color: message.type === "ok" ? "#027a48" : "#b42318",
            border: `1px solid ${message.type === "ok" ? "#abefc6" : "#fecdca"}`,
          }}
        >
          {message.text}
        </div>
      )}

      {/* 1. Home Display Settings */}
      <form
        onSubmit={handleSaveDisplayConfig}
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: 20,
          display: "grid",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
              Cấu hình hiển thị trên Trang chủ
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#475569" }}>
              Bật/tắt mục &ldquo;CLB / Võ đường tin tưởng sử dụng K-SPORT&rdquo; và tùy chỉnh tiêu đề hiển thị.
            </p>
          </div>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={showOnHome}
              onChange={(e) => setShowOnHome(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: "#d50b27" }}
            />
            <span>Hiển thị trên Trang chủ</span>
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Tiêu đề mục</span>
            <input
              type="text"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="Các CLB, Võ Đường & Đơn Vị Tin Tưởng K-SPORT"
              style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </label>
          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Mô tả ngắn</span>
            <input
              type="text"
              value={subheading}
              onChange={(e) => setSubheading(e.target.value)}
              placeholder="Đồng hành cùng hàng trăm câu lạc bộ..."
              style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </label>
        </div>

        <div>
          <button
            type="submit"
            disabled={savingConfig}
            style={{
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 18px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {savingConfig ? "Đang lưu..." : "Lưu cấu hình Trang chủ"}
          </button>
        </div>
      </form>

      {/* 2. Add / Edit Form */}
      <form
        onSubmit={handleSubmitItem}
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: 20,
          display: "grid",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
            {editingId ? "Cập nhật CLB / Võ đường" : "Thêm CLB / Võ đường mới"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ ...EMPTY_FORM, order: (config?.items.length ?? 0) + 1 });
              }}
              style={{
                background: "#f1f5f9",
                color: "#334155",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: "6px 12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Hủy chỉnh sửa
            </button>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Tên CLB / Võ đường *</span>
            <input
              type="text"
              required
              value={form.name ?? ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="VD: Võ đường Karate Thăng Long"
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Loại đơn vị</span>
            <select
              value={form.type ?? "club"}
              onChange={(e) => setForm({ ...form, type: e.target.value as TrustedClubType })}
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            >
              {Object.entries(TRUSTED_CLUB_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Tỉnh / Thành phố</span>
            <input
              type="text"
              value={form.location ?? ""}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="VD: Hà Nội"
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Ký hiệu viết tắt (2-3 ký tự)</span>
            <input
              type="text"
              maxLength={4}
              value={form.shortName ?? ""}
              onChange={(e) => setForm({ ...form, shortName: e.target.value })}
              placeholder="VD: TL"
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Số võ sinh / VĐV</span>
            <input
              type="number"
              min={0}
              value={form.athleteCount ?? 0}
              onChange={(e) => setForm({ ...form, athleteCount: Number(e.target.value) })}
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Số giải đã sử dụng</span>
            <input
              type="number"
              min={0}
              value={form.tournamentsUsed ?? 1}
              onChange={(e) => setForm({ ...form, tournamentsUsed: Number(e.target.value) })}
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600, minWidth: 0 }}>
            <span>Logo URL hoặc Tải ảnh lên</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center", width: "100%", minWidth: 0 }}>
              {form.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.logo}
                  alt="Logo xem trước"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    objectFit: "contain",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    flexShrink: 0,
                  }}
                />
              )}
              <input
                type="text"
                value={form.logo ?? ""}
                onChange={(e) => setForm({ ...form, logo: e.target.value })}
                placeholder="/uploads/... hoặc tải ảnh"
                style={{
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  flex: "1 1 0%",
                  width: 0,
                  minWidth: 0,
                  boxSizing: "border-box",
                }}
              />
              <label
                style={{
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: uploadingLogo ? "wait" : "pointer",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {uploadingLogo ? "Đang tải..." : "Tải ảnh"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingLogo}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleUploadLogo(file);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <span>Thứ tự hiển thị</span>
            <input
              type="number"
              min={1}
              value={form.order ?? 1}
              onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
              style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </label>
        </div>

        <label style={{ display: "grid", gap: 6, fontSize: 13.5, fontWeight: 600 }}>
          <span>Nhận xét / Đánh giá ngắn</span>
          <textarea
            rows={2}
            value={form.quote ?? ""}
            onChange={(e) => setForm({ ...form, quote: e.target.value })}
            placeholder="Trích dẫn cảm nhận từ HLV / Chủ nhiệm CLB / BTC..."
            style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cbd5e1", resize: "vertical" }}
          />
        </label>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "center" }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={form.isActive ?? true}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              style={{ width: 16, height: 16, accentColor: "#d50b27" }}
            />
            <span>Kích hoạt hiển thị</span>
          </label>

          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={form.featured ?? false}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              style={{ width: 16, height: 16, accentColor: "#d50b27" }}
            />
            <span>Gắn nhãn Nổi bật</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            style={{
              marginLeft: "auto",
              background: "#d50b27",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              padding: "10px 20px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {submitting ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Thêm CLB / Võ đường"}
          </button>
        </div>
      </form>

      {/* 3. Items List */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 14,
          padding: 20,
        }}
      >
        <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
          Danh sách CLB / Võ đường ({config?.items.length ?? 0})
        </h2>

        <div style={{ display: "grid", gap: 10 }}>
          {(config?.items ?? []).length === 0 && (
            <div style={{ padding: 20, borderRadius: 10, background: "#f8fafc", border: "1px dashed #cbd5e1", color: "#475569", fontSize: 14 }}>
              Chưa có CLB / Võ đường thực tế nào. Trang chủ sẽ giữ trống mục này cho đến khi bạn thêm đơn vị ở biểu mẫu phía trên.
            </div>
          )}
          {(config?.items ?? []).map((item) => (
            <div
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 12,
                padding: 14,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: item.isActive ? "#ffffff" : "#f8fafc",
                opacity: item.isActive ? 1 : 0.72,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 240, flex: 1 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 10,
                    background: "#0f172a",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: 14,
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  {item.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.logo} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    item.shortName
                  )}
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 15, color: "#0f172a" }}>
                      #{item.order} {item.name}
                    </strong>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: "#f1f5f9",
                        color: "#334155",
                      }}
                    >
                      {TRUSTED_CLUB_TYPE_LABELS[item.type]} · {item.location}
                    </span>
                    {item.featured && (
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "#fef2f2",
                          color: "#d50b27",
                        }}
                      >
                        Nổi bật
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>
                    {item.athleteCount} VĐV · {item.tournamentsUsed} giải đấu
                    {item.quote ? ` — “${item.quote}”` : ""}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => void handleToggleField(item, "isActive")}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 7,
                    border: "1px solid #cbd5e1",
                    background: item.isActive ? "#ecfdf3" : "#f8fafc",
                    color: item.isActive ? "#027a48" : "#475569",
                    fontWeight: 600,
                    fontSize: 12.5,
                    cursor: "pointer",
                  }}
                >
                  {item.isActive ? "Đang hiện" : "Đang ẩn"}
                </button>
                <button
                  type="button"
                  onClick={() => handleEdit(item)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 7,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#0f172a",
                    fontWeight: 600,
                    fontSize: 12.5,
                    cursor: "pointer",
                  }}
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id, item.name)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 7,
                    border: "1px solid #fecaca",
                    background: "#fef2f2",
                    color: "#b91c1c",
                    fontWeight: 600,
                    fontSize: 12.5,
                    cursor: "pointer",
                  }}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

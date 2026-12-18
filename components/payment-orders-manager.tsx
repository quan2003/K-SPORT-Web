"use client";
import { useEffect, useMemo, useState } from "react";
import { InvoiceExportModal, type InvoiceSeed } from "@/components/admin/invoice-export-modal";
import { AdminNoticeModal, normalizeAdminNotice } from "@/components/admin/notice-modal";

type Order = {
  id: string;
  order_code?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  plan_name?: string;
  amount_vnd?: number;
  status?: string;
  created_at?: string;
  license_key?: string;
  note?: string;
};

const money = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value || 0);
const date = (value?: string) => (value ? new Date(value).toLocaleString("vi-VN") : "—");

export function PaymentOrdersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<Order | null>(null);
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);
  const [invoiceSeed, setInvoiceSeed] = useState<InvoiceSeed | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/remote/admin/payment-orders", { cache: "no-store" });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.message);
      setOrders(Array.isArray(payload.orders) ? payload.orders : Array.isArray(payload.data) ? payload.data : []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không tải được danh sách đơn hàng.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(load);
  }, []);

  const filtered = useMemo(
    () =>
      orders.filter((order) => {
        const text = `${order.order_code || ""} ${order.customer_name || ""} ${order.customer_email || ""} ${order.customer_phone || ""} ${order.plan_name || ""}`.toLowerCase();
        const created = order.created_at ? new Date(order.created_at) : null;
        return (
          (!query || text.includes(query.toLowerCase())) &&
          (status === "all" || order.status === status) &&
          (!from || (created && created >= new Date(`${from}T00:00:00`))) &&
          (!to || (created && created <= new Date(`${to}T23:59:59`)))
        );
      }),
    [orders, query, status, from, to],
  );

  const paid = orders.filter((o) => o.status === "paid");
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function action(path: string, method = "POST", body?: unknown) {
    const res = await fetch(`/api/admin/remote/admin/payment-orders${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.message || "Thao tác thất bại");
    await load();
  }

  async function markPaid(id: string) {
    try {
      await action(`/${id}/mark-paid`);
      setMessage("Đã xác nhận thanh toán và tạo license.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Không thể xử lý đơn hàng.");
    }
  }

  async function confirmRemove() {
    if (!deletingOrder) return;
    try {
      await action(`/${deletingOrder.id}`, "DELETE");
      setDeletingOrder(null);
      setMessage("Đã xóa đơn hàng.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Không thể xóa đơn hàng.");
    }
  }

  async function saveEdit() {
    if (!editing) return;
    try {
      await action(`/${editing.id}`, "PUT", {
        customer_name: editing.customer_name,
        customer_phone: editing.customer_phone,
        customer_email: editing.customer_email,
        amount_vnd: Number(editing.amount_vnd || 0),
        plan_name: editing.plan_name,
        note: editing.note,
      });
      setEditing(null);
      setMessage("Đã cập nhật đơn hàng.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Không thể cập nhật đơn hàng.");
    }
  }

  if (loading) {
    return (
      <div className="admin-loading" role="status">
        <span className="admin-loading-spinner" aria-hidden="true" />
        Đang tải đơn hàng…
      </div>
    );
  }

  return (
    <section className="orders-page">
      <header className="orders-heading">
        <div>
          <p className="admin-eyebrow">Karate Admin</p>
          <h1>Đơn hàng</h1>
          <p>Duyệt thanh toán, tạo license, xuất PDF hóa đơn kèm QR và chỉnh sửa đơn mua.</p>
        </div>
        <div className="orders-heading-actions">
          <button
            type="button"
            className="orders-create-invoice"
            onClick={() =>
              setInvoiceSeed({
                customerName: "Khách hàng",
                status: "paid",
              })
            }
          >
            + Xuất hóa đơn
          </button>
          <button type="button" onClick={load} className="orders-refresh">
            ↻ Tải lại
          </button>
        </div>
      </header>
      <div className="orders-stats">
        <div>
          <span>Tổng đơn</span>
          <strong>{orders.length}</strong>
          <small>{filtered.length} đang hiển thị</small>
        </div>
        <div>
          <span>Đã thanh toán</span>
          <strong>{paid.length}</strong>
          <small>{filtered.filter((o) => o.status === "paid").length} trong bộ lọc</small>
        </div>
        <div>
          <span>Chờ xử lý</span>
          <strong>{orders.length - paid.length}</strong>
          <small>{filtered.filter((o) => o.status !== "paid").length} trong bộ lọc</small>
        </div>
        <div>
          <span>Doanh thu</span>
          <strong>{money(paid.reduce((sum, o) => sum + Number(o.amount_vnd || 0), 0))}</strong>
          <small>Đơn đã thanh toán</small>
        </div>
      </div>

      <div className="orders-filter">
        <label>
          Tìm kiếm
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Mã đơn, khách hàng, SĐT, email, gói…"
          />
        </label>
        <label>
          Trạng thái
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Tất cả</option>
            <option value="pending">Chờ thanh toán</option>
            <option value="paid">Đã nhận tiền</option>
          </select>
        </label>
        <label>
          Từ ngày
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Đến ngày
          <input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <button
          onClick={() => {
            setQuery("");
            setStatus("all");
            setFrom("");
            setTo("");
            setPage(1);
          }}
        >
          Xóa lọc
        </button>
      </div>

      <div className="orders-table-wrap">
        <table className="orders-table admin-responsive-table">
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Khách hàng</th>
              <th>Gói</th>
              <th>Số tiền</th>
              <th>Ngày mua</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr className="admin-table-state">
                <td colSpan={7}>Chưa có đơn thanh toán nào.</td>
              </tr>
            ) : (
              visible.map((order) => (
                <tr key={order.id}>
                  <td data-label="Mã đơn">
                    <code>{order.order_code || order.id}</code>
                  </td>
                  <td data-label="Khách hàng">
                    <strong>{order.customer_name || "Khách lẻ"}</strong>
                    <small>{order.customer_phone || order.customer_email || "—"}</small>
                  </td>
                  <td data-label="Gói">{order.plan_name || "—"}</td>
                  <td data-label="Số tiền" className="orders-money">
                    {money(Number(order.amount_vnd || 0))}
                  </td>
                  <td data-label="Ngày mua">{date(order.created_at)}</td>
                  <td data-label="Trạng thái">
                    <span className={`order-status ${order.status === "paid" ? "is-paid" : "is-pending"}`}>
                      {order.status === "paid" ? "Đã nhận tiền" : order.status || "Chờ xử lý"}
                    </span>
                  </td>
                  <td data-label="Thao tác">
                    <div className="license-icon-actions">
                      {order.status !== "paid" && (
                        <button
                          type="button"
                          className="license-icon-btn is-extend"
                          title="Duyệt đã nhận tiền"
                          aria-label={`Duyệt đơn ${order.order_code || order.id}`}
                          onClick={() => void markPaid(order.id)}
                        >
                          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
                            <polyline
                              points="20 6 9 17 4 12"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      )}
                      <button
                        type="button"
                        className="license-icon-btn is-invoice"
                        title="Xuất PDF hóa đơn kèm mã QR"
                        aria-label={`Xuất PDF hóa đơn đơn ${order.order_code || order.id}`}
                        onClick={() =>
                          setInvoiceSeed({
                            orderCode: order.order_code || order.id,
                            customerName: order.customer_name || "Khách lẻ",
                            customerPhone: order.customer_phone,
                            customerEmail: order.customer_email,
                            licenseKey: order.license_key,
                            planName: order.plan_name,
                            amountVnd: order.amount_vnd,
                            status: order.status === "paid" ? "paid" : "pending",
                            createdAt: order.created_at,
                            note: order.note,
                          })
                        }
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
                          <path
                            d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <polyline
                            points="14 2 14 8 20 8"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <line x1="8" y1="13" x2="16" y2="13" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                          <line x1="8" y1="17" x2="13" y2="17" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="license-icon-btn is-reset"
                        title="Chỉnh sửa đơn hàng"
                        aria-label={`Sửa đơn ${order.order_code || order.id}`}
                        onClick={() => setEditing(order)}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
                          <path
                            d="M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        className="license-icon-btn is-delete"
                        title="Xóa đơn hàng"
                        aria-label={`Xóa đơn ${order.order_code || order.id}`}
                        onClick={() => setDeletingOrder(order)}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
                          <path
                            d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="orders-pagination">
          <span>
            Hiển thị {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} /{" "}
            {filtered.length}
          </span>
          <div>
            <button disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
              Trước
            </button>
            <strong>
              Trang {page} / {pageCount}
            </strong>
            <button disabled={page === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>
              Sau
            </button>
          </div>
        </div>
      </div>

      {editing && (
        <div className="order-edit-panel">
          <div className="order-edit-header">
            <h2>Sửa đơn hàng</h2>
            <button onClick={() => setEditing(null)} aria-label="Đóng">
              ×
            </button>
          </div>
          <div className="order-edit-grid">
            {(["customer_name", "customer_phone", "customer_email", "plan_name", "amount_vnd"] as const).map((key) => (
              <label key={key}>
                {
                  {
                    customer_name: "Khách hàng",
                    customer_phone: "Điện thoại",
                    customer_email: "Email",
                    plan_name: "Tên gói",
                    amount_vnd: "Số tiền",
                  }[key]
                }
                {key === "amount_vnd" ? (
                  <span className="price-input">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={new Intl.NumberFormat("vi-VN").format(Number(editing.amount_vnd || 0))}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          amount_vnd: Number(e.target.value.replace(/\D/g, "")) || 0,
                        })
                      }
                    />
                    <b>đ</b>
                  </span>
                ) : (
                  <input
                    type={key === "customer_email" ? "email" : "text"}
                    value={editing[key] || ""}
                    onChange={(e) => setEditing({ ...editing, [key]: e.target.value })}
                  />
                )}
              </label>
            ))}
          </div>
          <label className="order-edit-note">
            Ghi chú
            <textarea value={editing.note || ""} onChange={(e) => setEditing({ ...editing, note: e.target.value })} />
          </label>
          <div className="order-edit-actions">
            <button onClick={() => setEditing(null)}>Hủy</button>
            <button className="primary" onClick={() => void saveEdit()}>
              Lưu thay đổi
            </button>
          </div>
        </div>
      )}

      {deletingOrder && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="delete-order-title">
          <div className="admin-confirm-box">
            <h3 id="delete-order-title">Xóa đơn hàng?</h3>
            <p>
              Bạn có chắc chắn muốn xóa đơn <strong>{deletingOrder.order_code || deletingOrder.id}</strong>?
            </p>
            <div className="admin-confirm-actions">
              <button type="button" className="button ghost" onClick={() => setDeletingOrder(null)}>
                Hủy bỏ
              </button>
              <button type="button" className="button red" onClick={() => void confirmRemove()}>
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {invoiceSeed && <InvoiceExportModal seed={invoiceSeed} onClose={() => setInvoiceSeed(null)} />}
      <AdminNoticeModal notice={normalizeAdminNotice(message)} onClose={() => setMessage("")} />
    </section>
  );
}

import { ImageResponse } from "next/og";

export const alt = "K-SPORT 2027 — Nâng tầm công nghệ tổ chức giải đấu";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#061a34", color: "white", position: "relative", padding: 72, fontFamily: "sans-serif" }}>
      <div style={{ position: "absolute", right: -120, top: -120, width: 470, height: 470, background: "#d50b27", transform: "rotate(45deg)", display: "flex" }} />
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%" }}>
        <div style={{ display: "flex", fontSize: 42, fontWeight: 800 }}><span style={{ color: "#d50b27" }}>K-</span><span>SPORT</span></div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", color: "#ff4058", fontSize: 34, fontWeight: 700, marginBottom: 18 }}>K-SPORT 2027 · 01/01/2027</div>
          <div style={{ display: "flex", fontSize: 72, lineHeight: .96, fontWeight: 800, maxWidth: 950 }}>NÂNG TẦM CÔNG NGHỆ<br />TỔ CHỨC GIẢI ĐẤU</div>
        </div>
      </div>
    </div>,
    size,
  );
}

import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#020617",
          color: "#ffffff",
          border: "8px solid #10b981",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: "#10b981",
              letterSpacing: "0.08em",
            }}
          >
            IRON LOG
          </span>
          <span
            style={{
              fontSize: 26,
              fontWeight: 700,
              color: "#34d399",
              backgroundColor: "rgba(16, 185, 129, 0.16)",
              padding: "10px 24px",
              borderRadius: 999,
            }}
          >
            PROGRESSIVE OVERLOAD TRACKER
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.2 }}>
            今日挙げるべき重量・回数を自動提案
          </div>
          <div style={{ fontSize: 32, color: "#94a3b8" }}>
            推定1RMリアルタイム計算 × 部位別管理 × PR達成シェアカード
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 26,
            color: "#64748b",
          }}
        >
          <span>インストール不要・ホーム画面追加対応</span>
          <span style={{ color: "#e2e8f0", fontWeight: 700 }}>
            muscle-app-gray.vercel.app
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#0f172a",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 18,
              height: 64,
              borderRadius: 6,
              backgroundColor: "#10b981",
            }}
          />
          <div
            style={{
              width: 84,
              height: 18,
              backgroundColor: "#e2e8f0",
            }}
          />
          <div
            style={{
              width: 18,
              height: 64,
              borderRadius: 6,
              backgroundColor: "#10b981",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
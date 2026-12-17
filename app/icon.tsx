import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export const size = {
  width: 512,
  height: 512,
};
export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: 112,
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
              width: 48,
              height: 160,
              borderRadius: 16,
              backgroundColor: "#10b981",
            }}
          />
          <div
            style={{
              width: 224,
              height: 48,
              backgroundColor: "#e2e8f0",
            }}
          />
          <div
            style={{
              width: 48,
              height: 160,
              borderRadius: 16,
              backgroundColor: "#10b981",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
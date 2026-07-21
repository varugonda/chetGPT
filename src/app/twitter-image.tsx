import { ImageResponse } from "next/og";

export const alt = "chetGPT — definitely not ChatGPT";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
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
          background: "#0b100e",
          backgroundImage:
            "radial-gradient(ellipse 80% 50% at 10% -10%, #1c3324 0%, transparent 55%), radial-gradient(ellipse 60% 40% at 100% 0%, #243018 0%, transparent 45%)",
          color: "#e8f0e9",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "20px",
          }}
        >
          <div
            style={{
              width: "72px",
              height: "72px",
              borderRadius: "18px",
              background: "#d6ff4b",
              color: "#10210a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "42px",
              fontWeight: 800,
            }}
          >
            c
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "#8fa396",
              fontWeight: 600,
            }}
          >
            definitely not ChatGPT
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "96px",
              fontWeight: 800,
              letterSpacing: "-0.06em",
              lineHeight: 0.95,
              color: "#e8f0e9",
            }}
          >
            chetGPT
          </div>
          <div
            style={{
              fontSize: "32px",
              color: "#8fa396",
              maxWidth: "900px",
              lineHeight: 1.35,
            }}
          >
            {"ChatGPT's less employed cousin — trained on one group chat and zero shame."}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}

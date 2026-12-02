import { ImageResponse } from "next/og";

export const alt = "Ghost Data: see who still has your data";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The link preview shown when the site is shared. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(180deg, #9cc1e7 0%, #d5e4f3 55%, #f7f6f3 100%)",
          color: "#1c1716",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 600 }}>
          <svg width="64" height="64" viewBox="0 0 24 24">
            <path
              d="M12 2.5c-4.4 0-7.5 3.3-7.5 7.6v10.4c0 .8.9 1.2 1.5.7l1.6-1.4c.4-.3.9-.3 1.3 0l1.8 1.5c.4.3.9.3 1.3 0l1.8-1.5c.4-.3.9-.3 1.3 0l1.6 1.4c.6.5 1.5.1 1.5-.7V10.1c0-4.3-3.1-7.6-7.5-7.6Z"
              fill="#1c1716"
            />
          </svg>
          Ghost Data
        </div>
        <div style={{ marginTop: 40, fontSize: 84, fontWeight: 700, lineHeight: 1.05, maxWidth: 950 }}>
          See who still has your data
        </div>
        <div style={{ marginTop: 28, fontSize: 34, color: "#4a4340", maxWidth: 900 }}>
          Map the companies that hold your details, ask them to delete it, and catch the ones that
          don&apos;t.
        </div>
      </div>
    ),
    size,
  );
}

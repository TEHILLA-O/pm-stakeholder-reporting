import { ImageResponse } from "next/og";

export const alt = "ProjectHub stakeholder briefs for Harbour and Pine";
export const size = { width: 1200, height: 630 };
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
          background: "#101a27",
          color: "#f4fbf8",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, color: "#8fd0c2" }}>Harbour and Pine</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76 }}>ProjectHub</div>
          <div style={{ marginTop: 20, fontSize: 32, color: "#d5e4df", maxWidth: 860 }}>
            Stakeholder briefs for executives, clients, and the team. A person reviews every draft.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}

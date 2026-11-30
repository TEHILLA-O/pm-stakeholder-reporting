"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#f3f5f4", color: "#142033", padding: "48px" }}>
        <h1 style={{ fontSize: "40px", marginBottom: "12px" }}>Something went wrong</h1>
        <p style={{ marginBottom: "20px" }}>Reload this view and try the action again.</p>
        <button type="button" onClick={reset} style={{ border: 0, borderRadius: "999px", background: "#0e7c6b", color: "white", padding: "10px 16px" }}>
          Try again
        </button>
      </body>
    </html>
  );
}

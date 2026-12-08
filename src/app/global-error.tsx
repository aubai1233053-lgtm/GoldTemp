"use client";

import { useEffect } from "react";

/** Last-resort boundary when the root layout itself fails; it renders its own document. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#0b0b0b", color: "#f5f0e6", fontFamily: "system-ui, sans-serif", textAlign: "center" }}>
        <main style={{ padding: "2rem" }}>
          <p style={{ fontSize: "1.25rem", margin: 0 }}>حدث خطأ ما. يرجى المحاولة مجدداً.</p>
          <p dir="ltr" lang="en" style={{ color: "#a7a7a7", marginTop: "0.5rem" }}>
            Something went wrong. Please try again.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: "1.5rem", padding: "0.75rem 1.5rem", background: "#c6a15b", color: "#0b0b0b", border: 0, cursor: "pointer" }}
          >
            إعادة المحاولة · Try again
          </button>
        </main>
      </body>
    </html>
  );
}

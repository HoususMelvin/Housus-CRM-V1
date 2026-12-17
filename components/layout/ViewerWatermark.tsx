"use client";

import { useMemo } from "react";

interface ViewerWatermarkProps {
  email: string;
  userId: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Subtle, non-interactive diagonal watermark overlay for authenticated CRM views
 * so any screenshot or photo of client/transaction data is traceable to the viewer.
 */
export function ViewerWatermark({ email, userId }: ViewerWatermarkProps) {
  const backgroundUrl = useMemo(() => {
    const shortId = userId.slice(0, 8);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const label = escapeXml(`${email} • ${shortId} • ${dateStamp}`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="220" viewBox="0 0 380 220"><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" transform="rotate(-22 190 110)" fill="#2e0f10" fill-opacity="0.045" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" letter-spacing="1.2">${label}</text></svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  }, [email, userId]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9990] select-none"
      style={{
        backgroundImage: backgroundUrl,
        backgroundRepeat: "repeat",
      }}
    />
  );
}

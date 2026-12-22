"use client";

import Script from "next/script";

// Rendered only by CookieBanner, after the visitor accepts.
export function AdsPixel() {
  return (
    <Script id="meta-pixel" src="https://connect.facebook.net/en_US/fbevents.js" onLoad={() => {
      window.fbq?.("init", process.env.NEXT_PUBLIC_META_PIXEL_ID);
      window.fbq?.("track", "PageView");
    }} />
  );
}

declare global {
  interface Window { fbq?: (...args: unknown[]) => void }
}

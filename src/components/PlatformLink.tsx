"use client";

import type { ReactNode } from "react";
import { trackAnalyticsEvent } from "@/lib/analyticsClient";

// رابط خارجي يسجّل نقرته في عدّادات الموقع الداخلية فقط (بلا أي تتبع خارجي)
export function PlatformLink({ id, href, className, children }: { id: string; href: string; className?: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => {
        try { trackAnalyticsEvent({ type: "feature_view", featureKey: `platform_${id}`, path: "/platforms" }); } catch { /* ignore */ }
      }}
    >
      {children}
    </a>
  );
}

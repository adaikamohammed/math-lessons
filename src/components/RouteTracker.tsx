"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackAnalyticsEvent } from "@/lib/analyticsClient";

// يسجّل تنقّل الزائر بين الصفحات (لمعرفة أين ذهبوا). لا يسجّل لوحة الإدارة.
export default function RouteTracker() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === last.current) return;
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      last.current = pathname;
      return;
    }
    let from: string | undefined;
    try {
      from = sessionStorage.getItem("dz_math_prev_path") || undefined;
      sessionStorage.setItem("dz_math_prev_path", pathname);
    } catch {
      // ignore
    }
    last.current = pathname;
    trackAnalyticsEvent({ type: "page_view", path: pathname, from });
  }, [pathname]);

  return null;
}

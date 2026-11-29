"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// يعلّم الصفحة بنطاقها: صفحات الأستاذ (admin/eval/penalties) تحتفظ بأحجامها الكثيفة،
// أما صفحات التلاميذ والأولياء فتُرفع فيها الخطوط الصغيرة جداً لسهولة القراءة (انظر globals.css)
export function RouteScope() {
  const pathname = usePathname() || "/";
  useEffect(() => {
    const staff = /^\/(admin|eval|penalties)(\/|$)/.test(pathname);
    document.documentElement.dataset.area = staff ? "staff" : "public";
  }, [pathname]);
  return null;
}

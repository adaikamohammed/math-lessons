"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "jusoor_theme_v1";

// الوضع الداكن لصفحات التلاميذ والأولياء. الاختيار محفوظ على الجهاز فقط، والافتراضي يتبع نظام الجهاز
export function ThemeToggle({ labeled = false }: { labeled?: boolean }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      window.localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {
      // التخزين غير متاح؛ يبقى الاختيار للجلسة الحالية
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={
        labeled
          ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black bg-white border border-slate-200 text-slate-700 hover:border-emerald-400 hover:text-emerald-700 shadow-2xs transition"
          : "p-1.5 rounded-full text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition"
      }
      aria-label={dark ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن"}
      title={dark ? "الوضع الفاتح" : "الوضع الداكن"}
    >
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      {labeled && <span>{dark ? "الوضع الفاتح" : "الوضع الداكن"}</span>}
    </button>
  );
}

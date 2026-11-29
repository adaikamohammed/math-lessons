"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const KEY = "jusoor_theme_v1";

// الوضع الداكن لصفحات التلاميذ والأولياء. الاختيار محفوظ على الجهاز فقط، والافتراضي يتبع نظام الجهاز
export function ThemeToggle() {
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
      className="p-1.5 rounded-full text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition"
      aria-label={dark ? "التبديل إلى الوضع الفاتح" : "التبديل إلى الوضع الداكن"}
      title={dark ? "الوضع الفاتح" : "الوضع الداكن"}
    >
      {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}

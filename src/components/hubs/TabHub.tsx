"use client";

import { useState, type ComponentType } from "react";

export type HubTab = { key: string; label: string; Component: ComponentType };

// صفحة بتبويبات: تعرض محتوى التبويب النشط فقط، وتحدّث الرابط دون إعادة تحميل
export default function TabHub({ tabs, initial }: { tabs: HubTab[]; initial?: string }) {
  const [active, setActive] = useState(tabs.some((t) => t.key === initial) ? initial! : tabs[0].key);
  const Current = tabs.find((t) => t.key === active)!.Component;
  return (
    <div className="space-y-3">
      <div role="tablist" className="sticky top-0 z-20 flex gap-1.5 overflow-x-auto bg-white/95 backdrop-blur border-b border-slate-200 px-2 py-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={active === t.key}
            onClick={() => {
              setActive(t.key);
              window.history.replaceState(null, "", `?tab=${t.key}`);
              window.scrollTo({ top: 0 });
            }}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-black transition ${
              active === t.key ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Current />
    </div>
  );
}

"use client";

import { useState, type ComponentType } from "react";
import { PageHeader, PAGE_SHELL } from "@/components/PageHeader";

export type HubTab = { key: string; label: string; Component: ComponentType };

// صفحة بتبويبات: تعرض محتوى التبويب النشط فقط، وتحدّث الرابط دون إعادة تحميل
export default function TabHub({ tabs, initial, title, subtitle, icon }: { tabs: HubTab[]; initial?: string; title: string; subtitle?: string; icon?: string }) {
  const [active, setActive] = useState(tabs.some((t) => t.key === initial) ? initial! : tabs[0].key);
  const Current = tabs.find((t) => t.key === active)!.Component;
  return (
    <div className={PAGE_SHELL}>
      <PageHeader title={title} subtitle={subtitle} icon={icon} />
      <div role="tablist" className="flex gap-1.5 overflow-x-auto no-scrollbar bg-white rounded-2xl border border-slate-200 shadow-2xs px-2 py-2">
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
            className={`flex-1 whitespace-nowrap rounded-full px-3 py-1.5 text-center text-xs font-black transition ${
              active === t.key ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="hub-inner"><Current /></div>
    </div>
  );
}

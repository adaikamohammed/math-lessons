import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

// الترويسة الموحّدة لكل صفحات الموقع العامة
export const PAGE_SHELL = "pb-16 pt-3 space-y-4 fade-up max-w-3xl mx-auto";

export function PageHeader({
  title,
  subtitle,
  icon,
  badge,
  actions,
  back = "/",
}: {
  title: string;
  subtitle?: string;
  icon?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  back?: string;
}) {
  return (
    <div data-page-header className="flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
      <Link
        href={back}
        aria-label="الرجوع"
        className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 active:scale-95 transition shrink-0"
      >
        <ArrowRight className="w-5 h-5" />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="text-base font-black text-slate-900 truncate">
          {icon ? `${icon} ` : ""}
          {title}
        </h1>
        {subtitle && <p className="text-[11px] text-slate-500 font-bold truncate">{subtitle}</p>}
      </div>
      {(badge || actions) && (
        <div className="flex items-center gap-1.5 shrink-0">
          {badge}
          {actions}
        </div>
      )}
    </div>
  );
}

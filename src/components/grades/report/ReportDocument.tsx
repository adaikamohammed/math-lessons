"use client";

import { classBlocks, MAIN_METRICS, metricDef, metricsWithData, mixesLevels, rowsOfClasses, type MetricKey, type ReportRow } from "@/lib/classReport";
import { ClassCompare, ComponentsSection, GeneralLevel, HonorSection, MEASURES, SectionTitle, type Measure } from "./ReportSections";

export type SectionId = "general" | "compare" | "components" | "honor";
export const SECTIONS: { id: SectionId; label: string }[] = [
  { id: "general", label: "المستوى العام (كل التلاميذ معاً)" },
  { id: "compare", label: "مقارنة الأفواج" },
  { id: "components", label: "عناصر التقويم المستمر" },
  { id: "honor", label: "لوحة الشرف" },
];

export type ReportOptions = {
  trimester: 1 | 2 | 3;
  classes: string[];
  metrics: MetricKey[]; // التقييمات الرئيسية المعروضة
  measure: Measure;
  sections: SectionId[];
  honorMetric: MetricKey;
  honorN: number;
  honorPooled: boolean;
};

// التقويم بقيمتيه: المعتمد (المرسل للإدارة) والحقيقي (مجموع الخانات)
export const DEFAULT_METRICS: MetricKey[] = ["test1Score", "examScore", "continuousReal", "continuous", "termAverage"];

export function defaultOptions(classes: string[], trimester: 1 | 2 | 3): ReportOptions {
  return {
    trimester,
    classes,
    metrics: DEFAULT_METRICS,
    measure: "mean",
    sections: ["general", "compare", "components", "honor"],
    honorMetric: "termAverage",
    honorN: 5,
    honorPooled: true,
  };
}

const MAIN_KEYS = new Set(MAIN_METRICS.map((m) => m.key));
const ALL_SECTIONS = new Set(SECTIONS.map((s) => s.id));

export function optionsToQuery(o: ReportOptions): string {
  const p = new URLSearchParams({
    t: String(o.trimester),
    c: o.classes.join(","),
    m: o.metrics.join(","),
    me: o.measure,
    s: o.sections.join(","),
    hm: o.honorMetric,
    hn: String(o.honorN),
    hp: o.honorPooled ? "1" : "0",
  });
  return p.toString();
}

export function optionsFromQuery(q: URLSearchParams): ReportOptions {
  const list = (k: string) => (q.get(k) || "").split(",").map((x) => x.trim()).filter(Boolean);
  const t = Number(q.get("t"));
  const metrics = list("m").filter((k): k is MetricKey => MAIN_KEYS.has(k as MetricKey));
  const sections = list("s").filter((k): k is SectionId => ALL_SECTIONS.has(k as SectionId));
  const hm = q.get("hm") as MetricKey;
  const hn = Number(q.get("hn"));
  const me = q.get("me") as Measure;
  return {
    trimester: t === 2 || t === 3 ? t : 1,
    classes: list("c"),
    metrics: metrics.length ? metrics : DEFAULT_METRICS,
    measure: MEASURES.some((x) => x.id === me) ? me : "mean",
    sections: sections.length ? sections : ["general", "compare", "components", "honor"],
    honorMetric: MAIN_KEYS.has(hm) ? hm : "termAverage",
    honorN: Number.isFinite(hn) && hn >= 1 && hn <= 20 ? Math.round(hn) : 5,
    honorPooled: q.get("hp") !== "0",
  };
}

export const classesLabel = (classes: string[]) =>
  classes.length === 1 ? `فوج ${classes[0]}` : `الأفواج ${classes.join(" و ")}`;

/** محتوى التقرير حسب الخيارات (يُستعمل في اللوحة وفي صفحة الطباعة) */
export default function ReportDocument({ rows, options }: { rows: ReportRow[]; options: ReportOptions }) {
  const pooled = rowsOfClasses(rows, options.classes);
  const blocks = classBlocks(rows, options.classes);
  const metrics = metricsWithData(pooled, options.metrics.map(metricDef));
  const label = classesLabel(blocks.map((b) => b.className));
  const measureLabel = MEASURES.find((m) => m.id === options.measure)?.label;
  let n = 0;

  if (!blocks.length) {
    return <div className="p-6 text-center text-sm font-bold text-slate-400">لا توجد بيانات للأفواج المختارة في هذا الفصل.</div>;
  }

  return (
    <div className="space-y-6">
      {mixesLevels(blocks.map((b) => b.className)) && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-[11px] font-bold text-amber-900">
          ⚠️ الأفواج المختارة من مستويات مختلفة (أولى وثانية متوسط): البرنامج والفروض مختلفة، فالمقارنة بينها للاستئناس فقط.
        </div>
      )}

      {options.sections.includes("general") && (
        <section className="break-inside-avoid-page">
          <SectionTitle n={++n} title="المستوى العام لكل التلاميذ" sub={label} />
          {metrics.length ? <GeneralLevel rows={pooled} metrics={metrics} classesLabel={label} /> : <Empty />}
        </section>
      )}

      {options.sections.includes("compare") && blocks.length > 1 && (
        <section>
          <SectionTitle n={++n} title="مقارنة الأفواج" sub={`المقياس: ${measureLabel} • ★ الأفضل`} />
          {metrics.length ? <ClassCompare blocks={blocks} pooledRows={pooled} metrics={metrics} measure={options.measure} /> : <Empty />}
        </section>
      )}

      {options.sections.includes("components") && (
        <section>
          <SectionTitle n={++n} title="عناصر التقويم المستمر" sub="السلوك والمشاركة، الاستجوابات، الوظائف، الكراس" />
          <ComponentsSection blocks={blocks} pooledRows={pooled} />
        </section>
      )}

      {options.sections.includes("honor") && (
        <section>
          <SectionTitle n={++n} title="لوحة الشرف" />
          <HonorSection blocks={blocks} pooledRows={pooled} metric={options.honorMetric} n={options.honorN} showPooled={options.honorPooled} />
        </section>
      )}
    </div>
  );
}

const Empty = () => <div className="text-xs font-bold text-slate-400">لا توجد علامات مرصودة لهذه التقييمات.</div>;

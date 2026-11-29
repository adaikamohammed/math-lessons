import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { YearLessons } from "./YearLessons";
import { LEVELS } from "@/lib/types";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ level: string }> }): Promise<Metadata> {
  const { level } = await params;
  const lv = Number(level);
  if (lv !== 1 && lv !== 2) return pageMetadata("الدروس", "دروس الرياضيات");
  const label = LEVELS[lv].label;
  return pageMetadata(label, `دروس وأعمال موجهة وسلاسل وملخصات الرياضيات — ${label}.`);
}

export default async function YearPage({ params }: { params: Promise<{ level: string }> }) {
  const { level } = await params;
  const lv = Number(level);
  if (lv !== 1 && lv !== 2) notFound();
  return <YearLessons level={lv} />;
}

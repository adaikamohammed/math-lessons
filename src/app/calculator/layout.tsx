import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("محاكي معدل الفصل", "احسب معدل الفصل في الرياضيات وعلامة الاختبار المطلوبة.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

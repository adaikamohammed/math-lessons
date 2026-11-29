import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("كشف نقاط التلميذ", "استعلام عن علامات التقويم والفروض والمعدل الفصلي لمادة الرياضيات بتاريخ الميلاد.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

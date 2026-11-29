import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("ميثاق التقويم", "كيف تُحسب نقاط التقويم المستمر في الرياضيات (20/20).");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

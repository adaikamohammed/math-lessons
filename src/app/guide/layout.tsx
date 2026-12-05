import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("دليل الولي", "ميثاق التقويم، توجيهات الكراريس وسجل الإعلانات.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

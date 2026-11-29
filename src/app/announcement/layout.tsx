import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("الإعلان والتوجيهات", "توجيهات الأستاذ وتنظيم الكراريس والواجبات.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

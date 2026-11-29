import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("لوحة الشرف والنجوم", "التلاميذ المتميزون في الانضباط والاجتهاد في مادة الرياضيات.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

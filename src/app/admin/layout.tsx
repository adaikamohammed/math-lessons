import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("لوحة تحكم الأستاذ", "صفحة خاصة بالأستاذ.", { noindex: true });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

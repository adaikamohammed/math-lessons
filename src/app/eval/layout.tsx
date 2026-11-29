import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("دفتر التقييم الميداني", "صفحة خاصة بالأستاذ.", { noindex: true });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

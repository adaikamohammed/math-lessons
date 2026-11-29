import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("سجل الإعلانات", "إعلانات وتنبيهات مادة الرياضيات والمؤسسة.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

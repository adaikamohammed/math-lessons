import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("التميّز", "لوحة الشرف وهدايا وجوائز التفوق.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

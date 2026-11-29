import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("هدايا وجوائز التفوق", "جوائز وتحديات التفوق في مادة الرياضيات وشروط المشاركة.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

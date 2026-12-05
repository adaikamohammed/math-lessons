import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("التواصل", "استقبال الأولياء وصندوق الصراحة.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("أولياء أود استقبالهم", "مواعيد استقبال الأولياء ومواضيع المقابلة مع أستاذ الرياضيات.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

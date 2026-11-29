import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("صندوق الصراحة والتواصل", "رسائل وملاحظات مجهولة إلى أستاذ الرياضيات.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

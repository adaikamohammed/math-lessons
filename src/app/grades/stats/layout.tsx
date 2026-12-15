import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("مستوى الأفواج", "أرقام مجمّعة لمستوى أفواج الرياضيات: المعدلات ونسب النجاح وتوزيع النتائج، دون أي اسم.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

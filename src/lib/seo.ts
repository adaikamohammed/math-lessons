import type { Metadata } from "next";

export const SITE_NAME = "منصة الأستاذ محمد عدايكة للرياضيات";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://math-lessons-eta.vercel.app";

/** عنوان ووصف ومعاينة مشاركة (واتساب وغيره) لصفحة. العنوان يُلحَق به اسم الموقع تلقائياً */
export function pageMetadata(title: string, description: string, opts: { noindex?: boolean } = {}): Metadata {
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: SITE_NAME,
      locale: "ar_DZ",
      type: "website",
      images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: SITE_NAME }],
    },
    twitter: { card: "summary", title, description },
    ...(opts.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}

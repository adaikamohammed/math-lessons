import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { TeacherAccess } from "@/components/TeacherAccess";
import PWAInstallBanner from "@/components/PWAInstallBanner";
import VisitorTracker from "@/components/VisitorTracker";
import RouteTracker from "@/components/RouteTracker";
import { ThemeToggle } from "@/components/ThemeToggle";
import { RouteScope } from "@/components/RouteScope";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700", "800"],
  display: "swap",
  variable: "--font-cairo",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "منصة الأستاذ محمد عدايكة للرياضيات", template: `%s | ${SITE_NAME}` },
  description: "دروس الرياضيات للسنة الأولى والثانية متوسط ودفتر التقييم الميداني السريع - متوسطة باهي علي",
  manifest: "/manifest.json",
  openGraph: {
    siteName: SITE_NAME,
    locale: "ar_DZ",
    type: "website",
    images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: SITE_NAME }],
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "منصة عدايكة للرياضيات",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#059669",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable} suppressHydrationWarning>
      <head>
        {/* يضبط الوضع قبل الرسم لتفادي الوميض */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("jusoor_theme_v1");if(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)t="dark";document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){}`,
          }}
        />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body>
        <VisitorTracker />
        <RouteTracker />
        <ServiceWorkerRegister />
        <RouteScope />
        <PWAInstallBanner />
        <div className="mx-auto w-full max-w-6xl xl:max-w-7xl min-h-screen flex flex-col px-3 sm:px-6 lg:px-8">
          <div className="theme-bar flex justify-end pt-2">
            <ThemeToggle labeled />
          </div>
          <main className="flex-1 pb-10">{children}</main>
          <footer className="flex items-center justify-center gap-2 text-center text-xs text-slate-400 py-6 border-t border-slate-200/60 mt-auto">
            <span>الأستاذ محمد عدايكة — متوسطة باهي علي</span>
            <TeacherAccess />
          </footer>
        </div>
      </body>
    </html>
  );
}

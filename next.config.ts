import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/eval", destination: "/admin", permanent: true },
      { source: "/assessment", destination: "/guide?tab=assessment", permanent: true },
      { source: "/announcement", destination: "/guide?tab=announcement", permanent: true },
      { source: "/announcements", destination: "/guide?tab=announcements", permanent: true },
      { source: "/parents", destination: "/contact?tab=parents", permanent: true },
      { source: "/messages", destination: "/contact?tab=messages", permanent: true },
      { source: "/honor", destination: "/excellence?tab=honor", permanent: true },
      { source: "/rewards", destination: "/excellence?tab=rewards", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

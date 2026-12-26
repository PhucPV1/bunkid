import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Spec 2026-12-26 R1: every page is a static shell, so the copy the client
    // holds is good for as long as the app stays open. The default is 5
    // minutes, after which each tab switch waits for the network.
    staleTimes: { static: 7 * 24 * 60 * 60 },
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  
  // Pages: the browser must check with the server every time (cheap: 304 when nothing changed),
  // so after a deploy users get the new version without clearing the cache.
  // JS/CSS in /_next/static keep Next's own "cache forever" header (their file names change every build).
  async headers() {
    return [
      {
        source: "/:path((?!_next/static|_next/image).*)",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
    ];
  },
};

export default nextConfig;

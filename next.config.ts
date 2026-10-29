import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Staff and customer pages (shared with app/robots.ts). Read next to this file: the dev server may run from
// another folder, so neither a relative import nor process.cwd() finds it.
const PRIVATE_PATHS: string[] = JSON.parse(readFileSync(join(__dirname, "lib", "private-paths.json"), "utf8"));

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
      // Staff and customer pages: search engines must not list them (even if someone links to them).
      ...PRIVATE_PATHS.flatMap((path) =>
        [path, `${path}/:rest*`].map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] })),
      ),
    ];
  },
};

export default nextConfig;

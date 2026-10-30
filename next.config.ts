import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const PRIVATE_PATHS: string[] = JSON.parse(readFileSync(join(__dirname, "lib", "private-paths.json"), "utf8"));

const nextConfig: NextConfig = {
  output: "standalone",
  
  async headers() {
    return [
      {
        source: "/:path((?!_next/static|_next/image).*)",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
      ...PRIVATE_PATHS.flatMap((path) =>
        [path, `${path}/:rest*`].map((source) => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] })),
      ),
    ];
  },
};

export default nextConfig;

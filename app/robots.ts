import type { MetadataRoute } from "next";
import { PRIVATE_PATHS, SITE_URL } from "@/lib/config";

// /robots.txt: search engines may read the public pages (landing, guide, rules) and nothing else.
// This only asks politely; the private pages also send "noindex" (next.config.ts) and need a login anyway.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
    ...(SITE_URL && { sitemap: `${SITE_URL}/sitemap.xml` }),
  };
}

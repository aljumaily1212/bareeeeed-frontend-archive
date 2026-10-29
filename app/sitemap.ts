import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

// /sitemap.xml: the public pages for search engines. Needs the site's address (NEXT_PUBLIC_SITE_URL).
export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_URL) return [];
  return ["", "/tutorial", "/rules"].map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: "weekly" }));
}

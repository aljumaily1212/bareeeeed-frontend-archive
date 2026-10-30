import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!SITE_URL) return [];
  return ["", "/tutorial", "/rules"].map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: "weekly" }));
}

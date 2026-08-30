import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/site.config";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 1,
      alternates: { languages: { "pt-BR": `${SITE_URL}/`, en: `${SITE_URL}/en` } },
    },
    {
      url: `${SITE_URL}/en`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: { languages: { "pt-BR": `${SITE_URL}/`, en: `${SITE_URL}/en` } },
    },
  ];
}

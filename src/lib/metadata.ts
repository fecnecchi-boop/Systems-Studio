import type { Metadata } from "next";
import { getDict, LANG_PATH } from "@/content";
import { SITE_URL, type Lang } from "@/content/site.config";

export function buildMetadata(lang: Lang): Metadata {
  const d = getDict(lang);
  const path = LANG_PATH[lang];

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: d.meta.title,
      template: "%s — Systems Studio",
    },
    description: d.meta.description,
    applicationName: "Systems Studio",
    authors: [{ name: "Systems Studio" }],
    creator: "Systems Studio",
    publisher: "Systems Studio",
    keywords:
      lang === "pt"
        ? [
            "site para restaurante",
            "site sob medida",
            "desenvolvimento web",
            "software para comércio local",
            "studio de desenvolvimento",
            "site institucional restaurante",
          ]
        : [
            "restaurant website",
            "custom website",
            "web development studio",
            "software for local business",
          ],
    alternates: {
      canonical: path,
      languages: {
        "pt-BR": LANG_PATH.pt,
        en: LANG_PATH.en,
        "x-default": LANG_PATH.pt,
      },
    },
    openGraph: {
      type: "website",
      siteName: "Systems Studio",
      locale: lang === "pt" ? "pt_BR" : "en_US",
      alternateLocale: lang === "pt" ? "en_US" : "pt_BR",
      url: path,
      title: d.meta.title,
      description: d.meta.description,
    },
    twitter: {
      card: "summary_large_image",
      title: d.meta.title,
      description: d.meta.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
    formatDetection: { telephone: false, address: false, email: false },
  };
}

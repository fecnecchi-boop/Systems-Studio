import { pt } from "./dict.pt";
import { en } from "./dict.en";
import type { Lang } from "./site.config";

export type { Dict } from "./dict.pt";
export type { Lang };

export const dicts = { pt, en } as const;

export function getDict(lang: Lang) {
  return dicts[lang];
}

/** Caminho da própria página em cada idioma — usado no toggle e no hreflang. */
export const LANG_PATH: Record<Lang, string> = {
  pt: "/",
  en: "/en",
};

export const LANG_HTML: Record<Lang, string> = {
  pt: "pt-BR",
  en: "en",
};

export const OTHER_LANG: Record<Lang, Lang> = {
  pt: "en",
  en: "pt",
};

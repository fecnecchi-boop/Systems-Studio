import { track } from "@vercel/analytics";
import type { Lang } from "@/content/site.config";

/**
 * Conversão principal do site: clique no CTA de WhatsApp.
 * `where` identifica de qual seção veio (header, hero, contato, footer),
 * pra dar pra ver no painel qual bloco converte.
 */
export function trackWhatsApp(where: string, lang: Lang) {
  try {
    track("whatsapp_cta", { where, lang });
  } catch {
    /* analytics nunca deve quebrar a navegação */
  }
}

export function trackLangSwitch(from: Lang, to: Lang) {
  try {
    track("lang_switch", { from, to });
  } catch {
    /* noop */
  }
}

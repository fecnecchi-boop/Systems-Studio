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

/**
 * Ferramenta de cardápio (/cardapio). Mede o funil de prospecção:
 * link gerado → link enviado → dono do restaurante chamando no WhatsApp.
 */
export type MenuAction =
  | "link_copy"
  | "link_whatsapp"
  | "link_open"
  | "json_download"
  | "preview_cta";

export function trackMenu(action: MenuAction, props?: Record<string, string | number>) {
  try {
    track("menu_tool", { action, ...props });
  } catch {
    /* noop */
  }
}

/* ---------------------------------------------------------------------
 *  Cardápio em página — formatação e links
 *
 *  Regra de segurança: a prévia NUNCA renderiza uma URL que veio do link.
 *  WhatsApp, Instagram e mapa são montados aqui a partir de dados limpos
 *  (dígitos, @, texto de endereço), então um link adulterado não consegue
 *  colocar um `javascript:` ou um site de phishing dentro da página.
 * ------------------------------------------------------------------- */

import type { Menu, Price } from "./types";

const BRL = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const BRL_WHOLE = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** Cardápio todo em preço redondo mostra "45" em vez de "45,00". */
export function usesWholePrices(menu: Pick<Menu, "sections">) {
  let any = false;
  for (const s of menu.sections) {
    for (const it of s.items) {
      for (const p of it.prices) {
        any = true;
        if (p.cents % 100 !== 0) return false;
      }
    }
  }
  return any;
}

export function formatMoney(cents: number, whole = false) {
  return whole ? BRL_WHOLE.format(cents / 100) : BRL.format(cents / 100);
}

/** Leitura completa para leitor de tela: "P, 45 reais e 90 centavos". */
export function priceAria(p: Price) {
  const reais = Math.floor(p.cents / 100);
  const cent = p.cents % 100;
  const value = `${reais} ${reais === 1 ? "real" : "reais"}${cent ? ` e ${cent} centavos` : ""}`;
  return p.label ? `${p.label}, ${value}` : value;
}

/** "Café da manhã" → "cafe-da-manha" */
export function slugify(s: string) {
  return (
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "secao"
  );
}

/** Busca sem acento e sem caixa: "pao" acha "Pão". */
export function fold(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/**
 * Número de WhatsApp em dígitos com DDI. Aceita como a pessoa digitar:
 * "(11) 98765-4321" vira 5511987654321. Fora de 12–13 dígitos, descarta.
 */
export function cleanWhatsapp(input: string) {
  let d = input.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return d.length >= 12 && d.length <= 13 ? d : "";
}

/** "@casa.sete", "instagram.com/casa.sete/" ou "casa.sete" → "casa.sete" */
export function cleanInstagram(input: string) {
  const t = input
    .trim()
    .replace(/^https?:\/\/(?:www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(t) ? t : "";
}

export function whatsappHref(digits: string, text?: string) {
  const d = cleanWhatsapp(digits);
  if (!d) return null;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function instagramHref(handle: string) {
  const h = cleanInstagram(handle);
  return h ? `https://instagram.com/${h}` : null;
}

export function mapsHref(address: string) {
  const a = address.trim();
  return a ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}` : null;
}

/** (11) 98765-4321 — só para exibir. */
export function prettyPhone(digits: string) {
  const d = cleanWhatsapp(digits).replace(/^55/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}

export function todayISO(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

/** "2026-11-27" → "27 de novembro de 2026" */
export function longDate(iso: string) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} de ${month} de ${m[1]}` : "";
}

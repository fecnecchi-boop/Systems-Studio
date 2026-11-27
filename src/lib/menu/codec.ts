/* ---------------------------------------------------------------------
 *  Cardápio em página — o cardápio dentro do link
 *
 *  Não há servidor nem banco: o cardápio inteiro vai comprimido no
 *  fragmento da URL (a parte depois do #). O fragmento nunca é enviado ao
 *  servidor, então a Vercel serve a mesma página estática para todo
 *  mundo e o conteúdo só existe no aparelho de quem abre.
 *
 *    /cardapio/ver#m1.<deflate + base64url de um JSON compacto>
 *
 *  Quem abre o link pode ter recebido qualquer coisa — por isso o decode
 *  trata tudo como entrada hostil: limita o tamanho descomprimido (contra
 *  "zip bomb"), confere tipo campo a campo, corta texto longo, remove
 *  caracteres de controle e de inversão de direção, e descarta o resto.
 * ------------------------------------------------------------------- */

import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";
import {
  THEMES,
  type Menu,
  type MenuItem,
  type MenuSection,
  type Price,
} from "./types.ts";
import { cleanInstagram, cleanWhatsapp } from "./format.ts";

export const HASH_PREFIX = "m1.";

export const LIMITS = {
  /** bytes do JSON descomprimido */
  json: 600_000,
  sections: 80,
  itemsPerSection: 300,
  items: 1500,
  pricesPerItem: 8,
  notes: 20,
  name: 80,
  tagline: 140,
  hours: 140,
  address: 160,
  section: 80,
  item: 140,
  desc: 500,
  label: 32,
  note: 240,
} as const;

/* ---------------- formato compacto ----------------
 *  menu:  [versão, nome, frase, horário, endereço, whatsapp, instagram,
 *          tema, data, seções, notas]
 *  seção: [título, itens]
 *  item:  [nome, descrição?, preço?]  preço = centavos | [[rótulo, centavos], …]
 */
type WirePrice = number | Array<[string, number]>;
type WireItem = [string, string?, WirePrice?];
type WireSection = [string, WireItem[]];

function trimTail<T extends unknown[]>(arr: T): T {
  let end = arr.length;
  while (end > 1) {
    const v = arr[end - 1];
    const empty = v === "" || v === undefined || (Array.isArray(v) && v.length === 0);
    if (!empty) break;
    end--;
  }
  return arr.slice(0, end) as T;
}

function wirePrice(prices: Price[]): WirePrice | undefined {
  if (!prices.length) return undefined;
  if (prices.length === 1 && !prices[0].label) return prices[0].cents;
  return prices.map((p) => [p.label, p.cents] as [string, number]);
}

function toWire(menu: Menu) {
  const sections: WireSection[] = menu.sections.map((s) => [
    s.title,
    s.items.map((it) => trimTail([it.name, it.desc, wirePrice(it.prices)] as WireItem)),
  ]);
  return trimTail([
    1,
    menu.name,
    menu.tagline,
    menu.hours,
    menu.address,
    menu.whatsapp,
    menu.instagram,
    Math.max(0, THEMES.indexOf(menu.theme)),
    menu.updated,
    sections,
    menu.notes,
  ]);
}

/* ---------------- base64url ---------------- */

function toB64Url(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(s: string) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/* ---------------- encode ---------------- */

/** Payload do fragmento, sem o "#". */
export function encodeMenu(menu: Menu) {
  const json = JSON.stringify(toWire(menu));
  return HASH_PREFIX + toB64Url(deflateSync(strToU8(json), { level: 9 }));
}

/* ---------------- decode (entrada hostil) ---------------- */

// controle, e caracteres que invertem a direção do texto (usados para
// disfarçar conteúdo: "‮moc.lacol" lido como "local.com")
const UNSAFE_CHARS = /[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿]/g;

function str(v: unknown, max: number) {
  if (typeof v !== "string") return "";
  return v.replace(UNSAFE_CHARS, " ").replace(/\s{2,}/g, " ").trim().slice(0, max);
}

function cents(v: unknown) {
  return typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 10_000_000 ? v : 0;
}

function readPrices(v: unknown): Price[] {
  if (typeof v === "number") {
    const c = cents(v);
    return c ? [{ label: "", cents: c }] : [];
  }
  if (!Array.isArray(v)) return [];
  const out: Price[] = [];
  for (const p of v.slice(0, LIMITS.pricesPerItem)) {
    if (!Array.isArray(p)) continue;
    const c = cents(p[1]);
    if (c) out.push({ label: str(p[0], LIMITS.label), cents: c });
  }
  return out;
}

function readSections(v: unknown): MenuSection[] {
  if (!Array.isArray(v)) return [];
  const out: MenuSection[] = [];
  let total = 0;
  for (const s of v.slice(0, LIMITS.sections)) {
    if (!Array.isArray(s) || !Array.isArray(s[1])) continue;
    const items: MenuItem[] = [];
    for (const it of s[1].slice(0, LIMITS.itemsPerSection)) {
      if (total >= LIMITS.items) break;
      if (!Array.isArray(it)) continue;
      const name = str(it[0], LIMITS.item);
      if (!name) continue;
      items.push({ name, desc: str(it[1], LIMITS.desc), prices: readPrices(it[2]) });
      total++;
    }
    if (items.length) out.push({ title: str(s[0], LIMITS.section), items });
  }
  return out;
}

export type DecodeError = "empty" | "invalid" | "version";

export function decodeMenu(payload: string): { menu: Menu } | { error: DecodeError } {
  const raw = payload.replace(/^#/, "").trim();
  if (!raw) return { error: "empty" };
  const m = raw.match(/^m(\d+)\.([A-Za-z0-9_-]+)$/);
  if (!m) return { error: "invalid" };
  if (m[1] !== "1") return { error: "version" };

  let data: unknown;
  try {
    const bytes = fromB64Url(m[2]);
    const buf = inflateSync(bytes, { out: new Uint8Array(LIMITS.json) });
    // o buffer cheio = conteúdo maior do que qualquer cardápio real
    if (buf.length >= LIMITS.json) return { error: "invalid" };
    data = JSON.parse(strFromU8(buf));
  } catch {
    return { error: "invalid" };
  }
  if (!Array.isArray(data) || data[0] !== 1) return { error: "invalid" };

  const theme = THEMES[typeof data[7] === "number" ? data[7] : 0] ?? THEMES[0];
  const updated = typeof data[8] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data[8]) ? data[8] : "";
  const menu: Menu = {
    name: str(data[1], LIMITS.name),
    tagline: str(data[2], LIMITS.tagline),
    hours: str(data[3], LIMITS.hours),
    address: str(data[4], LIMITS.address),
    whatsapp: cleanWhatsapp(str(data[5], 20)),
    instagram: cleanInstagram(str(data[6], 40)),
    theme,
    updated,
    sections: readSections(data[9]),
    notes: Array.isArray(data[10])
      ? data[10].slice(0, LIMITS.notes).map((n) => str(n, LIMITS.note)).filter(Boolean)
      : [],
  };
  if (!menu.sections.length) return { error: "invalid" };
  return { menu };
}

/** Link da prévia (o que vai para o dono do restaurante). */
export function viewUrl(origin: string, menu: Menu) {
  return `${origin}/cardapio/ver#${encodeMenu(menu)}`;
}

/** Link que reabre o cardápio no editor. */
export function editUrl(origin: string, menu: Menu) {
  return `${origin}/cardapio#${encodeMenu(menu)}`;
}

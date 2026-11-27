/* ---------------------------------------------------------------------
 *  Cardápio em página — leitor de cardápio
 *
 *  Recebe o texto do jeito que ele chega: colado de um PDF, copiado de
 *  uma foto pelo celular (Live Text / Google Lens) ou digitado no
 *  WhatsApp. Devolve seções, itens e preços.
 *
 *  Não existe formato obrigatório. O leitor usa os sinais que um cardápio
 *  real costuma ter — seção em MAIÚSCULAS, preço no fim da linha, pontinho
 *  entre nome e preço, descrição na linha de baixo, preço numa linha
 *  própria — e decide linha a linha. Quando erra, três marcas forçam a
 *  leitura (e são elas que o formato "arrumado" usa):
 *
 *      # Seção          → sempre seção
 *      > descrição      → sempre descrição do item anterior
 *      - Item           → sempre item (mesmo sem preço)
 *      * observação     → nota de rodapé (taxa de serviço etc.)
 *
 *  Este arquivo é puro (sem React, sem DOM) para rodar igual no navegador
 *  e nos testes (`npm test`).
 * ------------------------------------------------------------------- */

import type { MenuItem, MenuSection, Price } from "./types";

export type LineRole =
  | "blank"
  | "section"
  | "item"
  | "desc"
  | "price"
  | "note"
  | "title";

export type LineInfo = {
  role: LineRole;
  /** Trechos de preço na linha original, [início, fim). Para o realce. */
  prices: Array<[number, number]>;
  /** Item sem preço — vira aviso no editor. */
  warn?: "no-price";
};

export type ParseResult = {
  sections: MenuSection[];
  notes: string[];
  /** Uma entrada por linha do texto, na mesma ordem. */
  lines: LineInfo[];
  /** Linha de origem de cada item: itemLine[seção][item]. */
  itemLine: number[][];
  /** Linha de origem de cada seção (-1 = seção implícita, sem título). */
  sectionLine: number[];
  /** Nome do restaurante, quando o texto começa por ele. Senão "". */
  nameGuess: string;
  stats: { sections: number; items: number; priced: number };
};

/* =====================================================================
 *  Vocabulário
 * ===================================================================== */

/** Rótulos de variação de preço: P/M/G, taça/garrafa, 300ml/500ml… */
const KNOWN_LABELS = new Set([
  "p", "m", "g", "gg", "xg", "pp", "f",
  "broto", "pequena", "pequeno", "média", "media", "médio", "medio",
  "grande", "gigante", "família", "familia", "individual",
  "inteira", "inteiro", "meia", "meio", "1/2", "porção", "porcao",
  "meia porção", "meia porcao", "porção inteira", "dose", "taça", "taca",
  "garrafa", "copo", "jarra", "caneca", "lata", "long neck", "longneck",
  "simples", "duplo", "dupla", "triplo", "tripla",
  "combo", "mini", "kids", "infantil", "adulto", "normal", "especial",
  "tradicional", "premium", "gelado", "quente", "natural", "unidade",
  "un", "und", "kg", "o kg", "cada", "solo", "executivo", "completo",
  "completa", "almoço", "almoco", "jantar", "por pessoa", "p/ pessoa",
  "a unidade", "por porção", "por porcao",
]);

/** Quantidades: 300ml, 1,5l, 8 pedaços, 2 pessoas, p/ 2, 1/2… */
const SIZE_RE =
  /^(?:\d+(?:[.,]\d+)?\s?(?:ml|l|lt|cl|g|gr|kg|oz|cm|un|und|unid|unidades?|p[çc]s?|pe[çc]as?|peda[çc]os?|fatias?|pessoas?|por[çc](?:[ãa]o|[õo]es)|x)|(?:p\/|para|pra)\s?\d+(?:\s?pessoas?)?|\d+\/\d+(?:\s?por[çc][ãa]o)?)$/iu;

/** Palavra depois de um número que indica quantidade, não preço. */
const UNIT_AFTER_RE =
  /^\s?(?:ml|l|lt|lts|litros?|cl|kg|kgs|oz|cm|un|und|unid|unidades?|p[çc]s?|pe[çc]as?|peda[çc]os?|fatias?|pessoas?|por[çc](?:[ãa]o|[õo]es)|anos?|min|minutos?|h|hs|hr|hrs|horas?|dias?|sabores?|op[çc](?:[ãa]o|[õo]es)|itens|tipos?)(?![\p{L}])/iu;

/** Gramas só em minúscula: "45 G 65" é tamanho G, "300 g" é peso. */
const GRAMS_AFTER_RE = /^\s?(?:g|gr|grs)(?![\p{L}])/u;

/** Palavra antes de um número que indica que ele faz parte do nome. */
const WORD_BEFORE_NUMBER = new Set([
  "para", "pra", "p/", "x", "nº", "n°", "no", "nr", "num", "número",
  "numero", "mesa", "serve", "servem", "às", "as", "até", "ate", "das",
  "desde", "em", "combo", "kit", "opção", "opcao", "menu", "top", "lote",
  "c/", "s/", "com", "sem", "+",
]);

/** Contato no meio do cardápio ("Peça pelo WhatsApp (11) 98765-4321", "@casa"). */
const CONTACT_RE = /(?:\(?\d{2}\)?\s?)?\d{4,5}[-\s.]?\d{4}(?!\d)|https?:\/\/|www\.|(?:^|\s)@[\w.]{2,}/iu;

/** Notas de rodapé típicas — viram observação, não item. */
const NOTE_RE =
  /taxa de servi[cç]o|servi[cç]o (?:n[aã]o )?inclu[ís]|meramente ilustrativ|imagens? (?:s[aã]o )?(?:meramente )?ilustrativ|\baceitamos\b|n[aã]o aceitamos|pre[cç]os? sujeitos?|sujeit[oa]s? a altera|valores? em reais|\bgorjeta\b|^obs\b|^observa[cç]/iu;

/** Linhas genéricas que não são seção nem item ("Cardápio", "Cardápio da semana"). */
const GENERIC_TITLE_RE =
  /^(?:nosso |o )?(?:card[aá]pio|menu|carta)(?: (?:da semana|do dia|de hoje|da casa|completo|digital))?$/iu;

/**
 * Palavras de nome de seção. Servem para reconhecer "Petiscos" como seção
 * mesmo num cardápio que usa MAIÚSCULAS nas outras — mistura comum quando
 * o texto vem de mais de uma fonte. Uma linha conta como seção conhecida
 * quando TODAS as palavras dela estão aqui (ou são conectivos).
 */
const SECTION_VOCAB = new Set(
  `entradas entrada petiscos petisco porcoes porcao pratos prato principais
  quentes frios massas pizzas lanches sanduiches hamburgueres burgers burguers
  saladas sopas caldos carnes aves peixes frutos mar grelhados executivos
  executivo kids infantil sobremesas doces salgadas salgados bebidas sucos
  refrigerantes cervejas chopp chope drinks drinques coqueteis vinhos destilados
  cafes chas combos acompanhamentos adicionais extras guarnicoes molhos sushis
  sushi sashimis temakis combinados hot rolls yakisoba espetos espetinhos
  churrasco rodizio buffet marmitas marmitex pasteis tapiocas crepes acai
  sorvetes milkshakes smoothies vegetarianos vegetariano veganos vegano gluten
  manha brunch almoco jantar happy hour promocoes mais pedidos destaques
  novidades especiais sugestoes chef casa tintos brancos roses espumantes alcool
  alcoolicos aperitivos antepastos risotos dia paes confeitaria bolos tortas
  naturais esfihas esfirras calzones beirutes wraps poke pokes bowls cafe`.split(/\s+/),
);
const SECTION_GLUE = new Set(["e", "&", "do", "da", "de", "dos", "das", "sem", "nao", "com", "/", "+"]);

function normalizeWord(w: string) {
  return w.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function isKnownSection(s: string) {
  const t = s.replace(/\([^)]*\)/g, " ").replace(/[:.!]+\s*$/u, "").trim();
  const ws = t.split(/\s+/).filter(Boolean).map(normalizeWord);
  if (!ws.length || ws.length > 5) return false;
  let core = 0;
  for (const w of ws) {
    if (SECTION_VOCAB.has(w)) core++;
    else if (!SECTION_GLUE.has(w)) return false;
  }
  return core > 0;
}

/** Preposições e artigos que ficam em minúscula ao arrumar MAIÚSCULAS. */
const SMALL_WORDS = new Set([
  "a", "à", "ao", "aos", "as", "às", "com", "da", "das", "de", "do",
  "dos", "e", "em", "na", "nas", "no", "nos", "o", "os", "ou", "para",
  "pra", "por", "sem", "sob", "sobre", "um", "uma", "of", "and", "the",
  "di", "del", "della", "al", "alla", "la", "le", "y",
]);

/** Siglas que continuam em maiúscula. */
const KEEP_UPPER = new Set([
  "IPA", "APA", "NEIPA", "ESB", "BBQ", "XL", "XG", "GG", "XXL", "PF",
  "VIP", "DJ", "TV", "SP", "RJ", "MG", "BR", "USA", "NY", "UK", "QR",
  "II", "III", "IV",
]);

/* =====================================================================
 *  Texto
 * ===================================================================== */

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);

function letters(s: string) {
  return s.replace(/[^\p{L}]/gu, "");
}

export function isAllCaps(s: string) {
  const l = letters(s);
  return l.length >= 2 && l === l.toUpperCase() && l !== l.toLowerCase();
}

const startsLower = (s: string) => /^[\p{Ll}]/u.test(s.trim());

function capitalize(w: string) {
  // X-BURGUER → X-Burguer · COCA-COLA → Coca-Cola
  return w
    .split("-")
    .map((part) => {
      const i = part.search(/\p{L}/u);
      if (i < 0) return part;
      return part.slice(0, i) + part.charAt(i).toUpperCase() + part.slice(i + 1);
    })
    .join("-");
}

/**
 * "FILÉ À OSWALDO ARANHA" → "Filé à Oswaldo Aranha". Só mexe em texto
 * inteiro em maiúsculas — caixa escolhida pelo restaurante fica como está.
 */
export function smartCase(s: string) {
  if (!isAllCaps(s.replace(/\([^)]*\)/g, ""))) return s;
  let first = true;
  return s
    .split(/(\s+)/)
    .map((tok) => {
      if (!tok.trim()) return tok;
      const bare = letters(tok);
      if (bare && !isAllCaps(tok) && bare.length > 1) {
        first = false;
        return tok;
      }
      if (KEEP_UPPER.has(bare)) {
        first = false;
        return tok;
      }
      const low = tok.toLowerCase();
      const isFirst = first;
      first = false;
      if (/^\d/.test(low)) return low; // 300ML → 300ml
      if (!isFirst && SMALL_WORDS.has(low)) return low;
      return capitalize(low);
    })
    .join("");
}

/** Descrição toda em maiúsculas vira frase: "PÃO, TOMATE" → "Pão, tomate". */
function sentenceCase(s: string) {
  if (!isAllCaps(s)) return s;
  const low = s.toLowerCase();
  const i = low.search(/\p{L}/u);
  return i < 0 ? low : low.slice(0, i) + low.charAt(i).toUpperCase() + low.slice(i + 1);
}

/** Tira pontilhado, separadores e espaços sobrando nas pontas. */
function cleanEdges(s: string) {
  return s
    .replace(/^[\s.·…_|:;,/–—-]+/u, "")
    .replace(/[\s.·…_|:;,/–—-]+$/u, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function cleanName(s: string) {
  return cleanEdges(s.replace(/\*\*/g, "").replace(/\s*(?:[Rr]\s?\$)\s*$/u, ""));
}

function looksLikeDesc(s: string) {
  const t = s.trim();
  if (!t) return false;
  if (/^[\p{Ll}(+&]/u.test(t)) return true;
  if (t.includes(",")) return true;
  const n = words(t).length;
  if (n >= 6) return true;
  if (n >= 4 && /\s(?:de|da|do|das|dos|com|e|ao|à|na|no|em)\s/iu.test(t)) return true;
  if (/^(?:serve[m]?|para|pra|p\/)\s+\d/iu.test(t)) return true;
  if (/^\d+\s?(?:g|gr|kg|ml|l|un|unid|unidades?|pe[çc]as?|fatias?|peda[çc]os?)\b/iu.test(t)) return true;
  return /^(?:acompanha|servid[oa]|feit[oa]|cont[ée]m|op[çc][ãa]o|op[çc][õo]es|escolha|base de|com|sem|molho)(?![\p{L}])/iu.test(t);
}

/**
 * Linha com cara de nome de prato: começa em maiúscula, curta, sem
 * vírgula nem ponto final. Usada para não engolir um prato sem preço
 * como descrição do anterior — erro que sumiria com o prato sem aviso.
 * O erro contrário (descrição lida como item) aparece no editor como
 * "item sem preço", então é o lado seguro para errar.
 */
function looksLikeName(s: string) {
  const t = s.trim();
  return /^[\p{Lu}]/u.test(t) && words(t).length <= 7 && !t.includes(",") && !/[.;:]$/.test(t);
}

/** Seção com sinal forte: MAIÚSCULAS ou dois-pontos no fim. */
function isStrongHeader(s: string) {
  const t = s.trim();
  const n = words(t).length;
  if (n === 0 || n > 8) return false;
  if (/:\s*$/.test(t)) return true;
  const main = t.replace(/\([^)]*\)/g, "");
  return isAllCaps(main) && letters(main).length >= 3 && !main.includes(",");
}

/**
 * Seção com sinal fraco: "Massas", "Carnes e Aves" — linha curta,
 * capitalizada. `relaxed` dispensa a capitalização de cada palavra
 * ("Mais pedidos"), quando o contexto já sustenta a leitura.
 */
function isWeakHeader(s: string, relaxed = false) {
  const t = s.trim();
  const w = words(t);
  if (w.length === 0 || w.length > 4) return false;
  if (t.includes(",") || /[.!?]$/.test(t) || startsLower(t)) return false;
  if (/\d/.test(t)) return false;
  if (w.length === 1 || relaxed) return true;
  return w.every((x) => letters(x).length < 4 || /^[\p{Lu}]/u.test(x));
}

function isLabelLike(s: string) {
  const t = s.trim().replace(/\s*\([^)]*\)\s*$/u, "");
  if (!t) return false;
  if (KNOWN_LABELS.has(t.toLowerCase()) || SIZE_RE.test(t)) return true;
  return words(t).length <= 2 && t.length <= 16 && /^[\p{Ll}\d]/u.test(t);
}

function isKnownLabel(s: string) {
  const t = s.trim();
  return KNOWN_LABELS.has(t.toLowerCase()) || SIZE_RE.test(t);
}

/* =====================================================================
 *  Preço
 * ===================================================================== */

type Cand = { start: number; end: number; cents: number; strong: boolean };

/** R$ 45 · R$45,90 · R$ 1.250,00 · RS 45 (erro comum de OCR) */
const RS_RE =
  /(?<![\p{L}\p{N}])[Rr]\s?[$S]\s?(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?(?:,-)?)(?![\p{L}\p{N}%])/gu;

/** 45,90 · 1.250,00 · 45.90 · 45,- */
const DEC_RE =
  /(?<![\p{L}\p{N}.,$])(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d+\.\d{2}|\d+,-)(?![\p{L}\p{N}%]|[.,]\d)/gu;

/** 45 — inteiro solto. Só vale como preço com contexto (ver bareOk). */
const BARE_RE =
  /(?<![\p{L}\p{N}/:$+#ºª°'"´`-])(\d{1,4})(?![\p{L}\p{N}.,/:%°ºª'"])/gu;

/** Telefone na linha desliga a leitura de inteiros soltos. */
const PHONE_RE = /(?:\(?\d{2}\)?\s?)?\d{4,5}[-\s.]?\d{4}(?!\d)/;

/** Separador explícito logo antes do número: pontilhado, tab, barra, travessão. */
const EXPLICIT_SEP_BEFORE = /(?:\.{2,}|…|_{2,}|\t|\||\s[–—])\s*$/u;

export function toCents(token: string): number {
  let t = token.replace(/^[Rr]\s?[$S]\s?/u, "").trim();
  if (/,-$/.test(t)) return parseInt(t, 10) * 100;
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(t)) {
    t = t.replace(/\./g, "").replace(",", ".");
  } else {
    t = t.replace(",", ".");
  }
  const v = Number.parseFloat(t);
  return Number.isFinite(v) ? Math.round(v * 100) : 0;
}

function overlaps(a: Cand, list: Cand[]) {
  return list.some((b) => a.start < b.end && b.start < a.end);
}

function bareOk(body: string, start: number, end: number, bareMode: boolean) {
  const before = body.slice(0, start);
  const after = body.slice(end);

  // "1.250" ou "3,5": o número é continuação de outro. Pontilhado ("....22") vale.
  if (/[.,]$/.test(before) && !/(?:\.{2,}|…)$/.test(before)) return false;

  // fora do modo "inteiros", só com separador explícito antes ou logo
  // depois de um rótulo de tamanho ("P 45 M 55 G 65")
  const prevTok = before.match(/(\S+)\s*$/u)?.[1] ?? "";
  if (!bareMode && !EXPLICIT_SEP_BEFORE.test(before) && !isKnownLabel(prevTok)) {
    return false;
  }

  const prev = before.match(/([\p{L}/º°.+]+)\s*$/u)?.[1]?.toLowerCase();
  if (prev && WORD_BEFORE_NUMBER.has(prev)) return false;

  if (UNIT_AFTER_RE.test(after) || GRAMS_AFTER_RE.test(after)) return false;

  // "Rua das Flores, 123" — número depois de vírgula é endereço
  if (/,\s*$/.test(before)) return false;

  // número seguido de palavra comum faz parte do nome ("Pizza 4 queijos")
  const next = after.match(/^\s*([\p{L}][\p{L}/]*)/u)?.[1];
  if (next && !/^\s*[/|·•;,–—]/u.test(after)) {
    const nextTwo = after.match(/^\s*([\p{L}][\p{L}/]*\s+[\p{L}]+)/u)?.[1];
    if (!isKnownLabel(next) && !(nextTwo && isKnownLabel(nextTwo))) return false;
  }
  return true;
}

function findCandidates(body: string, bareMode: boolean): Cand[] {
  const found: Cand[] = [];
  for (const m of body.matchAll(RS_RE)) {
    found.push({
      start: m.index!,
      end: m.index! + m[0].length,
      cents: toCents(m[0]),
      strong: true,
    });
  }
  for (const m of body.matchAll(DEC_RE)) {
    const c = { start: m.index!, end: m.index! + m[0].length, cents: toCents(m[0]), strong: true };
    if (!overlaps(c, found)) found.push(c);
  }
  if (!PHONE_RE.test(body)) {
    for (const m of body.matchAll(BARE_RE)) {
      const start = m.index!;
      const end = start + m[0].length;
      const c = { start, end, cents: toCents(m[0]), strong: false };
      if (overlaps(c, found)) continue;
      if (!bareOk(body, start, end, bareMode)) continue;
      found.push(c);
    }
  }
  return found
    .filter((c) => c.cents > 0 && c.cents <= 10_000_000)
    .sort((a, b) => a.start - b.start);
}

/** Texto depois do último preço que ainda deixa a linha ser "de preço". */
const TRAILING_JUNK_RE = /^[\s.,;:*)\]|/–—-]*$/u;
const TRAILING_UNIT_RE =
  /^\s*(?:cada|o kg|\/\s?kg|kg|por pessoa|p\/\s?pessoa|a unidade|unidade|un\.?|a por[çc][ãa]o|por por[çc][ãa]o)\s*\.?$/iu;

type Group = { name: string; desc: string; prices: Price[] };
type Detected = { groups: Group[]; ranges: Array<[number, number]> };

/** Primeiro rótulo de uma linha com várias variações: "Suco natural 300ml". */
function splitFirstLabel(name: string): [string, string] {
  const t = name.trim();
  const explicit = t.match(/^(.*\S)\s*(?:\s[–—|]\s|\.{2,}|…|\t)\s*([^–—|]{1,24})$/u);
  if (explicit && words(explicit[2]).length <= 3) {
    return [explicit[1], explicit[2].trim()];
  }
  const w = words(t);
  for (const n of [2, 1]) {
    if (w.length > n) {
      const tail = w.slice(-n).join(" ");
      if (isKnownLabel(tail)) return [w.slice(0, -n).join(" "), tail];
    }
  }
  if (w.length >= 1 && w.length <= 2 && isKnownLabel(t)) return ["", t];
  return [t, ""];
}

/**
 * Rótulo de um preço único: "Croissant un." · "Pão francês (kg)" ·
 * "Vinho — taça" (o formato arrumado escreve assim).
 */
function splitSingleLabel(name: string): [string, string] {
  const t = cleanEdges(name);
  const explicit = t.match(/^(.*\S)\s*(?:\s[–—|]\s|\.{2,}|…|\t)\s*([^–—|]{1,24})$/u);
  if (explicit && isKnownLabel(explicit[2].trim())) return [explicit[1], explicit[2].trim()];
  const unit = t.match(/^(.*\S)\s+\(?((?:o\s)?kg|un|unid|und|cada|100\s?g)\)?\.?$/iu);
  if (unit && letters(unit[1]).length >= 2) return [unit[1], unit[2]];
  return [name, ""];
}

/** "Bruschetta - pão, tomate" → nome + descrição na mesma linha. */
function splitNameDesc(s: string): [string, string] {
  const sep = s.match(/^(.+?)(?:\s[-–—]\s|:\s)(.+)$/u);
  if (sep) {
    const left = sep[1].trim();
    const right = sep[2].trim();
    const leftWords = words(left).length;
    if (
      leftWords >= 1 &&
      leftWords <= 6 &&
      (startsLower(right) || right.includes(",") || words(right).length >= 3)
    ) {
      return [left, right];
    }
  }
  const paren = s.match(/^(.*\S)\s*\(([^()]+)\)\s*$/u);
  if (paren && letters(paren[1]).length >= 2) return [paren[1].trim(), paren[2].trim()];
  return [s.trim(), ""];
}

function detect(body: string, bareMode: boolean): Detected | null {
  const cands = findCandidates(body, bareMode);
  if (!cands.length) return null;

  // o último preço precisa fechar a linha (com folga para pontuação,
  // unidade "cada/o kg" ou uma descrição colada depois de preço forte)
  const last = cands[cands.length - 1];
  const tail = body.slice(last.end);
  let tailDesc = "";
  let tailLabel = "";
  if (!TRAILING_JUNK_RE.test(tail)) {
    const paren = tail.match(/^\s*\(([^()]+)\)\s*\.?\s*$/u);
    if (paren) tailDesc = paren[1].trim();
    else if (TRAILING_UNIT_RE.test(tail)) tailLabel = cleanEdges(tail);
    else if (last.strong) tailDesc = cleanEdges(tail);
    else return null;
  }

  // agrupa: rótulo curto entre preços = variação do mesmo item;
  // texto longo entre preços = outro item (duas colunas coladas)
  const groups: Array<{ name: string; prices: Array<{ label: string; c: Cand }> }> = [];
  let cursor = 0;
  for (const c of cands) {
    const gap = body.slice(cursor, c.start);
    const cur = groups[groups.length - 1];
    if (!cur) {
      groups.push({ name: gap, prices: [{ label: "", c }] });
    } else {
      const label = cleanEdges(gap);
      const prev = cur.prices[cur.prices.length - 1];
      const hasSep = /[/|·•;,–—-]/u.test(gap);
      if (!label && !hasSep && (!prev.c.strong || !c.strong)) {
        // "Combo 2 29" — o número anterior era parte do nome
        cur.prices.pop();
        cur.name += (prev.label ? prev.label + " " : "") + body.slice(prev.c.start, prev.c.end) + gap;
        cur.prices.push({ label: "", c });
      } else if (!label || isLabelLike(label)) {
        cur.prices.push({ label, c });
      } else {
        groups.push({ name: gap, prices: [{ label: "", c }] });
      }
    }
    cursor = c.end;
  }

  const ranges: Array<[number, number]> = [];
  const out: Group[] = groups.map((g, gi) => {
    let name = g.name;
    if (g.prices.length > 1) {
      const [n, label] = splitFirstLabel(cleanEdges(name));
      name = n;
      g.prices[0].label = label;
    } else if (!tailLabel) {
      const [n, label] = splitSingleLabel(name);
      name = n;
      g.prices[0].label = label;
    }
    for (const p of g.prices) ranges.push([p.c.start, p.c.end]);
    const isLast = gi === groups.length - 1;
    const prices: Price[] = g.prices.map((p, pi) => ({
      label:
        isLast && pi === g.prices.length - 1 && tailLabel
          ? cleanEdges(`${p.label} ${tailLabel}`)
          : cleanEdges(p.label),
      cents: p.c.cents,
    }));
    const [n, d] = splitNameDesc(cleanName(name));
    const desc = [d, isLast ? tailDesc : ""].filter(Boolean).join(" ");
    return { name: n, desc, prices };
  });

  return { groups: out, ranges };
}

/** Como a linha termina: em preço forte (",00", "R$"), em inteiro, ou não. */
function endingKind(body: string): "strong" | "bare" | null {
  const cands = findCandidates(body, true);
  const last = cands[cands.length - 1];
  if (!last || !TRAILING_JUNK_RE.test(body.slice(last.end))) return null;
  return last.strong ? "strong" : "bare";
}

/* =====================================================================
 *  Leitura linha a linha
 * ===================================================================== */

type Forced = "section" | "desc" | "note" | null;

type Prepared = {
  blank: boolean;
  forced: Forced;
  /** linha começava com marcador de lista ("- ", "• ", "1.") */
  bullet: boolean;
  /** texto útil, sem marcador */
  body: string;
  /** onde `body` começa na linha original */
  offset: number;
};

const BULLET_RE = /^(?:[•·▪●○◦►▸–—-]+|\d{1,3}[.)](?!\d))\s+/u;

function prepare(raw: string): Prepared {
  const lead = raw.length - raw.trimStart().length;
  let body = raw.trim();
  let offset = lead;
  // linha vazia ou só de enfeite ("-----", "=====", "* * *")
  if (!/[\p{L}\p{N}]/u.test(body)) {
    return { blank: true, forced: null, bullet: false, body: "", offset };
  }

  // formatação do WhatsApp (*negrito*, _itálico_, ~riscado~) não é marca
  // — troca as marcas por espaço, para o realce continuar no lugar certo
  body = body.replace(
    /(^|\s)([*_~])(?=\S)([^*_~\n]*?\S)\2(?=\s|$|[.,:;!?])/gu,
    (_m, pre: string, _mk: string, inner: string) => `${pre} ${inner} `,
  );
  offset += body.length - body.trimStart().length;
  body = body.trim();

  const marker = body.match(/^(#+|>|\*(?!\*))\s*/u);
  if (marker) {
    const forced: Forced =
      marker[1][0] === "#" ? "section" : marker[1] === ">" ? "desc" : "note";
    offset += marker[0].length;
    body = body.slice(marker[0].length).trim();
    if (!body) return { blank: true, forced: null, bullet: false, body: "", offset };
    return { blank: false, forced, bullet: false, body, offset };
  }

  const bullet = body.match(BULLET_RE);
  if (bullet && body.length > bullet[0].length) {
    offset += bullet[0].length;
    body = body.slice(bullet[0].length);
    return { blank: false, forced: null, bullet: true, body, offset };
  }
  return { blank: false, forced: null, bullet: false, body, offset };
}

type Kind = "blank" | "section" | "desc" | "note" | "text" | "priced" | "priceOnly";

export function parseMenu(input: string): ParseResult {
  const raw = input.replace(/\r\n?/g, "\n").split("\n");
  const pre = raw.map(prepare);

  // 1. preço em inteiro ("Risoto 68") ou com centavos ("Risoto 68,00")?
  let strongEnds = 0;
  let bareEnds = 0;
  for (const p of pre) {
    if (p.blank || p.forced) continue;
    const e = endingKind(p.body);
    if (e === "strong") strongEnds++;
    else if (e === "bare") bareEnds++;
  }
  const bareMode = bareEnds > strongEnds;

  // 2. preço de cada linha
  const det: Array<Detected | null> = pre.map((p) =>
    p.blank || p.forced ? null : detect(p.body, bareMode),
  );
  const kind: Kind[] = pre.map((p, i) => {
    if (p.blank) return "blank";
    if (p.forced) return p.forced;
    const d = det[i];
    if (!d) return "text";
    return d.groups.length === 1 && !d.groups[0].name ? "priceOnly" : "priced";
  });

  // 3. estilo do cardápio
  const strongHeaderCount = pre.filter(
    (p, i) => kind[i] === "text" && !p.bullet && isStrongHeader(p.body),
  ).length;
  const weakHeaders = strongHeaderCount === 0;

  /** índice da primeira linha depois da sequência de texto que começa em i */
  const runEnd = (i: number) => {
    let j = i;
    while (j < pre.length && kind[j] === "text") j++;
    return j;
  };

  // nomes de prato em MAIÚSCULAS com preço na linha de baixo? Cada bloco
  // "texto… / preço" vota: CAIXA seguida de descrição (ou sozinha) é nome;
  // CAIXA seguida de nome curto é seção.
  let capsNameVotes = 0;
  let capsHeaderVotes = 0;
  for (let i = 0; i < pre.length; i++) {
    if (kind[i] !== "text" || (i > 0 && kind[i - 1] === "text")) continue;
    const j = runEnd(i);
    if (kind[j] !== "priceOnly" || !isAllCaps(pre[i].body)) continue;
    if (j - i === 1) capsNameVotes++;
    else if (isAllCaps(pre[i + 1].body) || looksLikeDesc(pre[i + 1].body)) capsNameVotes++;
    else capsHeaderVotes++;
  }
  const capsAreNames = capsNameVotes > capsHeaderVotes;

  let lastPricedLine = -1;
  for (let i = 0; i < pre.length; i++) {
    if (kind[i] === "priced" || kind[i] === "priceOnly") lastPricedLine = i;
  }

  // 4. título do restaurante no topo ("CASA SETE" + "CARDÁPIO")
  const lines: LineInfo[] = pre.map(() => ({ role: "blank", prices: [] }));
  let nameGuess = "";
  const nonBlank = pre.map((p, i) => i).filter((i) => !pre[i].blank);
  for (const i of nonBlank.slice(0, 3)) {
    const plain = pre[i].body.replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim();
    if (kind[i] === "text" && GENERIC_TITLE_RE.test(plain)) {
      lines[i].role = "title";
      const first = nonBlank[0];
      if (first !== i && kind[first] === "text" && lines[first].role !== "title") {
        nameGuess = smartCase(cleanName(pre[first].body));
        lines[first].role = "title";
      }
    }
  }

  // 5. montagem
  const sections: MenuSection[] = [];
  const sectionLine: number[] = [];
  const itemLine: number[][] = [];
  const notes: string[] = [];
  // estado mutável num objeto: as atribuições acontecem dentro dos
  // helpers abaixo, e o TypeScript não acompanha atribuição em closure —
  // com `let` solto ele "estreitaria" tudo para null no laço
  type State = {
    cur: MenuSection | null;
    lastItem: MenuItem | null;
    /** item cujo preço vem numa linha de baixo */
    pending: MenuItem | null;
  };
  const st: State = { cur: null, lastItem: null, pending: null };
  let afterBlank = true;

  const startSection = (title: string, line: number) => {
    st.cur = { title: smartCase(cleanName(title)), items: [] };
    sections.push(st.cur);
    sectionLine.push(line);
    itemLine.push([]);
    st.lastItem = null;
    st.pending = null;
  };
  const ensureSection = () => {
    if (!st.cur) {
      st.cur = { title: "", items: [] };
      sections.push(st.cur);
      sectionLine.push(-1);
      itemLine.push([]);
    }
    return st.cur;
  };
  const addItem = (it: MenuItem, line: number) => {
    const s = ensureSection();
    const item: MenuItem = {
      name: smartCase(it.name),
      desc: sentenceCase(it.desc),
      prices: it.prices,
    };
    s.items.push(item);
    itemLine[itemLine.length - 1].push(line);
    st.lastItem = item;
    return item;
  };
  const appendDesc = (item: MenuItem, text: string) => {
    const t = sentenceCase(cleanEdges(text));
    if (!t) return;
    item.desc = item.desc ? `${item.desc} ${t}` : t;
  };
  const markPrices = (i: number) => {
    const d = det[i];
    if (!d) return;
    lines[i].prices = d.ranges.map(([a, b]) => [a + pre[i].offset, b + pre[i].offset]);
  };

  for (let i = 0; i < pre.length; i++) {
    const p = pre[i];
    const k = kind[i];
    const info = lines[i];

    if (info.role === "title") {
      afterBlank = false;
      continue;
    }
    if (k === "blank") {
      afterBlank = true;
      continue;
    }

    if (k === "section") {
      startSection(p.body, i);
      info.role = "section";
    } else if (k === "desc") {
      const target: MenuItem | null = st.pending ?? st.lastItem;
      if (target) {
        appendDesc(target, p.body);
        info.role = "desc";
      } else {
        notes.push(cleanEdges(p.body));
        info.role = "note";
      }
    } else if (k === "note") {
      notes.push(cleanEdges(p.body));
      info.role = "note";
    } else if (k === "priced") {
      const d = det[i]!;
      markPrices(i);
      const only = d.groups.length === 1 ? d.groups[0] : null;
      const last: MenuItem | null = st.lastItem;
      // "G 65,00" na linha de baixo de "Pizza P 45,00": é variação
      if (
        only &&
        last &&
        !afterBlank &&
        isKnownLabel(only.name) &&
        only.prices.length === 1 &&
        !only.prices[0].label
      ) {
        if (last.prices.length === 1 && !last.prices[0].label) {
          const [n, label] = splitFirstLabel(last.name);
          if (label && n) {
            last.name = n;
            last.prices[0].label = label;
          }
        }
        last.prices.push({ label: only.name, cents: only.prices[0].cents });
        info.role = "price";
      } else {
        for (const g of d.groups) addItem(g, i);
        info.role = "item";
      }
      st.pending = null;
    } else if (k === "priceOnly") {
      const d = det[i]!;
      markPrices(i);
      const prices = d.groups[0].prices;
      const target: MenuItem | null = st.pending ?? st.lastItem;
      if (target && target.prices.length === 0) {
        target.prices = prices;
        info.role = "price";
      } else if (target && prices.every((x) => x.label)) {
        target.prices.push(...prices);
        info.role = "price";
      } else {
        // preço sem dono
        info.role = "note";
        notes.push(cleanEdges(p.body));
      }
      st.pending = null;
    } else {
      // ---- linha de texto ----
      const t = p.body;
      const j = runEnd(i);
      const startsBlock = i === 0 || kind[i - 1] !== "text" || lines[i - 1].role === "title";

      if (!p.bullet && (NOTE_RE.test(t) || CONTACT_RE.test(t))) {
        notes.push(cleanEdges(t));
        info.role = "note";
      } else if (startsBlock && kind[j] === "priceOnly") {
        // bloco "nome / descrição / preço": decide tudo de uma vez
        let b = i;
        // descrição do item anterior que ficou antes do próximo nome
        // (PDF que quebrou a linha: "pão, tomate" / "Carpaccio" / "49,00")
        const prevItem: MenuItem | null = st.lastItem;
        if (prevItem && !afterBlank) {
          while (b < j - 1 && looksLikeDesc(pre[b].body) && !isStrongHeader(pre[b].body)) {
            appendDesc(prevItem, pre[b].body);
            lines[b].role = "desc";
            b++;
          }
        }
        const headerHere = (x: number) => {
          const s = pre[x].body;
          const next = pre[x + 1].body;
          if (pre[x].bullet) return false;
          if (/:\s*$/.test(s) && words(s).length <= 8) return true;
          if (isKnownSection(s)) return !looksLikeDesc(next);
          if (isStrongHeader(s)) {
            if (capsAreNames) return isAllCaps(next);
            return !looksLikeDesc(next);
          }
          // cardápio sem MAIÚSCULAS (iFood, WhatsApp): linha curta seguida
          // de nome — e não de descrição — é seção
          return weakHeaders && isWeakHeader(s, true) && !looksLikeDesc(next);
        };
        while (b < j - 1 && headerHere(b)) {
          startSection(pre[b].body, b);
          lines[b].role = "section";
          b++;
        }
        const item = addItem({ name: cleanName(pre[b].body), desc: "", prices: [] }, b);
        const [n, d] = splitNameDesc(item.name);
        item.name = n;
        if (d) appendDesc(item, d);
        lines[b].role = "item";
        for (let x = b + 1; x < j; x++) {
          appendDesc(item, pre[x].body);
          lines[x].role = "desc";
        }
        st.pending = item;
        i = j - 1;
      } else if (!p.bullet && (isStrongHeader(t) || (isKnownSection(t) && kind[j] !== "priceOnly"))) {
        startSection(t, i);
        info.role = "section";
      } else if (p.bullet) {
        addItem({ name: cleanName(t), desc: "", prices: [] }, i);
        info.role = "item";
      } else if (i > lastPricedLine && afterBlank && lastPricedLine >= 0) {
        // bloco solto depois do último preço: observação de rodapé
        notes.push(cleanEdges(t));
        info.role = "note";
      } else if (
        weakHeaders &&
        (afterBlank || !looksLikeDesc(t)) &&
        isWeakHeader(t) &&
        (kind[j] === "priced" || (kind[j] === "blank" && afterBlank))
      ) {
        startSection(t, i);
        info.role = "section";
      } else if (st.lastItem && (looksLikeDesc(t) || (!afterBlank && !looksLikeName(t)))) {
        appendDesc(st.lastItem, t);
        info.role = "desc";
      } else {
        const [n, d] = splitNameDesc(cleanName(t));
        addItem({ name: n, desc: d, prices: [] }, i);
        info.role = "item";
      }
    }
    afterBlank = false;
  }

  // 6. limpeza: seção vazia sai, item sem preço vira aviso
  const outSections: MenuSection[] = [];
  const outItemLine: number[][] = [];
  const outSectionLine: number[] = [];
  sections.forEach((s, si) => {
    if (!s.items.length) return;
    outSections.push(s);
    outItemLine.push(itemLine[si]);
    outSectionLine.push(sectionLine[si]);
  });
  for (const sec of outSections) {
    const m = sec.title.match(/^(.*\S)\s*\(([^()]+)\)\s*$/u);
    if (!m) continue;
    const labels = m[2]
      .split(/\s*(?:\/|\||,|\se\s)\s*/u)
      .map((x) => x.trim())
      .filter(Boolean);
    if (labels.length < 2 || labels.length > 5 || labels.some((l) => l.length > 20)) continue;
    let applied = false;
    for (const it of sec.items) {
      if (it.prices.length === labels.length && it.prices.every((x) => !x.label)) {
        it.prices.forEach((x, k) => (x.label = labels[k]));
        applied = true;
      }
    }
    if (applied) sec.title = m[1];
  }

  let items = 0;
  let priced = 0;
  outSections.forEach((s, si) =>
    s.items.forEach((it, ii) => {
      items++;
      if (it.prices.length) priced++;
      else {
        const line = outItemLine[si][ii];
        if (lines[line]) lines[line].warn = "no-price";
      }
    }),
  );

  return {
    sections: outSections,
    notes: notes.filter(Boolean),
    lines,
    itemLine: outItemLine,
    sectionLine: outSectionLine,
    nameGuess,
    stats: { sections: outSections.length, items, priced },
  };
}

/* =====================================================================
 *  Formato arrumado — o caminho de volta (link → texto editável)
 * ===================================================================== */

export function formatCents(cents: number) {
  const v = cents / 100;
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function priceText(prices: Price[]) {
  return prices
    .map((p) => (p.label ? `${p.label} ${formatCents(p.cents)}` : formatCents(p.cents)))
    .join(" / ");
}

/**
 * Escreve o cardápio no formato que o leitor entende sem ambiguidade.
 * `parseMenu(serializeMenu(m))` devolve as mesmas seções, itens e notas.
 */
export function serializeMenu(menu: { sections: MenuSection[]; notes: string[] }) {
  const out: string[] = [];
  for (const s of menu.sections) {
    if (out.length) out.push("");
    if (s.title) out.push(`# ${s.title}`);
    for (const it of s.items) {
      out.push(it.prices.length ? `${it.name} — ${priceText(it.prices)}` : `- ${it.name}`);
      if (it.desc) out.push(`> ${it.desc}`);
    }
  }
  if (menu.notes.length) {
    out.push("");
    for (const n of menu.notes) out.push(`* ${n}`);
  }
  return out.join("\n");
}

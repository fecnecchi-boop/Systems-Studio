import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateSync, strToU8 } from "fflate";
import { decodeMenu, encodeMenu, HASH_PREFIX, LIMITS } from "../codec.ts";
import { parseMenu } from "../parse.ts";
import { EXAMPLE_META, EXAMPLE_TEXT } from "../example.ts";
import { cleanInstagram, cleanWhatsapp, longDate } from "../format.ts";
import type { Menu } from "../types.ts";

function exampleMenu(): Menu {
  const r = parseMenu(EXAMPLE_TEXT);
  return {
    ...EXAMPLE_META,
    whatsapp: "5511987654321",
    instagram: "casasete",
    address: "Rua Sete, 7 — Centro",
    sections: r.sections,
    notes: r.notes,
    updated: "2026-11-27",
  };
}

/** Monta um payload arbitrário, como faria alguém adulterando o link. */
function forge(value: unknown) {
  const bytes = deflateSync(strToU8(JSON.stringify(value)));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return HASH_PREFIX + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

test("exemplo da Casa Sete: leitura esperada", () => {
  const r = parseMenu(EXAMPLE_TEXT);
  assert.equal(r.nameGuess, "Casa Sete");
  assert.deepEqual(
    r.sections.map((s) => [s.title, s.items.length]),
    [
      ["Entradas", 3],
      ["Massas e Risotos", 3],
      ["Sobremesas", 2],
      ["Bebidas", 4],
    ],
  );
  assert.deepEqual(r.notes, ["Taxa de serviço de 10% não inclusa"]);
  assert.equal(r.stats.priced, 12);
});

test("ida e volta pelo link devolve o mesmo cardápio", () => {
  const menu = exampleMenu();
  const payload = encodeMenu(menu);
  assert.ok(payload.startsWith(HASH_PREFIX));
  assert.match(payload, /^m1\.[A-Za-z0-9_-]+$/, "só caracteres seguros de URL");
  const back = decodeMenu(`#${payload}`);
  assert.ok("menu" in back);
  assert.deepEqual(back.menu, menu);
});

test("link de cardápio grande continua curto o bastante para WhatsApp", () => {
  // texto variado de propósito: texto repetido comprime bem demais e
  // daria uma falsa sensação de folga
  const words = (
    "tomate manjericão parmesão funghi alcaparras rúcula azeite alho cebola " +
    "pimenta limão queijo presunto bacon frango carne peixe camarão arroz " +
    "feijão batata mandioca farofa couve ovo creme manteiga ervas abóbora " +
    "gorgonzola provolone palmito milho ervilha cenoura brócolis berinjela"
  ).split(" ");
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const pick = (n: number) =>
    Array.from({ length: n }, () => words[Math.floor(rnd() * words.length)]).join(", ");
  const sections = ["Entradas", "Saladas", "Massas", "Carnes", "Sobremesas", "Bebidas"].map(
    (title) => ({
      title,
      items: Array.from({ length: 15 }, () => ({
        name: pick(2).replace(", ", " com "),
        desc: pick(5),
        prices: [{ label: "", cents: Math.round(1500 + rnd() * 9000) }],
      })),
    }),
  );
  const payload = encodeMenu({ ...exampleMenu(), sections });
  // 90 itens com descrição; WhatsApp aceita mensagens bem maiores, mas
  // link curto é link que ninguém corta ao copiar
  assert.ok(payload.length < 4000, `payload com ${payload.length} caracteres`);
});

test("link adulterado ou quebrado não derruba a página", () => {
  assert.deepEqual(decodeMenu(""), { error: "empty" });
  assert.deepEqual(decodeMenu("#"), { error: "empty" });
  assert.deepEqual(decodeMenu("#m2.abc"), { error: "version" });
  assert.deepEqual(decodeMenu("#m1.@@@"), { error: "invalid" });
  assert.deepEqual(decodeMenu("#m1.AAAA"), { error: "invalid" });
  assert.deepEqual(decodeMenu("#qualquer-coisa"), { error: "invalid" });
  // link cortado no meio (copiado pela metade)
  const p = encodeMenu(exampleMenu());
  assert.deepEqual(decodeMenu(p.slice(0, Math.floor(p.length / 2))), { error: "invalid" });
  // JSON válido mas sem forma de cardápio
  assert.deepEqual(decodeMenu(forge({ a: 1 })), { error: "invalid" });
  assert.deepEqual(decodeMenu(forge([1, "x", "", "", "", "", "", 0, "", []])), { error: "invalid" });
});

test("bomba de compressão é recusada sem alocar o conteúdo inteiro", () => {
  const huge = [1, "x".repeat(5_000_000), "", "", "", "", "", 0, "", [["a", [["b"]]]]];
  const payload = forge(huge);
  assert.ok(payload.length < 20_000);
  assert.deepEqual(decodeMenu(payload), { error: "invalid" });
});

test("decode limpa e limita cada campo", () => {
  const evil = [
    1,
    "Casa‮etes" + "y".repeat(500),
    { not: "a string" },
    "18h",
    "Rua A",
    "javascript:alert(1)",
    "https://evil.example/@x",
    99,
    "ontem",
    [
      ["Seção", [["Item\u0000 ok", 123, -5], ["", "sem nome"], ["Preços", "", [["P", 4500], ["G", 1.5], ["X", "10"], 7]]]],
      ["Vazia", []],
      "lixo",
    ],
    ["nota", 42],
  ];
  const r = decodeMenu(forge(evil));
  assert.ok("menu" in r);
  const m = r.menu;
  assert.equal(m.name.includes("‮"), false, "sem caractere de inversão");
  assert.ok(m.name.length <= LIMITS.name);
  assert.equal(m.tagline, "");
  assert.equal(m.whatsapp, "");
  assert.equal(m.instagram, "");
  assert.equal(m.theme, "papel");
  assert.equal(m.updated, "");
  assert.deepEqual(m.sections, [
    {
      title: "Seção",
      items: [
        { name: "Item ok", desc: "", prices: [] },
        { name: "Preços", desc: "", prices: [{ label: "P", cents: 4500 }] },
      ],
    },
  ]);
  assert.deepEqual(m.notes, ["nota"]);
});

test("limpeza de WhatsApp e Instagram", () => {
  assert.equal(cleanWhatsapp("(11) 98765-4321"), "5511987654321");
  assert.equal(cleanWhatsapp("+55 11 3456-7890"), "551134567890");
  assert.equal(cleanWhatsapp("123"), "");
  assert.equal(cleanInstagram("@casa.sete"), "casa.sete");
  assert.equal(cleanInstagram("https://www.instagram.com/casa_sete/?hl=pt"), "casa_sete");
  assert.equal(cleanInstagram("javascript:alert(1)"), "");
  assert.equal(longDate("2026-11-27"), "27 de novembro de 2026");
  assert.equal(longDate("x"), "");
});

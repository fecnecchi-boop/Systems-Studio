import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMenu, serializeMenu, smartCase, toCents } from "../parse.ts";
import type { MenuSection } from "../types.ts";

/** Resumo legível: [seção, [[nome, descrição, "rótulo valor / …"]]] */
function brief(sections: MenuSection[]) {
  return sections.map((s) => [
    s.title,
    s.items.map((it) => [
      it.name,
      it.desc,
      it.prices.map((p) => `${p.label ? p.label + " " : ""}${p.cents}`).join(" / "),
    ]),
  ]);
}

test("PDF clássico: pontilhado, MAIÚSCULAS, descrição embaixo, variações e rodapé", () => {
  const r = parseMenu(`CASA SETE
CARDÁPIO

ENTRADAS
Bruschetta de tomate ........................... 32,00
Pão italiano, tomate confitado e manjericão
Carpaccio de filé ................................ R$ 49,00
Lâminas finas, alcaparras, parmesão e rúcula
Pão de alho caseiro ............................. 18,90

MASSAS
Cappelletti in brodo ............................ 58,00
Caldo de galinha caipira, cappelletti recheado de carne
Risoto de funghi ................................. 68,00

BEBIDAS
Água sem gás ...................................... 6,00
Suco natural 300ml 12,00 | 500ml 16,00
Vinho tinto da casa taça 28,00 garrafa 120,00

Taxa de serviço de 10% não inclusa
Imagens meramente ilustrativas`);

  assert.equal(r.nameGuess, "Casa Sete");
  assert.deepEqual(brief(r.sections), [
    [
      "Entradas",
      [
        ["Bruschetta de tomate", "Pão italiano, tomate confitado e manjericão", "3200"],
        ["Carpaccio de filé", "Lâminas finas, alcaparras, parmesão e rúcula", "4900"],
        ["Pão de alho caseiro", "", "1890"],
      ],
    ],
    [
      "Massas",
      [
        ["Cappelletti in brodo", "Caldo de galinha caipira, cappelletti recheado de carne", "5800"],
        ["Risoto de funghi", "", "6800"],
      ],
    ],
    [
      "Bebidas",
      [
        ["Água sem gás", "", "600"],
        ["Suco natural", "", "300ml 1200 / 500ml 1600"],
        ["Vinho tinto da casa", "", "taça 2800 / garrafa 12000"],
      ],
    ],
  ]);
  assert.deepEqual(r.notes, ["Taxa de serviço de 10% não inclusa", "Imagens meramente ilustrativas"]);
  assert.equal(r.lines[0].role, "title");
  assert.equal(r.lines[1].role, "title");
  assert.equal(r.lines[3].role, "section");
  assert.equal(r.lines[5].role, "desc");
  assert.deepEqual(r.stats, { sections: 3, items: 8, priced: 8 });
});

test("preço na linha de baixo, com e sem descrição", () => {
  const r = parseMenu(`ENTRADAS
Carpaccio
Lâminas finas de filé com alcaparras
R$ 49,90
Bruschetta
R$ 32,00
PRATOS
Risoto de funghi
Arroz arbóreo, funghi secos e parmesão
68,00`);
  assert.deepEqual(brief(r.sections), [
    [
      "Entradas",
      [
        ["Carpaccio", "Lâminas finas de filé com alcaparras", "4990"],
        ["Bruschetta", "", "3200"],
      ],
    ],
    ["Pratos", [["Risoto de funghi", "Arroz arbóreo, funghi secos e parmesão", "6800"]]],
  ]);
  assert.equal(r.lines[3].role, "price");
});

test("nomes em MAIÚSCULAS com preço embaixo não viram seção", () => {
  const r = parseMenu(`ENTRADAS
CARPACCIO
Lâminas finas de filé
R$ 49,90
BRUSCHETTA
Pão italiano e tomate
R$ 32,00
POLPETTA
R$ 38,00`);
  assert.deepEqual(brief(r.sections), [
    [
      "Entradas",
      [
        ["Carpaccio", "Lâminas finas de filé", "4990"],
        ["Bruschetta", "Pão italiano e tomate", "3200"],
        ["Polpetta", "", "3800"],
      ],
    ],
  ]);
});

test("preço inteiro e seção sem MAIÚSCULAS (cardápio de WhatsApp)", () => {
  const r = parseMenu(`Lanches
X-Burguer 25
X-Salada 28
Pizza 4 queijos 52
Combo 2 39
Bebidas
Refrigerante lata 7
Água 5
Suco 300ml 9 | 500ml 13`);
  assert.deepEqual(brief(r.sections), [
    [
      "Lanches",
      [
        ["X-Burguer", "", "2500"],
        ["X-Salada", "", "2800"],
        ["Pizza 4 queijos", "", "5200"],
        ["Combo 2", "", "3900"],
      ],
    ],
    [
      "Bebidas",
      [
        ["Refrigerante lata", "", "700"],
        ["Água", "", "500"],
        ["Suco", "", "300ml 900 / 500ml 1300"],
      ],
    ],
  ]);
});

test("tamanhos P/M/G na mesma linha e variação na linha de baixo", () => {
  const r = parseMenu(`PIZZAS
Margherita P 45 M 55 G 65
Calabresa P 48 / G 68
Portuguesa P 50,00
G 70,00`);
  assert.deepEqual(brief(r.sections), [
    [
      "Pizzas",
      [
        ["Margherita", "", "P 4500 / M 5500 / G 6500"],
        ["Calabresa", "", "P 4800 / G 6800"],
        ["Portuguesa", "", "P 5000 / G 7000"],
      ],
    ],
  ]);
  assert.equal(r.lines[4].role, "price");
});

test("nome e descrição na mesma linha", () => {
  const r = parseMenu(`LANCHES
X-Salada – pão, hambúrguer 150g, queijo, alface e tomate 28,90
Combo 1: hambúrguer + batata + refri 39,90
Caipirinha (limão, morango ou maracujá) 22,00
Filé à parmegiana (serve 2) 129,90
Filé — Oswaldo Aranha 89,00`);
  assert.deepEqual(brief(r.sections), [
    [
      "Lanches",
      [
        ["X-Salada", "pão, hambúrguer 150g, queijo, alface e tomate", "2890"],
        ["Combo 1", "hambúrguer + batata + refri", "3990"],
        ["Caipirinha", "limão, morango ou maracujá", "2200"],
        ["Filé à parmegiana", "serve 2", "12990"],
        ["Filé — Oswaldo Aranha", "", "8900"],
      ],
    ],
  ]);
});

test("telefone, porcentagem, horário e endereço não viram preço", () => {
  const r = parseMenu(`Bar do Zé
Delivery (11) 3456-7890
Ter a Dom 18h às 23h
Rua das Flores, 123

PORÇÕES
Fritas 25
Calabresa acebolada 38
Serve 2 pessoas

10% de serviço`);
  const items = r.sections.flatMap((s) => s.items.map((i) => i.name));
  assert.deepEqual(items.slice(-2), ["Fritas", "Calabresa acebolada"]);
  const allCents = r.sections.flatMap((s) => s.items.flatMap((i) => i.prices.map((p) => p.cents)));
  assert.ok(!allCents.includes(789000) && !allCents.includes(7890 * 100));
  assert.ok(!allCents.includes(12300));
  assert.equal(r.sections.at(-1)!.items.at(-1)!.desc, "Serve 2 pessoas");
  assert.ok(r.notes.includes("10% de serviço"));
});

test("duas colunas coladas numa linha viram dois itens", () => {
  const r = parseMenu(`ENTRADAS
Pão de alho 18,00 Carpaccio de filé 49,00
Bruschetta 32,00 Polpetta ao sugo 38,00`);
  assert.deepEqual(brief(r.sections)[0][1], [
    ["Pão de alho", "", "1800"],
    ["Carpaccio de filé", "", "4900"],
    ["Bruschetta", "", "3200"],
    ["Polpetta ao sugo", "", "3800"],
  ]);
});

test("PDF que quebrou a linha: descrição, nome longo e preço embaixo", () => {
  const r = parseMenu(`ENTRADAS
Bruschetta de tomate ........ 32,00
Pão italiano, tomate e manjericão
Carpaccio de filé com lâminas finas de parmesão e alcaparras .......
49,00`);
  assert.deepEqual(brief(r.sections), [
    [
      "Entradas",
      [
        ["Bruschetta de tomate", "Pão italiano, tomate e manjericão", "3200"],
        ["Carpaccio de filé com lâminas finas de parmesão e alcaparras", "", "4900"],
      ],
    ],
  ]);
});

test("marcas explícitas: # seção, > descrição, - item, * nota", () => {
  const r = parseMenu(`# Da casa
- Pão de fermentação natural
> servido com manteiga de garrafa
Polpetta — 38,00
# Doces
Tiramisù — 28,00
* Pergunte pelo doce do dia`);
  assert.deepEqual(brief(r.sections), [
    [
      "Da casa",
      [
        ["Pão de fermentação natural", "servido com manteiga de garrafa", ""],
        ["Polpetta", "", "3800"],
      ],
    ],
    ["Doces", [["Tiramisù", "", "2800"]]],
  ]);
  assert.deepEqual(r.notes, ["Pergunte pelo doce do dia"]);
  assert.equal(r.lines[1].warn, "no-price");
});

test("formatos de preço", () => {
  assert.equal(toCents("R$ 1.250,00"), 125000);
  assert.equal(toCents("R$45"), 4500);
  assert.equal(toCents("45,90"), 4590);
  assert.equal(toCents("45.90"), 4590);
  assert.equal(toCents("45,-"), 4500);
  assert.equal(toCents("RS 12,5"), 1250);

  const r = parseMenu(`VINHOS
Malbec reserva R$1.250,00
Rosé 89.90
Espumante 120,-
Self-service R$ 69,90 o kg
Couvert artístico: R$ 15,00 por pessoa`);
  assert.deepEqual(brief(r.sections)[0][1], [
    ["Malbec reserva", "", "125000"],
    ["Rosé", "", "8990"],
    ["Espumante", "", "12000"],
    ["Self-service", "", "o kg 6990"],
    ["Couvert artístico", "", "por pessoa 1500"],
  ]);
});

test("realce: trechos de preço apontam para o texto original", () => {
  const line = "  Bruschetta ........ R$ 32,00";
  const r = parseMenu(line);
  const [[a, b]] = r.lines[0].prices;
  assert.equal(line.slice(a, b), "R$ 32,00");
});

test("MAIÚSCULAS viram caixa de cardápio, siglas ficam", () => {
  assert.equal(smartCase("FILÉ À OSWALDO ARANHA"), "Filé à Oswaldo Aranha");
  assert.equal(smartCase("CERVEJA IPA 600ML"), "Cerveja IPA 600ml");
  assert.equal(smartCase("X-BURGUER DA CASA"), "X-Burguer da Casa");
  assert.equal(smartCase("Já está bom"), "Já está bom");
});

test("ida e volta: o formato arrumado relê exatamente o mesmo cardápio", () => {
  const sections: MenuSection[] = [
    {
      title: "",
      items: [{ name: "Couvert", desc: "Pães, manteiga e azeitonas", prices: [{ label: "", cents: 1800 }] }],
    },
    {
      title: "Pizzas",
      items: [
        {
          name: "Margherita",
          desc: "",
          prices: [
            { label: "P", cents: 4500 },
            { label: "G", cents: 6500 },
          ],
        },
        {
          name: "Pizza 4 queijos",
          desc: "Muçarela, provolone, gorgonzola e parmesão",
          prices: [{ label: "", cents: 5200 }],
        },
        { name: "Doce do dia", desc: "Pergunte ao garçom", prices: [] },
        { name: "IPA", desc: "", prices: [{ label: "", cents: 2500 }] },
        {
          name: "Chope",
          desc: "",
          prices: [
            { label: "300ml", cents: 1200 },
            { label: "caneca 500ml", cents: 1800 },
          ],
        },
        {
          name: "Vinho da casa",
          desc: "",
          prices: [
            { label: "", cents: 2800 },
            { label: "garrafa", cents: 12000 },
          ],
        },
        { name: "Malbec", desc: "", prices: [{ label: "", cents: 125000 }] },
      ],
    },
  ];
  const notes = ["Taxa de serviço de 10%"];
  const text = serializeMenu({ sections, notes });
  const r = parseMenu(text);
  assert.deepEqual(r.sections, sections);
  assert.deepEqual(r.notes, notes);
});

test("texto vazio ou só lixo não quebra", () => {
  assert.deepEqual(parseMenu("").sections, []);
  assert.deepEqual(parseMenu("\n\n   \n").sections, []);
  const r = parseMenu("####\n>\n*\n----");
  assert.equal(r.stats.items, 0);
});

/* ---------------------------------------------------------------------
 *  Regressão: cardápios do jeito que chegam de verdade
 * ------------------------------------------------------------------- */

test("copiado do iFood: seção em caixa normal, preço embaixo", () => {
  const r = parseMenu(`Mais pedidos
Smash Burger Duplo
Dois smash de 90g, cheddar inglês e molho da casa no pão brioche
Serve 1 pessoa
R$ 38,90
Batata Rústica
Porção de batatas rústicas com alecrim e alho
R$ 24,90
Bebidas
Coca-Cola Lata 350ml
R$ 7,00
Guaraná Antarctica 2L
R$ 14,00`);
  assert.deepEqual(brief(r.sections), [
    [
      "Mais pedidos",
      [
        ["Smash Burger Duplo", "Dois smash de 90g, cheddar inglês e molho da casa no pão brioche Serve 1 pessoa", "3890"],
        ["Batata Rústica", "Porção de batatas rústicas com alecrim e alho", "2490"],
      ],
    ],
    [
      "Bebidas",
      [
        ["Coca-Cola Lata 350ml", "", "700"],
        ["Guaraná Antarctica 2L", "", "1400"],
      ],
    ],
  ]);
});

test("OCR de foto: pontilhado colado, RS no lugar de R$, ponto decimal", () => {
  const r = parseMenu(`PETISCOS
Bolinho de bacalhau (6 un.).......RS 42.90
Isca de tilápia.......R$39,90
Caipirinha.......22
Mandioca frita - 28,00`);
  assert.deepEqual(brief(r.sections)[0][1], [
    ["Bolinho de bacalhau", "6 un.", "4290"],
    ["Isca de tilápia", "", "3990"],
    ["Caipirinha", "", "2200"],
    ["Mandioca frita", "", "2800"],
  ]);
});

test("seção em caixa normal no meio de seções em MAIÚSCULAS", () => {
  const r = parseMenu(`CERVEJAS
Heineken 600ml 18
CHOPP
Pilsen 300ml 9 / 500ml 14
Petiscos
Amendoim 8
Torresmo 29`);
  assert.deepEqual(
    r.sections.map((s) => s.title),
    ["Cervejas", "Chopp", "Petiscos"],
  );
  assert.equal(r.sections[2].items.length, 2);
});

test("tamanhos no título da seção rotulam os preços dos itens", () => {
  const r = parseMenu(`PIZZAS (Broto / Grande)
Mussarela 38 / 62
Calabresa 42 / 68`);
  assert.deepEqual(brief(r.sections), [
    [
      "Pizzas",
      [
        ["Mussarela", "", "Broto 3800 / Grande 6200"],
        ["Calabresa", "", "Broto 4200 / Grande 6800"],
      ],
    ],
  ]);
});

test("preço por unidade e por quilo", () => {
  const r = parseMenu(`PÃES
Pão francês (kg) 18,90
Croissant un. 9,50
Vinho da casa — taça 28,00`);
  assert.deepEqual(brief(r.sections)[0][1], [
    ["Pão francês", "", "kg 1890"],
    ["Croissant", "", "un 950"],
    ["Vinho da casa", "", "taça 2800"],
  ]);
});

test("lista de WhatsApp: *negrito* não é nota, telefone vira observação", () => {
  const r = parseMenu(`*Cardápio da semana* 🍽️
Segunda: Feijoada R$ 35
Marmita P R$ 18 | M R$ 22 | G R$ 26
Peça pelo WhatsApp (11) 98765-4321`);
  assert.equal(r.lines[0].role, "title");
  assert.deepEqual(brief(r.sections)[0][1], [
    ["Segunda: Feijoada", "", "3500"],
    ["Marmita", "", "P 1800 / M 2200 / G 2600"],
  ]);
  assert.deepEqual(r.notes, ["Peça pelo WhatsApp (11) 98765-4321"]);
});

test("ano no nome do vinho não vira preço", () => {
  const r = parseMenu(`VINHOS TINTOS
Casillero del Diablo Cabernet Sauvignon 2021 ......... 189,00
Catena Zapata Malbec 2019 .................... 420,00`);
  assert.deepEqual(brief(r.sections)[0][1], [
    ["Casillero del Diablo Cabernet Sauvignon 2021", "", "18900"],
    ["Catena Zapata Malbec 2019", "", "42000"],
  ]);
});

test("ida e volta com rótulo em preço único", () => {
  const sections: MenuSection[] = [
    {
      title: "Self-service",
      items: [
        { name: "Buffet", desc: "", prices: [{ label: "o kg", cents: 6990 }] },
        { name: "Couvert artístico", desc: "", prices: [{ label: "por pessoa", cents: 1500 }] },
        { name: "Vinho da casa", desc: "", prices: [{ label: "taça", cents: 2800 }] },
      ],
    },
  ];
  assert.deepEqual(parseMenu(serializeMenu({ sections, notes: [] })).sections, sections);
});

test("prato sem preço logo depois de outro não vira descrição dele", () => {
  const r = parseMenu(`PETISCOS
Torresmo pururuca - 29,00
Caldo de mocotó
Pastel de carne 8,00
Com vinagrete da casa`);
  assert.deepEqual(brief(r.sections)[0][1], [
    ["Torresmo pururuca", "", "2900"],
    ["Caldo de mocotó", "", ""],
    ["Pastel de carne", "Com vinagrete da casa", "800"],
  ]);
  assert.equal(r.lines[2].warn, "no-price");
});

/* ---------------------------------------------------------------------
 *  Cardápio em página — modelo de dados
 *
 *  Um cardápio é só conteúdo estruturado: seções, itens e preços. Não há
 *  servidor nem banco — o cardápio inteiro viaja comprimido dentro do
 *  próprio link (ver codec.ts). Por isso o modelo é deliberadamente pequeno.
 * ------------------------------------------------------------------- */

/** Preço em centavos. `label` vazio = preço único ("Pizza 45,00"). */
export type Price = {
  label: string;
  cents: number;
};

export type MenuItem = {
  name: string;
  /** Descrição livre. String vazia quando não há. */
  desc: string;
  /** Zero, um ou vários preços (P/M/G, taça/garrafa, 300ml/500ml…). */
  prices: Price[];
};

export type MenuSection = {
  title: string;
  items: MenuItem[];
};

/**
 * Direção visual da prévia. São três de propósito: o ponto é mostrar ao
 * dono do restaurante que o desenho é uma escolha — não que exista um
 * tema pronto. O projeto real é desenhado do zero.
 */
export const THEMES = ["papel", "noite", "feira"] as const;
export type Theme = (typeof THEMES)[number];

/** Dados do restaurante — tudo opcional, menos o nome. */
export type MenuMeta = {
  name: string;
  tagline: string;
  hours: string;
  address: string;
  /** Só dígitos, com DDI. Ex.: 5511987654321 */
  whatsapp: string;
  /** Só o @, sem URL. Ex.: casasete */
  instagram: string;
  theme: Theme;
};

export type Menu = MenuMeta & {
  sections: MenuSection[];
  /** Observações soltas do fim do cardápio (taxa de serviço etc.). */
  notes: string[];
  /** Data em que o link foi gerado, AAAA-MM-DD. */
  updated: string;
};

export const EMPTY_META: MenuMeta = {
  name: "",
  tagline: "",
  hours: "",
  address: "",
  whatsapp: "",
  instagram: "",
  theme: "papel",
};

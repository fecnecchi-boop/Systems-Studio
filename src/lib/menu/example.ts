import type { MenuMeta } from "./types";

/**
 * Exemplo do editor: a Casa Sete, o restaurante fictício do projeto
 * conceito do site. O texto vem de propósito "sujo", como sai de um PDF —
 * pontilhado, MAIÚSCULAS, descrição na linha de baixo, duas variações de
 * preço na mesma linha e rodapé — para mostrar o leitor trabalhando.
 */
export const EXAMPLE_TEXT = `CASA SETE
CARDÁPIO

ENTRADAS
Pão da casa com manteiga de ervas ........ 18,00
Bruschetta de tomate confitado ........... 32,00
pão de fermentação natural, tomate assado e manjericão
Polpetta ao sugo ......................... 38,00
três almôndegas no molho de tomate da casa

MASSAS E RISOTOS
Cappelletti in brodo ..................... 58,00
caldo de galinha caipira, cappelletti recheado de carne
Tagliatelle à bolonhesa .................. 62,00
Risoto de funghi ......................... 68,00
funghi secchi, parmesão e manteiga noisette

SOBREMESAS
Tiramisù da casa ......................... 28,00
Panna cotta com frutas vermelhas  26,00

BEBIDAS
Água com ou sem gás ...................... 7,00
Suco da fruta 300ml 12,00 | 500ml 16,00
Vinho tinto da casa taça 28,00 garrafa 120,00
Café espresso ............................ 7,00

Taxa de serviço de 10% não inclusa.`;

export const EXAMPLE_META: MenuMeta = {
  name: "Casa Sete",
  tagline: "Cozinha de bairro, sete mesas.",
  hours: "Ter–Dom · 18h–23h",
  address: "",
  whatsapp: "",
  instagram: "",
  theme: "papel",
};

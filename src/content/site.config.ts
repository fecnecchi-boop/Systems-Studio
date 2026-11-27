/* =====================================================================
 *  SYSTEMS STUDIO — CONFIGURAÇÃO CENTRAL
 * =====================================================================
 *
 *  ⚠️  TUDO QUE PRECISA SER PREENCHIDO PELOS SÓCIOS ESTÁ NESTE ARQUIVO.
 *      Nenhum dado real foi inventado. Cada `TODO` abaixo é um campo
 *      que ainda está com placeholder e aparece no site como tal.
 *
 *      1. WHATSAPP  — número real (obrigatório: é a conversão do site)
 *      2. FOUNDERS  — nomes dos 4 sócios
 *      3. SYSTEMS   — descrição dos 2 sistemas reais já entregues
 *      4. SOCIAL    — e-mail (Instagram já preenchido)
 *      5. SITE_URL  — subdomínio Vercel definitivo
 *
 * ===================================================================== */

/** TODO(1): subdomínio Vercel definitivo. Também pode vir de env na Vercel. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://systemsstudio.vercel.app";

/** TODO(2): número real com DDI+DDD, só dígitos. Ex.: 5511987654321 */
export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "5500000000000";

/** Mensagem pré-preenchida que abre no WhatsApp, por idioma. */
export const WHATSAPP_MESSAGE = {
  pt: "Olá! Vim pelo site da Systems Studio e quero agendar uma reunião sobre um projeto.",
  en: "Hi! I came from the Systems Studio site and I'd like to book a meeting about a project.",
} as const;

/** Instagram confirmado pelos sócios. TODO(4): e-mail — `null` esconde o link. */
export const SOCIAL = {
  instagram: "https://instagram.com/systemsstudio_" as string | null,
  email: null as string | null,
};

export type Discipline = "tech" | "business";

export type Founder = {
  /** TODO(3): nome real do sócio. */
  name: string;
  discipline: Discipline;
  role: { pt: string; en: string };
  focus: { pt: string; en: string };
  /** Marque `false` depois de substituir o placeholder. */
  placeholder?: boolean;
};

/**
 * TODO(3): os 4 sócios — dois de tecnologia, dois de business.
 * Os nomes abaixo são placeholders literais e aparecem assim no site,
 * de propósito: melhor um campo visivelmente vazio do que um nome inventado.
 */
export const FOUNDERS: Founder[] = [
  {
    name: "Sócio 01 — nome",
    discipline: "tech",
    role: { pt: "Tecnologia", en: "Engineering" },
    focus: {
      pt: "Arquitetura, front-end e performance dos projetos entregues.",
      en: "Architecture, front-end and performance of delivered projects.",
    },
    placeholder: true,
  },
  {
    name: "Sócio 02 — nome",
    discipline: "tech",
    role: { pt: "Tecnologia", en: "Engineering" },
    focus: {
      pt: "Back-end, infraestrutura e integração dos sistemas em produção.",
      en: "Back-end, infrastructure and integration of systems in production.",
    },
    placeholder: true,
  },
  {
    name: "Sócio 03 — nome",
    discipline: "business",
    role: { pt: "Negócio", en: "Business" },
    focus: {
      pt: "Escopo, orçamento e condução das reuniões com o cliente.",
      en: "Scope, pricing and running the client conversations.",
    },
    placeholder: true,
  },
  {
    name: "Sócio 04 — nome",
    discipline: "business",
    role: { pt: "Negócio", en: "Business" },
    focus: {
      pt: "Relacionamento, conteúdo do projeto e acompanhamento da entrega.",
      en: "Relationship, project content and delivery follow-up.",
    },
    placeholder: true,
  },
];

export type BuiltSystem = {
  index: string;
  /** Tipo de sistema — o que ele é. */
  kind: { pt: string; en: string };
  /** Setor da empresa, sem nomeá-la. */
  sector: { pt: string; en: string };
  /** O que o sistema resolve. Sem métrica que não possa ser comprovada. */
  body: { pt: string; en: string };
  status: { pt: string; en: string };
  placeholder?: boolean;
};

/**
 * TODO(3): os 2 softwares reais feitos para empresas da família dos sócios.
 * Escrevi a moldura honesta (tipo de sistema + setor + o que resolve).
 * Substitua os textos marcados por `placeholder: true` pela descrição real.
 * NÃO adicione métrica, percentual ou depoimento que não possa ser comprovado.
 */
export const BUILT_SYSTEMS: BuiltSystem[] = [
  {
    index: "01",
    kind: {
      pt: "Sistema de gestão operacional interna",
      en: "Internal operations management system",
    },
    sector: { pt: "Setor — preencher", en: "Sector — to fill in" },
    body: {
      pt: "Descrição a preencher: qual processo manual esse sistema substituiu, o que ele controla hoje e quem usa no dia a dia.",
      en: "Description to fill in: which manual process this system replaced, what it controls today and who uses it daily.",
    },
    status: { pt: "Em produção", en: "In production" },
    placeholder: true,
  },
  {
    index: "02",
    kind: {
      pt: "Sistema de controle comercial",
      en: "Commercial control system",
    },
    sector: { pt: "Setor — preencher", en: "Sector — to fill in" },
    body: {
      pt: "Descrição a preencher: qual processo manual esse sistema substituiu, o que ele controla hoje e quem usa no dia a dia.",
      en: "Description to fill in: which manual process this system replaced, what it controls today and who uses it daily.",
    },
    status: { pt: "Em produção", en: "In production" },
    placeholder: true,
  },
];

export const NAV_SECTIONS = [
  "problema",
  "o-que-fazemos",
  "sistemas",
  "conceito",
  "diferencial",
  "time",
  "contato",
] as const;

export type Lang = "pt" | "en";

export function whatsappUrl(lang: Lang): string {
  const text = encodeURIComponent(WHATSAPP_MESSAGE[lang]);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
}

/**
 * WhatsApp da Systems Studio com mensagem livre. Usado na prévia de
 * cardápio: a mensagem já diz de qual restaurante o contato veio.
 */
export function whatsappUrlWith(text: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** true quando o número ainda é o placeholder — usado para avisar em dev. */
export const WHATSAPP_IS_PLACEHOLDER = WHATSAPP_NUMBER === "5500000000000";

/**
 * Aviso no log do build e do dev server. Sem isso, um deploy com o número
 * falso passa despercebido: a página sobe bonita e nenhum CTA funciona.
 */
if (WHATSAPP_IS_PLACEHOLDER && typeof window === "undefined") {
  console.warn(
    [
      "",
      "[Systems Studio] WHATSAPP_NUMBER ainda é o placeholder.",
      "Defina NEXT_PUBLIC_WHATSAPP_NUMBER ou edite src/content/site.config.ts",
      "antes de publicar — nenhum CTA funciona assim.",
      "",
    ].join("\n"),
  );
}

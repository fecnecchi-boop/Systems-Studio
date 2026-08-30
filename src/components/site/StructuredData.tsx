import { getDict } from "@/content";
import {
  SITE_URL,
  SOCIAL,
  WHATSAPP_IS_PLACEHOLDER,
  WHATSAPP_NUMBER,
  type Lang,
} from "@/content/site.config";

/**
 * JSON-LD para o Google entender o que é a Systems Studio.
 *
 * Regra que vale aqui igual vale na copy: nenhum campo inventado. Sem
 * endereço, sem nota de avaliação, sem faixa de preço, sem telefone
 * enquanto o número for placeholder — dado errado em structured data é
 * pior que dado ausente, porque o Google o exibe como se fosse fato.
 */
export function StructuredData({ lang }: { lang: Lang }) {
  const d = getDict(lang);
  const path = lang === "pt" ? "/" : "/en";

  const org: Record<string, unknown> = {
    "@type": "ProfessionalService",
    "@id": `${SITE_URL}/#studio`,
    name: "Systems Studio",
    url: SITE_URL,
    description: d.meta.description,
    logo: `${SITE_URL}/logo-mark.svg`,
    image: `${SITE_URL}/logo-mark.svg`,
    knowsLanguage: ["pt-BR", "en"],
    serviceType:
      lang === "pt"
        ? "Desenvolvimento de sites sob medida para comércio local"
        : "Custom website development for local businesses",
  };

  if (!WHATSAPP_IS_PLACEHOLDER) {
    org.telephone = `+${WHATSAPP_NUMBER}`;
  }

  const sameAs = [SOCIAL.instagram].filter((v): v is string => !!v);
  if (sameAs.length) org.sameAs = sameAs;

  if (SOCIAL.email) org.email = SOCIAL.email;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      org,
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#site`,
        url: SITE_URL,
        name: "Systems Studio",
        inLanguage: lang === "pt" ? "pt-BR" : "en",
        publisher: { "@id": `${SITE_URL}/#studio` },
      },
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}${path}#page`,
        url: `${SITE_URL}${path}`,
        name: d.meta.title,
        description: d.meta.description,
        inLanguage: lang === "pt" ? "pt-BR" : "en",
        isPartOf: { "@id": `${SITE_URL}/#site` },
        about: { "@id": `${SITE_URL}/#studio` },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // conteúdo é 100% nosso e serializado por JSON.stringify
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}

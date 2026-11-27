import type { Metadata } from "next";
import { MenuFromHash } from "@/components/menu/MenuFromHash";

/**
 * Prévia de cardápio — a página que o dono do restaurante recebe.
 * Estática: o cardápio vem no fragmento da URL e é montado no aparelho.
 * Fora do índice de busca: sem o fragmento ela não tem conteúdo.
 */
export const metadata: Metadata = {
  title: { absolute: "Prévia de cardápio — Systems Studio" },
  description:
    "O cardápio do seu restaurante como página: abre na hora no celular, tem busca por prato e dispensa zoom.",
  alternates: { canonical: "/cardapio/ver" },
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    siteName: "Systems Studio",
    locale: "pt_BR",
    url: "/cardapio/ver",
    title: "Seu cardápio, em página",
    description: "Uma prévia feita pela Systems Studio. Abra no celular.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Seu cardápio, em página",
    description: "Uma prévia feita pela Systems Studio. Abra no celular.",
  },
};

export default function MenuPreviewPage() {
  return <MenuFromHash />;
}

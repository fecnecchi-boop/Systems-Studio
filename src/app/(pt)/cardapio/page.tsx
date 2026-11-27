import type { Metadata } from "next";
import { MenuStudio } from "@/components/menu/MenuStudio";

/**
 * Ferramenta interna de prospecção: texto de cardápio → página de celular
 * → link para o dono do restaurante. Fora do índice e fora da navegação
 * do site de propósito — ver README, seção "Cardápio em página".
 */
export const metadata: Metadata = {
  title: { absolute: "Cardápio em página — Systems Studio" },
  description:
    "Ferramenta da Systems Studio: o texto de um cardápio vira uma página de celular com link para enviar.",
  alternates: { canonical: "/cardapio" },
  robots: { index: false, follow: false },
};

export default function MenuStudioPage() {
  return <MenuStudio />;
}

import type { ReactNode } from "react";
import type { Metadata } from "next";
import { fontVars } from "../../fonts";
import { TreinoProvider } from "@/treino/store";
import { TabBar } from "@/components/treino/TabBar";
import { Onboarding } from "@/components/treino/Onboarding";
import "../../globals.css";
import "./treino.css";

/*
 * Root layout próprio, no mesmo padrão dos grupos (pt) e (en): cada
 * grupo de rota deste projeto renderiza o próprio <html>. O app não
 * herda header, cursor autoral nem animações do site — são produtos
 * diferentes que só dividem o repositório e os tokens de cor.
 */

export const metadata: Metadata = {
  title: "Treino — registro e progressão",
  description:
    "Registro de treino com progressão de carga no core. Não substitui orientação profissional.",
  robots: { index: false, follow: false },
};

export const viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark" as const,
  // o app é uma ferramenta de uma mão só; zoom duplo atrapalha mais do
  // que ajuda, mas bloquear zoom quebra acessibilidade — só fixa a escala
  // inicial.
  initialScale: 1,
  width: "device-width",
};

export default function TreinoLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={fontVars}>
      <body className="bg-ink text-bone">
        <TreinoProvider>
          <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col">
            <main className="flex-1 px-4 pb-28 pad-safe-top">{children}</main>
            <TabBar />
          </div>
          <Onboarding />
        </TreinoProvider>
      </body>
    </html>
  );
}

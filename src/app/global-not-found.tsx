import Link from "next/link";
import { LogoMark } from "@/components/ui/Logo";
import { getDict } from "@/content";
import type { Metadata } from "next";
import { fontVars } from "./fonts";
import "./globals.css";

/**
 * 404 autoral. Em português porque é a raiz do site; /en só existe para a
 * home, então quem chega aqui veio de um link quebrado.
 *
 * Com root layouts múltiplos esta página não herda nenhum <html>, por isso
 * ela carrega o próprio — é o que o Next espera de um not-found global.
 */
export const metadata: Metadata = {
  title: "Página não encontrada — Systems Studio",
  robots: { index: false, follow: true },
};

export default function GlobalNotFound() {
  const dict = getDict("pt");

  return (
    <html lang="pt-BR" className={fontVars}>
      <body className="bg-ink text-bone">
        <main className="shell flex min-h-[100svh] flex-col justify-between py-10">
          <Link
            href="/"
            aria-label={`Systems Studio — ${dict.nav.home}`}
            className="inline-flex w-fit items-center gap-2.5"
          >
            <LogoMark className="h-[13px] w-auto" />
            <span className="type-label pt-px">Systems Studio</span>
          </Link>

          <div>
            <p className="type-label text-ash">Erro 404</p>
            <h1 className="type-mega stretch-tight mt-6 max-w-[14ch]">
              Essa página não existe.
            </h1>
            <p className="type-md mt-8 max-w-md text-ash">
              O endereço está errado ou a página saiu do ar. O site inteiro
              cabe numa página só — o caminho de volta é curto.
            </p>
            <Link
              href="/"
              className="mt-10 inline-flex items-center gap-3 rounded-full border border-bone bg-bone px-7 py-4 font-medium text-ink transition-colors hover:bg-transparent hover:text-bone"
            >
              Voltar para o início
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                aria-hidden="true"
                focusable="false"
              >
                <path d="M4 12h15M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>

          <p className="type-meta text-ash">
            Cada cliente, um sistema. Sem modelo pronto.
          </p>
        </main>
      </body>
    </html>
  );
}

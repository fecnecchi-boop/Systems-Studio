"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { decodeMenu, type DecodeError } from "@/lib/menu/codec";
import { MenuView } from "./MenuView";

/* O cardápio mora no fragmento (#…) — o servidor nunca vê. A página sai
 * estática do build e só no aparelho de quem abre ela vira um cardápio. */
const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const getHash = () => window.location.hash;
const getServerHash = (): string | null => null;

const ERRORS: Record<DecodeError, { title: string; body: string }> = {
  empty: {
    title: "Este link não tem cardápio.",
    body: "O endereço termina antes da parte que carrega o cardápio. Peça para reenviarem o link inteiro.",
  },
  invalid: {
    title: "O link chegou incompleto.",
    body: "Acontece quando ele é copiado pela metade ou alterado no caminho. Peça para reenviarem o link inteiro.",
  },
  version: {
    title: "Este link é de uma versão mais nova.",
    body: "Atualize a página. Se continuar assim, peça um link novo para quem te enviou.",
  },
};

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="shell flex min-h-[100svh] flex-col justify-between bg-ink py-10 text-bone">
      <a href="/" className="inline-flex w-fit items-center gap-2.5" aria-label="Systems Studio">
        <LogoMark className="h-[13px] w-auto" />
        <span className="type-label pt-px">Systems Studio</span>
      </a>
      <div className="max-w-xl">{children}</div>
      <p className="type-meta text-ash">Prévia de cardápio</p>
    </main>
  );
}

export function MenuFromHash() {
  const hash = useSyncExternalStore(subscribe, getHash, getServerHash);
  const result = useMemo(() => (hash === null ? null : decodeMenu(hash)), [hash]);
  const menu = result && "menu" in result ? result.menu : null;

  // aba com o nome do restaurante. Os metadados do Next podem chegar
  // depois da hidratação e trocar o <title> de volta — o observador
  // reaplica enquanto a página estiver aberta.
  useEffect(() => {
    if (!menu) return;
    const want = `${menu.name || "Cardápio"} · cardápio`;
    const apply = () => {
      if (document.title !== want) document.title = want;
    };
    apply();
    const obs = new MutationObserver(apply);
    obs.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => obs.disconnect();
  }, [menu]);

  if (!result) {
    return (
      <Shell>
        <p className="type-label text-ash" role="status">
          Abrindo o cardápio…
        </p>
        <noscript>
          <p className="type-md mt-6 text-bone">
            O cardápio precisa de JavaScript ligado para abrir.
          </p>
        </noscript>
      </Shell>
    );
  }

  if ("error" in result) {
    const e = ERRORS[result.error];
    return (
      <Shell>
        <p className="type-label text-ash">Prévia de cardápio</p>
        <h1 className="type-xl stretch-tight mt-5">{e.title}</h1>
        <p className="type-md mt-6 text-ash">{e.body}</p>
      </Shell>
    );
  }

  return <MenuView menu={result.menu} mode="page" banner editHref={`/cardapio${hash}`} />;
}

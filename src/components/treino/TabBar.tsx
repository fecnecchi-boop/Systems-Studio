"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/*
 * Barra fixa no rodapé: com o celular na mão durante o treino, o polegar
 * alcança a base da tela, não o topo. Quatro abas é o limite antes de os
 * alvos ficarem menores que o dedo.
 */

interface Tab {
  href: string;
  label: string;
  icon: ReactNode;
}

const icon = (path: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-5 w-5"
    aria-hidden="true"
  >
    {path}
  </svg>
);

const TABS: Tab[] = [
  {
    href: "/treino",
    label: "Hoje",
    icon: icon(
      <>
        <path d="M4 12h3l2-5 3 10 2.5-7L17 12h3" />
      </>,
    ),
  },
  {
    href: "/treino/historico",
    label: "Histórico",
    icon: icon(
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </>,
    ),
  },
  {
    href: "/treino/exercicios",
    label: "Exercícios",
    icon: icon(
      <>
        <path d="M6 9v6M18 9v6M3 11v2M21 11v2M6 12h12" />
      </>,
    ),
  },
  {
    href: "/treino/assistente",
    label: "Assistente",
    icon: icon(
      <>
        <path d="M21 12a8 8 0 1 1-3.1-6.3" />
        <path d="M8 12h.01M12 12h.01M16 12h.01" />
        <path d="M4 20l1.8-3.2" />
      </>,
    ),
  },
];

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-4 bg-ink/95 backdrop-blur"
    >
      <ul className="mx-auto flex w-full max-w-lg pad-safe-bottom">
        {TABS.map((tab) => {
          // "/treino" só está ativo na raiz; as outras casam com subrotas
          const active =
            tab.href === "/treino"
              ? pathname === "/treino"
              : pathname.startsWith(tab.href);
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`tap flex flex-col items-center justify-center gap-1 px-1 pt-2 pb-1 transition-colors ${
                  active ? "text-bone" : "text-ash hover:text-bone-3"
                }`}
              >
                {tab.icon}
                <span className="tab-label w-full truncate text-center">
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

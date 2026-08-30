"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SectionHead } from "./SectionHead";
import { Reveal } from "@/components/ui/Reveal";
import { useActiveSection } from "@/components/ui/ScrollRail";
import type { Dict } from "@/content";

const ITEM_IDS = ["wwd-01", "wwd-02", "wwd-03", "wwd-04", "wwd-05"] as const;

/** Traço diagonal desenhado — marca os itens que ainda não entregamos. */
function Slash() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="mt-2 h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 13 13 3" />
    </svg>
  );
}

export function WhatWeDo({ dict }: { dict: Dict }) {
  const t = dict.whatWeDo;
  const calm = useReducedMotion();
  const active = useActiveSection(ITEM_IDS);
  const found = ITEM_IDS.findIndex((x) => x === active);
  const idx = found >= 0 ? found : 0;
  const current = t.items[idx] ?? t.items[0];

  return (
    <section
      id="o-que-fazemos"
      aria-labelledby="o-que-fazemos-title"
      className="on-light scroll-mt-24 bg-bone py-24 text-ink sm:py-32 lg:py-40"
    >
      <div className="shell">
        <SectionHead
          light
          id="o-que-fazemos-title"
          index={t.index}
          label={t.label}
          title={t.title}
          lead={t.lead}
        />

        <div className="mt-16 grid gap-10 sm:mt-24 lg:grid-cols-12 lg:gap-16">
          {/* coluna fixa: o numeral gigante troca conforme o item em foco */}
          <div className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-32">
              <div className="relative h-[8.5rem] overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={current.n}
                    initial={calm ? { opacity: 0 } : { y: "100%" }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={calm ? { opacity: 0 } : { y: "-100%" }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                    className="stretch-tight absolute inset-0 block text-[8rem] font-semibold leading-none tracking-[-0.045em] text-ink"
                  >
                    {current.n}
                  </motion.span>
                </AnimatePresence>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span className="block h-px w-10 bg-ink/25" />
                <span className="type-label text-slate tabular-nums">
                  {String(t.items.length).padStart(2, "0")}
                </span>
              </div>
            </div>
          </div>

          <ul className="lg:col-span-8">
            {t.items.map((item, i) => (
              <Reveal
                as="li"
                key={item.n}
                id={ITEM_IDS[i]}
                className="scroll-mt-32 border-t border-ink/12 last:border-b"
              >
                <div className="grid gap-3 py-8 sm:grid-cols-12 sm:gap-8 sm:py-10">
                  <span className="type-label tabular-nums text-slate sm:col-span-1 lg:hidden">
                    {item.n}
                  </span>
                  <h3 className="type-lg sm:col-span-4">{item.title}</h3>
                  <p className="type-md max-w-prose text-slate sm:col-span-7">
                    {item.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>

        {/* bloco de honestidade — inverte pra preto dentro da seção clara */}
        <Reveal className="mt-20 sm:mt-28">
          <div className="bg-ink p-8 text-bone sm:p-12 lg:p-16">
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <h3 className="type-lg text-bone">{t.honesty.title}</h3>
                <p className="type-md mt-4 max-w-prose text-ash">
                  {t.honesty.lead}
                </p>
              </div>
              <div className="lg:col-span-7">
                <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
                  {t.honesty.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 border-t border-bone/10 pt-4 text-ash"
                    >
                      <Slash />
                      <span className="text-base sm:text-lg">{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="type-meta mt-8 max-w-prose text-ash">
                  {t.honesty.note}
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

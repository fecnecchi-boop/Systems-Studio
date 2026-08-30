"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { SectionHead } from "./SectionHead";
import { Reveal } from "@/components/ui/Reveal";
import type { Dict } from "@/content";

/** Hachura das áreas de foto — deixa explícito que ali entra foto do cliente. */
const PHOTO_HATCH =
  "repeating-linear-gradient(135deg, rgba(10,10,10,0.09) 0px, rgba(10,10,10,0.09) 1px, transparent 1px, transparent 9px)";

/** Faixa de aviso que se repete — impossível ler o mockup como cliente real. */
function WarningBand({ text }: { text: string }) {
  return (
    <div
      className="flex overflow-hidden border-y border-bone/15 bg-bone/[0.04] py-2"
      aria-hidden="true"
    >
      <div className="flex shrink-0 animate-none whitespace-nowrap">
        {Array.from({ length: 8 }).map((_, i) => (
          <span key={i} className="type-label flex items-center text-ash">
            {text}
            <span className="mx-4 block h-1 w-1 rotate-45 bg-ash/60" />
          </span>
        ))}
      </div>
    </div>
  );
}

export function Concept({ dict }: { dict: Dict }) {
  const t = dict.concept;
  const m = t.mock;
  const calm = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  // amplitude curta de propósito: o topo do mockup (o nome do
  // restaurante) precisa ficar visível durante toda a passagem
  const innerY = useTransform(scrollYProgress, [0, 1], ["2%", "-12%"]);

  return (
    <section
      id="conceito"
      aria-labelledby="conceito-title"
      className="scroll-mt-24 bg-ink py-24 sm:py-32 lg:py-40"
    >
      <div className="shell">
        <SectionHead
          id="conceito-title"
          index={t.index}
          label={t.label}
          title={t.title}
          lead={t.lead}
        />
      </div>

      <div className="mt-14 sm:mt-20">
        <WarningBand text={t.warning} />
      </div>

      <div className="shell mt-10 sm:mt-14">
        <Reveal>
          <figure
            ref={ref}
            className="relative"
            aria-label={`${t.badge} — ${t.title}`}
          >
            {/* etiqueta permanente, fora do recorte do mockup */}
            <figcaption className="mb-3 flex flex-wrap items-center gap-3">
              <span className="type-label inline-flex items-center gap-2 bg-bone px-3 py-2 text-ink">
                <span
                  aria-hidden="true"
                  className="block h-1.5 w-1.5 rounded-full bg-ink"
                />
                {t.badge}
              </span>
              <span className="type-meta text-ash">{m.fictionTag}</span>
            </figcaption>

            <div className="relative aspect-[4/5] overflow-hidden bg-bone sm:aspect-[16/10]">
              {/* marca d'água diagonal — persiste sobre todo o mockup */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 flex -rotate-[24deg] scale-150 flex-col justify-around opacity-[0.055]"
              >
                {Array.from({ length: 7 }).map((_, i) => (
                  <span
                    key={i}
                    className="type-label whitespace-nowrap text-center text-ink"
                  >
                    {`${t.badge} · ${t.badge} · ${t.badge} · ${t.badge}`}
                  </span>
                ))}
              </div>

              {/* conteúdo do mockup — rola em parallax dentro do recorte */}
              <motion.div
                style={calm ? undefined : { y: innerY }}
                className="absolute inset-x-0 top-0 text-ink"
              >
                <MockSite dict={dict} />
              </motion.div>
            </div>
          </figure>
        </Reveal>

        <Reveal delay={0.1}>
          <p className="type-meta mt-6 max-w-prose text-ash">{t.caption}</p>
        </Reveal>
      </div>
    </section>
  );
}

/**
 * O site fictício. Repare que ele NÃO se parece com este site: serifa,
 * outra grade, outro ritmo. É esse o argumento da seção — se todo projeto
 * saísse com a mesma cara, a promessa da home seria falsa.
 */
function MockSite({ dict }: { dict: Dict }) {
  const m = dict.concept.mock;

  return (
    <div className="px-5 pb-14 pt-7 sm:px-10 sm:pt-11">
      <header className="flex items-center justify-between border-b border-ink/15 pb-4">
        <span className="font-serif text-lg tracking-tight sm:text-2xl">
          {m.name}
        </span>
        <nav aria-hidden="true" className="hidden gap-5 sm:flex">
          {m.nav.map((n) => (
            <span key={n} className="type-label text-slate">
              {n}
            </span>
          ))}
        </nav>
        <span className="type-label border border-ink/25 px-2 py-1 text-slate">
          {m.fictionTag}
        </span>
      </header>

      <div className="grid gap-8 pt-8 sm:grid-cols-12 sm:gap-10 sm:pt-12">
        <h3 className="font-serif text-[2rem] leading-[0.95] tracking-tight sm:col-span-7 sm:text-[3.6rem]">
          {m.heroLine.split("\n").map((line, i) => (
            <span key={i} className="block">
              {/* espaço real na quebra: some no início da linha, mas mantém
                  a frase legível para leitor de tela e para cópia */}
              {i > 0 ? " " : null}
              {line}
            </span>
          ))}
        </h3>

        <div className="sm:col-span-5 sm:pt-2">
          <div className="flex items-baseline justify-between border-b border-ink/15 pb-2">
            <span className="type-label text-slate">{m.menuTitle}</span>
            <span className="type-label text-slate">{m.menuNote}</span>
          </div>
          <ul className="mt-3 space-y-2.5">
            {m.menu.map((item) => (
              <li key={item} className="flex items-baseline gap-3">
                <span className="font-serif text-sm sm:text-lg">{item}</span>
                <span
                  aria-hidden="true"
                  className="h-px flex-1 border-b border-dotted border-ink/30"
                />
                <span className="type-meta text-slate">—</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="pt-10 sm:pt-14">
        <span className="type-label text-slate">{m.spaceTitle}</span>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`relative grid place-items-center border border-ink/15 ${
                i === 1 ? "aspect-[3/4]" : "aspect-[4/5] self-end"
              }`}
              style={{ backgroundImage: PHOTO_HATCH }}
            >
              <span className="type-label px-2 text-center text-slate">
                {m.photoTag}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 pt-10 sm:grid-cols-2 sm:gap-8 sm:pt-14">
        {m.units.map((u) => (
          <div key={u.name} className="border-t border-ink/15 pt-3">
            <p className="font-serif text-base sm:text-xl">{u.name}</p>
            <p className="type-meta mt-1 text-slate">{u.hours}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Reveal, RevealWords } from "@/components/ui/Reveal";
import { WhatsAppCta } from "@/components/ui/WhatsAppCta";
import { LogoMark } from "@/components/ui/Logo";
import type { Dict } from "@/content";
import type { Lang } from "@/content/site.config";

/** Hairlines verticais da coluna — dão a grade editorial sem desenhar caixa. */
function GridLines() {
  return (
    <div
      aria-hidden="true"
      className="shell pointer-events-none absolute inset-0 hidden md:block"
    >
      <div className="grid h-full grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="block h-full border-l border-bone/[0.06]" />
        ))}
      </div>
    </div>
  );
}

export function Hero({ lang, dict }: { lang: Lang; dict: Dict }) {
  const calm = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const markY = useTransform(scrollYProgress, [0, 1], ["0%", "34%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const fade = useTransform(scrollYProgress, [0, 1], [1, 0.35]);

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden pt-28 sm:pt-36"
    >
      <GridLines />

      {/* Monograma em marca d'água, com parallax. Escondido no mobile:
          ali ele fica cortado pela borda e lê como bloco, não como marca. */}
      <motion.div
        aria-hidden="true"
        style={calm ? undefined : { y: markY }}
        className="pointer-events-none absolute right-[4%] top-[14%] hidden w-[46vw] max-w-[420px] text-bone/[0.05] sm:block lg:w-[30vw]"
      >
        <LogoMark className="h-auto w-full" />
      </motion.div>

      <motion.div
        style={calm ? undefined : { y: contentY, opacity: fade }}
        className="shell relative flex flex-1 flex-col justify-center py-10"
      >
        <Reveal className="flex items-center gap-3">
          <motion.span
            aria-hidden="true"
            className="block h-1.5 w-1.5 bg-bone"
            animate={calm ? undefined : { opacity: [1, 0.15, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
          <span className="type-label text-ash">{dict.hero.eyebrow}</span>
        </Reveal>

        {/* Duas linhas em blocos separados para poder indentar a segunda.
            O espaço entre elas é um nó de texto real, então o h1 continua
            legível como uma frase só para crawler e para quem copia. */}
        <h1 id="hero-title" className="mt-8 sm:mt-12">
          <RevealWords
            as="span"
            text={dict.hero.headline[0]}
            className="type-mega stretch-tight block text-bone"
          />{" "}
          <RevealWords
            as="span"
            text={dict.hero.headline[1]}
            delay={0.18}
            className="type-mega stretch-tight block text-bone lg:ps-[16%]"
          />
        </h1>

        <div className="mt-10 grid gap-8 sm:mt-14 lg:grid-cols-12 lg:items-end">
          <Reveal delay={0.28} className="lg:col-span-5 lg:col-start-8">
            <p className="type-md max-w-md text-ash">
              {dict.hero.lead}
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.36} className="mt-10 sm:mt-12">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <WhatsAppCta lang={lang} label={dict.hero.cta} where="hero" />
            <p className="type-meta max-w-[22ch] text-ash">{dict.hero.ctaNote}</p>
          </div>
        </Reveal>
      </motion.div>

      {/* rodapé do hero: os três fatos comerciais, sem tabela de preço */}
      <div className="shell relative pb-8 sm:pb-10">
        <Reveal delay={0.5}>
          <dl className="grid grid-cols-1 border-t border-bone/10 sm:grid-cols-3">
            {dict.hero.facts.map((f, i) => (
              <div
                key={f.k}
                className={`flex items-baseline justify-between gap-4 py-4 sm:flex-col sm:justify-start sm:gap-2 sm:py-6 ${
                  i > 0
                    ? "border-t border-bone/10 sm:border-l sm:border-t-0 sm:ps-6"
                    : ""
                }`}
              >
                <dt className="type-label text-ash">{f.k}</dt>
                <dd className="text-base font-medium text-bone sm:text-lg">
                  {f.v}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>

        <motion.p
          aria-hidden="true"
          className="type-label mt-6 flex items-center gap-2 text-ash"
          animate={calm ? undefined : { y: [0, 5, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <span className="block h-3 w-px bg-ash" />
          {dict.hero.scroll}
        </motion.p>
      </div>
    </section>
  );
}

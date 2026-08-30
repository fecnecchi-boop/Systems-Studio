"use client";

import { Fragment, type ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Bloco genérico que sobe e aparece ao entrar na viewport. */
export function Reveal({
  id,
  children,
  delay = 0,
  y = 26,
  className,
  as = "div",
}: {
  id?: string;
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "li" | "section" | "p" | "span";
}) {
  const calm = useReducedMotion();
  const MotionTag = motion[as] as typeof motion.div;

  return (
    <MotionTag
      id={id}
      data-reveal=""
      className={className}
      initial={calm ? { opacity: 0 } : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: calm ? 0.3 : 0.85, delay, ease: EASE }}
    >
      {children}
    </MotionTag>
  );
}

/**
 * Título revelado palavra por palavra: cada palavra vive dentro de um
 * `overflow-hidden` e sobe do próprio recorte. É o tipo de detalhe que
 * template pronto não tem — e o texto continua sendo texto real.
 *
 * O container carrega o `aria-label` com a frase inteira e os spans são
 * `aria-hidden`, então leitor de tela lê a frase, não palavra solta.
 */
export function RevealWords({
  id,
  text,
  className,
  wordClassName,
  as: Tag = "h2",
  stagger = 0.045,
  delay = 0,
}: {
  id?: string;
  text: string;
  className?: string;
  wordClassName?: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  stagger?: number;
  delay?: number;
}) {
  const calm = useReducedMotion();
  const words = text.split(" ");

  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: calm ? 0 : stagger, delayChildren: delay } },
  };
  const word: Variants = {
    hidden: calm ? { opacity: 0 } : { y: "108%", opacity: 1 },
    show: {
      y: "0%",
      opacity: 1,
      transition: { duration: calm ? 0.3 : 0.95, ease: EASE },
    },
  };

  /**
   * `aria-label` só é confiável em elemento que tem papel próprio (h1–h3, p).
   * Num `span` genérico parte dos leitores de tela ignora — nesse caso
   * deixamos o texto real falar: as palavras são separadas por espaços de
   * verdade, então a leitura sai natural sem nenhuma marcação extra.
   */
  const labelled = Tag !== "span";

  return (
    <Tag id={id} className={className} aria-label={labelled ? text : undefined}>
      <motion.span
        aria-hidden={labelled || undefined}
        data-reveal=""
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        className="inline"
      >
        {words.map((w, i) => (
          <Fragment key={`${w}-${i}`}>
            <span className="inline-block overflow-hidden align-bottom pb-[0.08em]">
              <motion.span
                data-reveal=""
                variants={word}
                className={`inline-block ${wordClassName ?? ""}`}
              >
                {w}
              </motion.span>
            </span>
            {/* Espaço real entre as palavras, não margem: mantém o texto
                copiável e indexável, e dá ao navegador onde quebrar linha. */}
            {i < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </motion.span>
    </Tag>
  );
}

/** Hairline que se desenha da esquerda pra direita ao entrar em cena. */
export function DrawLine({
  className,
  delay = 0,
  dark,
}: {
  className?: string;
  delay?: number;
  dark?: boolean;
}) {
  const calm = useReducedMotion();
  return (
    <motion.span
      aria-hidden="true"
      data-reveal=""
      className={`block h-px w-full origin-left ${
        dark ? "bg-ink/15" : "bg-bone/15"
      } ${className ?? ""}`}
      initial={{ scaleX: calm ? 1 : 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: calm ? 0 : 1.1, delay, ease: EASE }}
    />
  );
}

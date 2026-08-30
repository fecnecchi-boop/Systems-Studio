"use client";

import { useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useInView,
  useTransform,
  useVelocity,
  wrap,
} from "framer-motion";

/**
 * Faixa cinética. A velocidade base é constante, mas a rolagem da página
 * empurra a faixa: rolar pra baixo acelera, rolar pra cima inverte a
 * direção. É a microinteração que mais denuncia trabalho autoral, porque
 * depende de velocidade de scroll — construtor visual não expõe isso.
 */
export function Marquee({
  text,
  baseVelocity = 3.2,
  className,
  dark,
}: {
  text: string;
  baseVelocity?: number;
  className?: string;
  /** true quando a faixa está sobre fundo off-white */
  dark?: boolean;
}) {
  const calm = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  // rAF permanente custa CPU à toa: fora da tela, a faixa congela
  const inView = useInView(wrapRef, { margin: "200px" });
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smooth = useSpring(scrollVelocity, {
    damping: 48,
    stiffness: 380,
  });
  const factor = useTransform(smooth, [0, 1200], [0, 4], { clamp: false });

  const REPEATS = 4;
  const x = useTransform(baseX, (v) => `${wrap(-100 / REPEATS, 0, v)}%`);
  const direction = useRef(1);

  useAnimationFrame((_, delta) => {
    if (calm || !inView) return;
    let move = ((direction.current * baseVelocity * delta) / 1000) * -1;
    const f = factor.get();
    if (f < 0) direction.current = -1;
    else if (f > 0) direction.current = 1;
    move += move * f;
    baseX.set(baseX.get() + move);
  });

  const items = Array.from({ length: REPEATS });

  return (
    <div
      ref={wrapRef}
      className={`relative flex overflow-hidden py-5 select-none sm:py-7 ${
        dark ? "text-ink" : "text-bone"
      } ${className ?? ""}`}
      aria-hidden="true"
    >
      <motion.div className="flex whitespace-nowrap" style={{ x }}>
        {items.map((_, i) => (
          <span
            key={i}
            className="type-xl stretch-tight flex shrink-0 items-center pe-8 sm:pe-14"
          >
            {text}
            <span
              className={`ms-8 inline-block h-2.5 w-2.5 shrink-0 rotate-45 sm:ms-14 ${
                dark ? "bg-ink" : "bg-bone"
              }`}
            />
          </span>
        ))}
      </motion.div>
    </div>
  );
}

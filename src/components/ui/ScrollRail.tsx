"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";

export function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!els.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);

  return active;
}

/** Hairline de progresso no topo — a única "barra" do site, com 1px. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 40,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-50 h-px origin-left bg-bone mix-blend-difference"
    />
  );
}

/**
 * Contador de seção na lateral. Aparece só em telas largas, onde há
 * margem sobrando — em telas menores ele sumiria por cima do texto.
 */
export function SectionRail({
  ids,
  total,
}: {
  ids: readonly string[];
  total: number;
}) {
  const active = useActiveSection(ids);
  const idx = active ? ids.indexOf(active) + 1 : 0;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed left-[max(1.25rem,calc((100vw-96rem)/2+1.5rem))] top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-500 xl:block ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="flex flex-col items-center gap-3 mix-blend-difference">
        <span className="type-label text-bone tabular-nums">
          {String(idx).padStart(2, "0")}
        </span>
        <span className="block h-16 w-px bg-bone/35" />
        <span className="type-label text-bone/55 tabular-nums">
          {String(total).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}

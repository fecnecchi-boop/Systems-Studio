"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { whatsappUrl, type Lang } from "@/content/site.config";
import { trackWhatsApp } from "@/lib/track";

/** Seta desenhada à mão — sem biblioteca de ícones, sem banco de imagem. */
function Arrow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

type Props = {
  lang: Lang;
  label: string;
  /** De onde partiu o clique — vai pro analytics. */
  where: string;
  size?: "lg" | "sm";
  /** `light` = botão off-white (seções pretas) · `dark` = botão preto (seções off-white) */
  tone?: "light" | "dark";
  className?: string;
};

/**
 * CTA principal do site. Três coisas acontecem aqui:
 *  1. magnetismo — o botão persegue o ponteiro dentro de um raio curto;
 *  2. inversão — uma camada sobe de baixo e troca preto/off-white;
 *  3. medição — cada clique vira um evento `whatsapp_cta` com a origem.
 */
export function WhatsAppCta({
  lang,
  label,
  where,
  size = "lg",
  tone = "light",
  className,
}: Props) {
  const calm = useReducedMotion();
  const ref = useRef<HTMLAnchorElement>(null);
  const [hover, setHover] = useState(false);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 260, damping: 18, mass: 0.4 });
  const y = useSpring(my, { stiffness: 260, damping: 18, mass: 0.4 });

  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (calm || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    mx.set(((e.clientX - (r.left + r.width / 2)) / r.width) * 22);
    my.set(((e.clientY - (r.top + r.height / 2)) / r.height) * 14);
  };
  const reset = () => {
    mx.set(0);
    my.set(0);
    setHover(false);
  };

  const big = size === "lg";
  const onLight = tone === "dark";

  return (
    <motion.a
      ref={ref}
      href={whatsappUrl(lang)}
      target="_blank"
      rel="noopener noreferrer"
      onPointerMove={onMove}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={reset}
      onBlur={reset}
      onClick={() => trackWhatsApp(where, lang)}
      style={{ x, y }}
      data-cursor="grow"
      className={`group relative isolate inline-flex items-center gap-3 overflow-hidden whitespace-nowrap rounded-full border font-medium transition-colors duration-300 ${
        onLight
          ? "border-ink bg-ink text-bone hover:text-ink"
          : "border-bone bg-bone text-ink hover:text-bone"
      } ${
        big
          ? "px-7 py-4 text-base sm:px-9 sm:py-5 sm:text-lg"
          : "px-4 py-2 text-[13px]"
      } ${className ?? ""}`}
    >
      {/* camada de inversão: sobe de baixo no hover */}
      <motion.span
        aria-hidden="true"
        className={`absolute inset-0 -z-10 origin-bottom ${onLight ? "bg-bone" : "bg-ink"}`}
        initial={false}
        animate={{ scaleY: hover && !calm ? 1 : 0 }}
        transition={{ duration: 0.42, ease: [0.76, 0, 0.24, 1] }}
      />
      <span className="relative">{label}</span>
      <Arrow
        className={`relative shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 ${
          big ? "h-5 w-5" : "h-4 w-4"
        }`}
      />
    </motion.a>
  );
}

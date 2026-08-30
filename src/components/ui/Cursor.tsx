"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";

/**
 * Cursor autoral: um anel em `mix-blend-difference`, então ele se inverte
 * sozinho sobre as seções pretas e as off-white — sem precisar saber em
 * qual fundo está.
 *
 * Só liga quando há ponteiro fino e o usuário não pediu menos movimento.
 * Se o JS não rodar, a classe nunca é aplicada e o cursor nativo continua
 * lá — o site não depende disso pra ser usável.
 */
export function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 900, damping: 60, mass: 0.35 });
  const sy = useSpring(y, { stiffness: 900, damping: 60, mass: 0.35 });

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const decide = () => setEnabled(fine.matches && !calm.matches);
    decide();
    fine.addEventListener("change", decide);
    calm.addEventListener("change", decide);
    return () => {
      fine.removeEventListener("change", decide);
      calm.removeEventListener("change", decide);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      document.documentElement.classList.remove("cursor-authored");
      return;
    }
    document.documentElement.classList.add("cursor-authored");

    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const el = e.target as Element | null;
      setActive(
        !!el?.closest?.(
          'a, button, [role="button"], input, select, textarea, [data-cursor="grow"]',
        ),
      );
    };
    const leave = () => setVisible(false);

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);

    return () => {
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
      window.removeEventListener("blur", leave);
      document.documentElement.classList.remove("cursor-authored");
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-[70] mix-blend-difference"
          style={{ x: sx, y: sy }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <motion.span
            className="block rounded-full border border-bone"
            animate={{
              width: active ? 46 : 22,
              height: active ? 46 : 22,
              x: active ? -23 : -11,
              y: active ? -23 : -11,
              backgroundColor: active
                ? "rgba(243,241,236,1)"
                : "rgba(243,241,236,0)",
            }}
            transition={{ type: "spring", stiffness: 520, damping: 34 }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LogoLockup } from "@/components/ui/Logo";
import { WhatsAppCta } from "@/components/ui/WhatsAppCta";
import { useActiveSection } from "@/components/ui/ScrollRail";
import { trackLangSwitch } from "@/lib/track";
import { LANG_PATH, OTHER_LANG, type Dict } from "@/content";
import type { Lang } from "@/content/site.config";

const EASE = [0.16, 1, 0.3, 1] as const;

function LangToggle({ lang }: { lang: Lang }) {
  const other = OTHER_LANG[lang];
  const labels: Record<Lang, string> = { pt: "PT", en: "EN" };

  return (
    <div className="flex items-center rounded-full border border-bone/20 p-0.5">
      {(["pt", "en"] as const).map((l) => {
        const current = l === lang;

        /**
         * O href fica limpo para crawler e para o hreflang. A âncora atual
         * é acrescentada só no clique: quem troca de idioma no meio da
         * página volta na mesma seção em vez de ser jogado no topo.
         */
        const keepAnchor = (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (current) return;
          trackLangSwitch(lang, other);
          const hash = window.location.hash;
          if (!hash) return;
          e.preventDefault();
          window.location.href = `${LANG_PATH[l]}${hash}`;
        };

        return (
          <Link
            key={l}
            href={LANG_PATH[l]}
            hrefLang={l === "pt" ? "pt-BR" : "en"}
            aria-current={current ? "true" : undefined}
            onClick={keepAnchor}
            className="type-label relative rounded-full px-2.5 py-1.5 transition-colors"
          >
            {current && (
              <motion.span
                layoutId="lang-pill"
                className="absolute inset-0 rounded-full bg-bone"
                transition={{ type: "spring", stiffness: 480, damping: 38 }}
              />
            )}
            <span
              className={`relative ${current ? "text-ink" : "text-ash hover:text-bone"}`}
            >
              {labels[l]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function Header({
  lang,
  dict,
  sectionIds,
}: {
  lang: Lang;
  dict: Dict;
  sectionIds: readonly string[];
}) {
  const calm = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const active = useActiveSection(sectionIds);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // trava o scroll do fundo enquanto o menu mobile está aberto
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter,border-color] duration-500 ${
          scrolled || open
            ? "border-b border-bone/10 bg-ink/80 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="shell flex h-16 items-center justify-between gap-4 sm:h-[4.5rem]">
          <Link
            href={LANG_PATH[lang]}
            className="shrink-0 text-bone"
            aria-label={`Systems Studio — ${dict.nav.home}`}
          >
            <LogoLockup />
          </Link>

          <nav
            aria-label={lang === "pt" ? "Seções do site" : "Site sections"}
            className="hidden items-center gap-1 xl:flex"
          >
            {dict.nav.items.map((item) => {
              const on = active === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={on ? "true" : undefined}
                  className={`type-label relative whitespace-nowrap px-2.5 py-2 transition-colors ${
                    on ? "text-bone" : "text-ash hover:text-bone"
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-2.5 bottom-1 block h-px origin-left bg-bone transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      on ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <LangToggle lang={lang} />
            <div className="hidden sm:block">
              <WhatsAppCta
                lang={lang}
                label={dict.nav.cta}
                where="header"
                size="sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="menu-mobile"
              aria-label={open ? dict.nav.menuClose : dict.nav.menuOpen}
              className="relative grid h-10 w-10 place-items-center text-bone xl:hidden"
            >
              <span className="sr-only">
                {open ? dict.nav.menuClose : dict.nav.menuOpen}
              </span>
              <span aria-hidden="true" className="relative block h-3 w-5">
                <span
                  className={`absolute left-0 block h-px w-full bg-bone transition-all duration-300 ${
                    open ? "top-1.5 rotate-45" : "top-0"
                  }`}
                />
                <span
                  className={`absolute left-0 block h-px w-full bg-bone transition-all duration-300 ${
                    open ? "top-1.5 -rotate-45" : "top-3"
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu-mobile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 bg-ink pt-16 sm:pt-[4.5rem] xl:hidden"
          >
            <nav
              aria-label={lang === "pt" ? "Seções do site" : "Site sections"}
              className="shell flex h-full flex-col justify-between overflow-y-auto pb-10 pt-6"
            >
              <ul>
                {dict.nav.items.map((item, i) => (
                  <li key={item.id} className="overflow-hidden border-b border-bone/10">
                    <motion.a
                      href={`#${item.id}`}
                      onClick={() => setOpen(false)}
                      initial={calm ? { opacity: 0 } : { y: "100%" }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{
                        duration: 0.6,
                        delay: calm ? 0 : 0.04 * i,
                        ease: EASE,
                      }}
                      className="type-lg flex items-baseline gap-4 py-4"
                    >
                      <span className="type-label text-ash">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {item.label}
                    </motion.a>
                  </li>
                ))}
              </ul>
              <div className="pt-8">
                <WhatsAppCta
                  lang={lang}
                  label={dict.nav.cta}
                  where="menu-mobile"
                  className="w-full justify-center"
                />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

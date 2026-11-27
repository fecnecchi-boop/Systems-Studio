"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { LogoMark } from "@/components/ui/Logo";
import { whatsappUrlWith } from "@/content/site.config";
import { trackMenu } from "@/lib/track";
import {
  fold,
  formatMoney,
  instagramHref,
  longDate,
  mapsHref,
  priceAria,
  usesWholePrices,
  whatsappHref,
} from "@/lib/menu/format";
import type { Menu, MenuItem, Theme } from "@/lib/menu/types";
import { THEME_SPECS, themeVars } from "./themes";
import {
  IconArrow,
  IconCamera,
  IconChat,
  IconClock,
  IconClose,
  IconEdit,
  IconPin,
  IconPrint,
  IconSearch,
} from "./icons";

export type MenuFocus = { s: number; i: number } | null;

type Props = {
  menu: Menu;
  /** `page` rola a janela · `preview` rola dentro de `scrollRoot` (editor) */
  mode: "page" | "preview";
  scrollRoot?: RefObject<HTMLElement | null>;
  /** item sob o cursor do editor — fica marcado e entra na tela */
  focus?: MenuFocus;
  /** faixa da Systems Studio para o dono do restaurante */
  banner?: boolean;
  /** destino do "Editar" no rodapé (só na página) */
  editHref?: string;
};

const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------------------------------------------------------------
 *  Peças por direção visual. Cada uma muda tipografia e ritmo, não só cor.
 * ------------------------------------------------------------------- */

const LOOK: Record<
  Theme,
  { name: string; price: string; leader: boolean; title: string }
> = {
  papel: {
    name: "font-(family-name:--m-display) text-[1.3rem] leading-[1.15] tracking-[-0.005em]",
    price: "tabular-nums text-[0.95rem] text-(--m-fg)",
    leader: true,
    title: "",
  },
  noite: {
    name: "text-[1.02rem] font-semibold leading-snug tracking-[-0.01em]",
    price: "tabular-nums text-[0.98rem] font-semibold text-(--m-accent)",
    leader: false,
    title: "",
  },
  feira: {
    name: "text-[1.04rem] font-semibold leading-snug tracking-[-0.01em]",
    price:
      "tabular-nums rounded-full bg-(--m-fg) px-2.5 py-[3px] text-[0.85rem] font-semibold leading-none text-(--m-bg)",
    leader: false,
    title: "",
  },
};

function SectionTitle({
  theme,
  index,
  children,
  id,
}: {
  theme: Theme;
  index: number;
  children: ReactNode;
  id: string;
}) {
  if (theme === "papel") {
    return (
      <h2
        id={id}
        className="flex items-center gap-4 text-center font-(family-name:--m-display) text-[1.95rem] leading-none"
      >
        <span aria-hidden="true" className="h-px flex-1 bg-(--m-line)" />
        <span className="max-w-[80%]">{children}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-(--m-line)" />
      </h2>
    );
  }
  if (theme === "noite") {
    return (
      <h2
        id={id}
        className="flex items-center gap-3 text-[0.78rem] font-semibold uppercase tracking-[0.24em] text-(--m-accent)"
      >
        <span>{children}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-(--m-line)" />
      </h2>
    );
  }
  return (
    <h2
      id={id}
      className="flex items-baseline gap-2.5 text-[1.7rem] font-extrabold uppercase leading-[0.95] tracking-[-0.02em] text-(--m-accent) [font-stretch:125%]"
    >
      <span
        aria-hidden="true"
        className="text-[0.8rem] font-semibold tabular-nums tracking-normal text-(--m-muted) [font-stretch:100%]"
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <span>{children}</span>
    </h2>
  );
}

function Item({
  item,
  theme,
  whole,
  focused,
  s,
  i,
}: {
  item: MenuItem;
  theme: Theme;
  whole: boolean;
  focused: boolean;
  s: number;
  i: number;
}) {
  const look = LOOK[theme];
  const single = item.prices.length === 1 ? item.prices[0] : null;
  const variants = item.prices.length > 1 ? item.prices : null;

  return (
    <li
      data-s={s}
      data-i={i}
      data-focus={focused || undefined}
      className="relative border-b border-(--m-line) py-3.5 transition-colors duration-300 last:border-b-0 data-focus:bg-(--m-chip) print:break-inside-avoid"
    >
      {focused && (
        <span
          aria-hidden="true"
          className="absolute -left-3 bottom-3 top-3 w-[3px] rounded-full bg-(--m-accent)"
        />
      )}
      <div className="flex items-baseline gap-3">
        <h3 className={`min-w-0 ${look.name}`}>{item.name}</h3>
        {single &&
          (look.leader ? (
            <span
              aria-hidden="true"
              className="min-w-6 flex-1 translate-y-[-0.28em] border-b border-dotted border-(--m-muted)/55"
            />
          ) : (
            <span aria-hidden="true" className="flex-1" />
          ))}
        {single && (
          <span className="shrink-0 whitespace-nowrap">
            <span className="sr-only">{priceAria(single)}</span>
            {single.label && (
              <span aria-hidden="true" className="mr-1.5 text-[0.78rem] text-(--m-muted)">
                {single.label}
              </span>
            )}
            <span aria-hidden="true" className={look.price}>
              {formatMoney(single.cents, whole)}
            </span>
          </span>
        )}
      </div>

      {item.desc && (
        <p className="mt-1 max-w-[34rem] text-[0.9rem] leading-[1.45] text-(--m-muted)">
          {item.desc}
        </p>
      )}

      {variants && (
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5">
          {variants.map((p, k) => (
            <li
              key={`${p.label}-${k}`}
              className="flex items-baseline gap-1.5 whitespace-nowrap"
            >
              <span className="sr-only">{priceAria(p)}</span>
              {p.label && (
                <span aria-hidden="true" className="text-[0.8rem] text-(--m-muted)">
                  {p.label}
                </span>
              )}
              <span aria-hidden="true" className={look.price}>
                {formatMoney(p.cents, whole)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function ContactLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-3 py-1.5 text-[0.8rem] font-medium transition-colors hover:bg-current/10"
    >
      {icon}
      {children}
    </a>
  );
}

function Header({ menu }: { menu: Menu }) {
  const t = menu.theme;
  const wa = whatsappHref(menu.whatsapp, "Olá! Vim pelo cardápio online.");
  const ig = instagramHref(menu.instagram);
  const map = mapsHref(menu.address);
  const name = menu.name || "Cardápio";

  const meta = (menu.hours || menu.address) && (
    <ul
      className={`mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.84rem] text-(--m-head-muted) ${
        t === "papel" ? "justify-center" : ""
      }`}
    >
      {menu.hours && (
        <li className="inline-flex items-center gap-1.5">
          <IconClock className="h-4 w-4 shrink-0" />
          {menu.hours}
        </li>
      )}
      {menu.address && (
        <li className="inline-flex items-center gap-1.5">
          <IconPin className="h-4 w-4 shrink-0" />
          {menu.address}
        </li>
      )}
    </ul>
  );

  const contacts = (wa || ig || map) && (
    <div
      className={`mt-5 flex flex-wrap gap-2 print:hidden ${t === "papel" ? "justify-center" : ""}`}
    >
      {wa && (
        <ContactLink href={wa} icon={<IconChat className="h-3.5 w-3.5" />}>
          WhatsApp
        </ContactLink>
      )}
      {ig && (
        <ContactLink href={ig} icon={<IconCamera className="h-3.5 w-3.5" />}>
          Instagram
        </ContactLink>
      )}
      {map && (
        <ContactLink href={map} icon={<IconPin className="h-3.5 w-3.5" />}>
          Mapa
        </ContactLink>
      )}
    </div>
  );

  if (t === "papel") {
    return (
      <header className="bg-(--m-head-bg) px-6 pb-7 pt-10 text-center text-(--m-head-fg)">
        <p className="text-[0.7rem] font-medium uppercase tracking-[0.32em] text-(--m-head-muted)">
          Cardápio
        </p>
        <h1 className="mx-auto mt-3 max-w-[18ch] font-(family-name:--m-display) text-[clamp(2.6rem,12.5cqw,4.4rem)] leading-[0.92] tracking-[-0.01em]">
          {name}
        </h1>
        {menu.tagline && (
          <p className="mx-auto mt-3 max-w-[30ch] font-(family-name:--m-display) text-[1.25rem] leading-snug text-(--m-head-muted)">
            {menu.tagline}
          </p>
        )}
        {meta}
        {contacts}
      </header>
    );
  }

  if (t === "noite") {
    return (
      <header className="bg-(--m-head-bg) px-6 pb-7 pt-10 text-(--m-head-fg)">
        <span aria-hidden="true" className="block h-[3px] w-10 bg-(--m-accent)" />
        <h1 className="mt-5 max-w-[14ch] text-[clamp(3rem,15cqw,5.25rem)] font-bold uppercase leading-[0.86] tracking-[-0.015em] [font-stretch:72%]">
          {name}
        </h1>
        {menu.tagline && (
          <p className="mt-3 max-w-[34ch] text-[1.02rem] leading-snug text-(--m-head-muted)">
            {menu.tagline}
          </p>
        )}
        {meta}
        {contacts}
      </header>
    );
  }

  return (
    <header className="bg-(--m-head-bg) px-6 pb-7 pt-9 text-(--m-head-fg)">
      <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-(--m-head-muted)">
        Cardápio
      </p>
      <h1 className="mt-3 max-w-[16ch] text-[clamp(2.35rem,11.5cqw,4.4rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.025em] [font-stretch:125%]">
        {name}
      </h1>
      {menu.tagline && (
        <p className="mt-3 max-w-[34ch] text-[1.02rem] font-medium leading-snug text-(--m-head-muted)">
          {menu.tagline}
        </p>
      )}
      {meta}
      {contacts}
    </header>
  );
}

/** Faixa da Systems Studio: fala com o dono do restaurante, não com o cliente dele. */
function PreviewBanner({ name, mode }: { name: string; mode: Props["mode"] }) {
  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (mode !== "page") return;
    try {
      if (sessionStorage.getItem("ss.cardapio.banner") === "0") setOpen(false);
    } catch {
      /* armazenamento bloqueado: segue aberto */
    }
  }, [mode]);

  const toggle = (v: boolean) => {
    setOpen(v);
    if (mode !== "page") return;
    try {
      sessionStorage.setItem("ss.cardapio.banner", v ? "1" : "0");
    } catch {
      /* noop */
    }
  };

  const href = whatsappUrlWith(
    `Olá! Recebi a prévia do cardápio${name ? ` (${name})` : ""} feita pela Systems Studio e quero conversar sobre o site.`,
  );

  // dentro do editor a prévia não pode abrir landmarks próprios
  const Wrap = (mode === "page" ? "aside" : "div") as "aside";

  return (
    <Wrap
      aria-label={mode === "page" ? "Sobre esta prévia" : undefined}
      className="pointer-events-none sticky bottom-0 z-30 px-3 pb-3 pt-4 print:hidden"
    >
      {open ? (
        <div className="pointer-events-auto mx-auto flex max-w-[38rem] items-center gap-3 rounded-2xl bg-[#0a0a0a] py-2 pl-4 pr-2 text-[#f3f1ec] shadow-[0_14px_40px_-12px_rgba(0,0,0,0.5)] ring-1 ring-white/10">
          <LogoMark className="h-2.5 w-auto shrink-0 @max-md:hidden" />
          <p className="min-w-0 flex-1 text-[0.78rem] leading-[1.3]">
            <span className="block font-medium">Prévia · Systems Studio</span>
            <span className="block text-[#9c9a93]">O site final é feito do zero.</span>
          </p>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackMenu("preview_cta")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#f3f1ec] px-3.5 py-2.5 text-[0.8rem] font-medium text-[#0a0a0a] transition-opacity hover:opacity-90"
          >
            Conversar
            <IconArrow className="h-3.5 w-3.5 @max-md:hidden" />
          </a>
          <button
            type="button"
            onClick={() => toggle(false)}
            aria-label="Esconder aviso da Systems Studio"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#9c9a93] transition-colors hover:bg-white/10 hover:text-[#f3f1ec]"
          >
            <IconClose className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => toggle(true)}
            aria-label="Mostrar aviso da Systems Studio"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#0a0a0a] px-3.5 py-2 text-[0.75rem] font-medium text-[#f3f1ec] shadow-lg ring-1 ring-white/10"
          >
            <LogoMark className="h-2 w-auto" />
            Prévia
          </button>
        </div>
      )}
    </Wrap>
  );
}

/* ---------------------------------------------------------------------
 *  A página
 * ------------------------------------------------------------------- */

export function MenuView({ menu, mode, scrollRoot, focus = null, banner, editHref }: Props) {
  const theme = menu.theme;
  const whole = useMemo(() => usesWholePrices(menu), [menu]);
  const barRef = useRef<HTMLDivElement>(null);
  const chipRowRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sectionEls = useRef<Array<HTMLElement | null>>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  // ids estáveis e prefixados: a prévia convive com a página do editor
  const ids = useMemo(
    () => menu.sections.map((_, k) => `cardapio-${mode}-s${k}`),
    [menu.sections, mode],
  );
  const named = menu.sections.map((s, k) => s.title || (k === 0 ? "Início" : `Seção ${k + 1}`));
  const showChips = menu.sections.length > 1;

  const terms = fold(query).split(/\s+/).filter(Boolean);
  const visible = useMemo(() => {
    const all = menu.sections.map((s, si) => ({
      s,
      si,
      items: s.items.map((it, ii) => ({ it, ii })),
    }));
    if (!terms.length) return all;
    return all
      .map((x) => {
        const head = fold(x.s.title);
        return {
          ...x,
          items: x.items.filter(({ it }) => {
            const hay = `${head} ${fold(it.name)} ${fold(it.desc)}`;
            return terms.every((t) => hay.includes(t));
          }),
        };
      })
      .filter((x) => x.items.length);
  }, [menu.sections, terms.join(" ")]);
  const found = visible.reduce((n, x) => n + x.items.length, 0);

  const scroller = (): HTMLElement | null =>
    mode === "preview" ? (scrollRoot?.current ?? null) : null;

  /** rola até `el`, deixando-o logo abaixo da barra fixa */
  const scrollTo = (el: HTMLElement, gap = 10) => {
    const root = scroller();
    const bar = barRef.current?.offsetHeight ?? 0;
    const behavior = reduceMotion() ? "auto" : "smooth";
    if (root) {
      const top =
        el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - bar - gap;
      root.scrollTo({ top, behavior });
    } else {
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - bar - gap, behavior });
    }
  };

  // seção ativa conforme a rolagem
  useEffect(() => {
    const root = mode === "preview" ? (scrollRoot?.current ?? null) : null;
    const target: HTMLElement | Window = root ?? window;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = (barRef.current?.getBoundingClientRect().bottom ?? 0) + 16;
      let current = 0;
      sectionEls.current.forEach((el, k) => {
        if (el && el.getBoundingClientRect().top <= line) current = k;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    target.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      target.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [mode, scrollRoot, menu.sections.length]);

  // chip ativo sempre visível na faixa horizontal
  useEffect(() => {
    const row = chipRowRef.current;
    const chip = row?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (!row || !chip) return;
    const left = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2;
    row.scrollTo({ left, behavior: reduceMotion() ? "auto" : "smooth" });
  }, [active]);

  // busca: foca o campo ao abrir
  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  // busca: se a lista já passou do topo, volta para o começo dos resultados
  useEffect(() => {
    const list = listRef.current;
    const bar = barRef.current;
    if (!list || !bar || !terms.length) return;
    if (list.getBoundingClientRect().top < bar.getBoundingClientRect().bottom) {
      scrollTo(list, 0);
    }
  }, [terms.join(" ")]);

  // cursor do editor → item correspondente entra na tela da prévia
  const fs = focus?.s ?? -1;
  const fi = focus?.i ?? -1;
  useEffect(() => {
    if (mode !== "preview" || fs < 0) return;
    const root = scrollRoot?.current;
    const el = root?.querySelector<HTMLElement>(`[data-s="${fs}"][data-i="${fi}"]`);
    if (!root || !el) return;
    const r = el.getBoundingClientRect();
    const rr = root.getBoundingClientRect();
    const bar = barRef.current?.offsetHeight ?? 0;
    if (r.top < rr.top + bar + 8 || r.bottom > rr.bottom - 8) {
      root.scrollTo({
        top: root.scrollTop + (r.top - rr.top) - bar - (rr.height - bar) / 3,
        behavior: reduceMotion() ? "auto" : "smooth",
      });
    }
  }, [fs, fi, mode, scrollRoot]);

  // página inteira: fundo, barra do navegador e esquema de cor seguem o tema
  useEffect(() => {
    if (mode !== "page") return;
    const spec = THEME_SPECS[theme];
    const body = document.body.style.backgroundColor;
    const scheme = document.documentElement.style.colorScheme;
    const meta = document.querySelector('meta[name="theme-color"]');
    const metaPrev = meta?.getAttribute("content") ?? null;
    document.body.style.backgroundColor = spec.bg;
    document.documentElement.style.colorScheme = theme === "noite" ? "dark" : "light";
    meta?.setAttribute("content", spec.headBg);
    return () => {
      document.body.style.backgroundColor = body;
      document.documentElement.style.colorScheme = scheme;
      if (meta && metaPrev) meta.setAttribute("content", metaPrev);
    };
  }, [mode, theme]);

  // na página, a lista é o <main>; dentro do editor, que já tem o seu, é div
  const List = (mode === "page" ? "main" : "div") as "div";

  const closeSearch = () => {
    setQuery("");
    setSearchOpen(false);
  };

  return (
    <div
      style={themeVars(theme)}
      data-menu-theme={theme}
      className={`@container flex flex-col bg-(--m-bg) font-(family-name:--m-body) text-(--m-fg) antialiased ${
        mode === "page" ? "min-h-[100svh]" : "min-h-full"
      }`}
    >
      <Header menu={menu} />

      {/* barra fixa: seções + busca */}
      <div
        ref={barRef}
        className="sticky top-0 z-20 border-b border-(--m-line) bg-(--m-bg)/90 backdrop-blur-md print:hidden"
      >
        <div className="mx-auto flex h-[3.25rem] max-w-[40rem] items-center gap-2 px-3">
          {searchOpen ? (
            <div className="flex w-full items-center gap-2">
              <label className="flex h-9 flex-1 items-center gap-2 rounded-full bg-(--m-chip) px-3.5">
                <IconSearch className="h-4 w-4 shrink-0 text-(--m-muted)" />
                <span className="sr-only">Buscar no cardápio</span>
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && closeSearch()}
                  placeholder="Prato, ingrediente…"
                  enterKeyHint="search"
                  autoComplete="off"
                  className="h-full w-full min-w-0 bg-transparent text-[0.95rem] text-(--m-fg) outline-none placeholder:text-(--m-muted) [&::-webkit-search-cancel-button]:hidden"
                />
              </label>
              <button
                type="button"
                onClick={closeSearch}
                className="h-9 shrink-0 rounded-full px-3 text-[0.85rem] font-medium text-(--m-muted) hover:text-(--m-fg)"
              >
                Fechar
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Buscar no cardápio"
                className={`flex h-9 shrink-0 items-center gap-2 rounded-full bg-(--m-chip) text-(--m-fg) transition-colors hover:bg-(--m-line) ${
                  showChips ? "w-9 justify-center" : "flex-1 px-3.5 text-[0.92rem] text-(--m-muted)"
                }`}
              >
                <IconSearch className="h-4 w-4 shrink-0" />
                {!showChips && <span aria-hidden="true">Buscar no cardápio</span>}
              </button>
              {showChips && (
                <nav aria-label="Seções do cardápio" className="min-w-0 flex-1">
                  <div
                    ref={chipRowRef}
                    className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {named.map((label, k) => {
                      const on = k === active;
                      return (
                        <button
                          key={ids[k]}
                          type="button"
                          data-chip={k}
                          aria-current={on ? "true" : undefined}
                          onClick={() => {
                            const el = sectionEls.current[k];
                            if (el) scrollTo(el);
                            setActive(k);
                          }}
                          className={`h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-[0.85rem] font-medium transition-colors ${
                            on
                              ? "bg-(--m-accent) text-(--m-accent-fg)"
                              : "bg-(--m-chip) text-(--m-muted) hover:text-(--m-fg)"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      <List ref={listRef} className="mx-auto w-full max-w-[40rem] flex-1 px-6 pb-12 pt-4">
        {terms.length > 0 && (
          <p role="status" className="pb-2 pt-3 text-[0.85rem] text-(--m-muted)">
            {found === 0
              ? `Nada com “${query.trim()}” no cardápio.`
              : `${found} ${found === 1 ? "item" : "itens"} com “${query.trim()}”`}
          </p>
        )}

        {visible.map(({ s, si, items }) => (
          <section
            key={ids[si]}
            ref={(el) => {
              sectionEls.current[si] = el;
            }}
            aria-labelledby={s.title ? `${ids[si]}-t` : undefined}
            aria-label={s.title ? undefined : named[si]}
            className="pt-9 first:pt-5"
          >
            {s.title && (
              <SectionTitle theme={theme} index={si} id={`${ids[si]}-t`}>
                {s.title}
              </SectionTitle>
            )}
            <ul className={s.title ? "mt-3" : ""}>
              {items.map(({ it, ii }) => (
                <Item
                  key={`${si}-${ii}`}
                  item={it}
                  theme={theme}
                  whole={whole}
                  focused={fs === si && fi === ii}
                  s={si}
                  i={ii}
                />
              ))}
            </ul>
          </section>
        ))}

        {(menu.notes.length > 0 || menu.updated) && !terms.length && (
          <div className="mt-12 space-y-1.5 border-t border-(--m-line) pt-6 text-[0.82rem] leading-relaxed text-(--m-muted)">
            {menu.notes.map((n, k) => (
              <p key={k}>{n}</p>
            ))}
            {menu.updated && <p>Preços atualizados em {longDate(menu.updated)}.</p>}
          </div>
        )}
      </List>

      <footer className="mx-auto w-full max-w-[40rem] px-6 pb-8 text-[0.8rem] text-(--m-muted) print:hidden">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-(--m-line) pt-5">
          {mode === "page" && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 hover:text-(--m-fg)"
            >
              <IconPrint className="h-4 w-4" />
              Imprimir
            </button>
          )}
          {editHref && (
            <a href={editHref} className="inline-flex items-center gap-1.5 hover:text-(--m-fg)">
              <IconEdit className="h-4 w-4" />
              Editar
            </a>
          )}
          <a href="/" className="ml-auto inline-flex items-center gap-2 hover:text-(--m-fg)">
            <LogoMark className="h-2.5 w-auto" />
            Página feita com Systems Studio
          </a>
        </div>
      </footer>

      {banner && <PreviewBanner name={menu.name} mode={mode} />}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/ui/Logo";
import { parseMenu, serializeMenu, type ParseResult } from "@/lib/menu/parse";
import { decodeMenu, viewUrl } from "@/lib/menu/codec";
import { cleanInstagram, cleanWhatsapp, slugify, todayISO } from "@/lib/menu/format";
import { EXAMPLE_META, EXAMPLE_TEXT } from "@/lib/menu/example";
import { EMPTY_META, THEMES, type Menu, type MenuMeta, type Theme } from "@/lib/menu/types";
import { trackMenu } from "@/lib/track";
import { LineEditor, type LineEditorHandle } from "./LineEditor";
import { MenuView, type MenuFocus } from "./MenuView";
import { THEME_SPECS } from "./themes";
import {
  IconChat,
  IconCheck,
  IconClose,
  IconDownload,
  IconExternal,
  IconLink,
} from "./icons";

/* ---------------------------------------------------------------------
 *  Estado: um rascunho (texto + dados do restaurante) salvo no próprio
 *  navegador. Nada vai para servidor — o único jeito de o cardápio sair
 *  daqui é o link, que carrega tudo dentro dele.
 * ------------------------------------------------------------------- */

type Draft = { text: string; meta: MenuMeta };

const STORE = "ss.cardapio.rascunho.v1";

function readStored(): Draft | null {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    if (typeof d?.text !== "string" || typeof d.meta !== "object" || !d.meta) return null;
    const meta = { ...EMPTY_META };
    for (const k of Object.keys(EMPTY_META) as Array<keyof MenuMeta>) {
      const v = (d.meta as Record<string, unknown>)[k];
      if (typeof v === "string") (meta as Record<string, string>)[k] = v;
    }
    if (!THEMES.includes(meta.theme)) meta.theme = "papel";
    return { text: d.text, meta };
  } catch {
    return null;
  }
}

function metaOf(m: Menu): MenuMeta {
  return {
    name: m.name,
    tagline: m.tagline,
    hours: m.hours,
    address: m.address,
    whatsapp: m.whatsapp,
    instagram: m.instagram,
    theme: m.theme,
  };
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // navegador sem permissão de área de transferência: caminho antigo
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/** Item sob o cursor: o da linha, ou o último antes dela na mesma seção. */
function focusFor(parsed: ParseResult, line: number): MenuFocus {
  if (line < 0) return null;
  let best: MenuFocus = null;
  let bestLine = -1;
  parsed.itemLine.forEach((lines, s) =>
    lines.forEach((ln, i) => {
      if (ln <= line && ln > bestLine) {
        bestLine = ln;
        best = { s, i };
      }
    }),
  );
  if (bestLine < 0) return null;
  const newSection = parsed.sectionLine.some((sl) => sl > bestLine && sl <= line);
  return newSection ? null : best;
}

/* ---------------------------------------------------------------------
 *  Peças de interface
 * ------------------------------------------------------------------- */

function Step({
  n,
  title,
  actions,
  hint,
  children,
}: {
  n: string;
  title: string;
  actions?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-bone/10 pb-3">
        <h2 id={id} className="flex items-baseline gap-3">
          <span className="type-label tabular-nums text-ash">{n}</span>
          <span className="type-label text-bone">{title}</span>
        </h2>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {hint && <div className="type-meta mt-3 max-w-prose text-ash">{hint}</div>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const btnGhost =
  "inline-flex h-9 items-center gap-2 rounded-full border border-bone/15 px-3.5 text-[13px] text-bone transition-colors hover:border-bone/40 hover:bg-bone/5 disabled:pointer-events-none disabled:opacity-40";
const btnPrimary =
  "inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-bone px-6 text-[15px] font-medium text-ink transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-40";
const btnSecondary =
  "inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-bone/20 px-5 text-[15px] text-bone transition-colors hover:border-bone/50 hover:bg-bone/5 aria-disabled:pointer-events-none aria-disabled:opacity-40";
const inputCls =
  "h-11 w-full rounded-lg border border-bone/15 bg-ink-2 px-3.5 text-[15px] text-bone outline-none transition-colors placeholder:text-ash/50 focus:border-bone/50 aria-invalid:border-[#e3a73f]/70";

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div>
      <label htmlFor={id} className="type-label mb-2 block text-ash">
        {label}
      </label>
      {children({ id, describedBy: hint || error ? hintId : undefined, invalid: !!error })}
      {(error || hint) && (
        <p id={hintId} className={`type-meta mt-1.5 ${error ? "text-[#e3a73f]" : "text-ash/80"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

function EmptyPreview() {
  return (
    <div className="grid h-full place-items-center bg-ink-2 px-8 text-center">
      <div>
        <LogoMark className="mx-auto h-3 w-auto text-ash" />
        <p className="type-md mt-5 text-bone">A prévia aparece aqui.</p>
        <p className="type-meta mt-2 text-ash">
          Basta o texto ter um item com preço — ou uma linha com “# Seção” e um item embaixo.
        </p>
      </div>
    </div>
  );
}

function PhoneFrame({ menu, focus }: { menu: Menu | null; focus: MenuFocus }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  return (
    <figure className="mx-auto w-[24.75rem] max-w-full">
      <div className="rounded-[2.9rem] border-[10px] border-ink-4 bg-ink-4 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.85)] ring-1 ring-bone/10">
        <div
          ref={scrollRef}
          className="relative h-[min(50rem,calc(100svh-9rem))] overflow-y-auto overscroll-contain rounded-[2.2rem] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {menu ? (
            <MenuView menu={menu} mode="preview" scrollRoot={scrollRef} focus={focus} banner />
          ) : (
            <EmptyPreview />
          )}
        </div>
      </div>
      <figcaption className="type-meta mt-4 text-center text-ash">
        Como o dono do restaurante vai ver no celular
      </figcaption>
    </figure>
  );
}

function MobilePreview({ menu, onClose }: { menu: Menu; onClose: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Prévia do cardápio"
      className="fixed inset-0 z-[70] flex flex-col bg-ink lg:hidden"
    >
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-bone/10 px-4">
        <span className="type-label text-ash">Prévia · como o dono vai ver</span>
        <button ref={closeRef} type="button" onClick={onClose} className={btnGhost}>
          <IconClose className="h-3.5 w-3.5" />
          Fechar
        </button>
      </div>
      <div ref={scrollRef} className="relative flex-1 overflow-y-auto overscroll-contain">
        <MenuView menu={menu} mode="preview" scrollRoot={scrollRef} banner />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------
 *  O editor
 * ------------------------------------------------------------------- */

export function MenuStudio() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [undo, setUndo] = useState<Draft | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: boolean } | null>(null);
  const [caretLine, setCaretLine] = useState(-1);
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [origin, setOrigin] = useState("");
  const editorRef = useRef<LineEditorHandle>(null);
  const legendId = useId();

  // 1. carrega: link de edição (#m1.…) > rascunho salvo > exemplo.
  // Uma vez só: o modo estrito do React roda efeitos de montagem duas
  // vezes, e a segunda já não acharia o # (limpo logo abaixo).
  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    setOrigin(window.location.origin);
    const stored = readStored();
    const fromLink = decodeMenu(window.location.hash);
    if ("menu" in fromLink) {
      const next = { text: serializeMenu(fromLink.menu), meta: metaOf(fromLink.menu) };
      setDraft(next);
      // o cardápio sai da barra de endereço: recarregar não deve apagar edições
      window.history.replaceState(null, "", window.location.pathname);
      if (stored && stored.text.trim() && stored.text !== next.text) {
        setUndo(stored);
        setToast({ msg: "Cardápio do link aberto. O rascunho anterior foi guardado.", undo: true });
      } else {
        setToast({ msg: "Cardápio do link aberto para edição." });
      }
      return;
    }
    setDraft(stored ?? { text: EXAMPLE_TEXT, meta: EXAMPLE_META });
  }, []);

  // 2. salva o rascunho a cada mudança (com folga para não gravar a cada tecla)
  useEffect(() => {
    if (!draft) return;
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORE, JSON.stringify(draft));
      } catch {
        /* navegador sem armazenamento: segue funcionando, só não lembra */
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [draft]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 6500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const text = draft?.text ?? "";
  const parsed = useMemo(() => parseMenu(text), [text]);

  const menu: Menu | null = useMemo(() => {
    if (!draft || !parsed.sections.length) return null;
    const m = draft.meta;
    return {
      name: m.name.trim() || parsed.nameGuess,
      tagline: m.tagline.trim(),
      hours: m.hours.trim(),
      address: m.address.trim(),
      whatsapp: cleanWhatsapp(m.whatsapp),
      instagram: cleanInstagram(m.instagram),
      theme: m.theme,
      sections: parsed.sections,
      notes: parsed.notes,
      updated: todayISO(),
    };
  }, [draft, parsed]);

  const link = useMemo(() => (menu && origin ? viewUrl(origin, menu) : ""), [menu, origin]);
  const focus = useMemo(() => focusFor(parsed, caretLine), [parsed, caretLine]);
  const closePreview = useCallback(() => setPreviewOpen(false), []);

  if (!draft) {
    return (
      <div className="min-h-[100svh] bg-ink">
        <p className="sr-only" role="status">
          Carregando o editor…
        </p>
      </div>
    );
  }

  const rows = text.split("\n");
  const issues = parsed.lines
    .map((l, k) => ({ l, k }))
    .filter(({ l }) => l.warn === "no-price")
    .map(({ k }) => ({ line: k, text: rows[k]?.trim() ?? "" }));
  const { sections, items, priced } = parsed.stats;

  const setMeta = <K extends keyof MenuMeta>(key: K, value: MenuMeta[K]) =>
    setDraft((d) => (d ? { ...d, meta: { ...d.meta, [key]: value } } : d));

  const replace = (next: Draft, msg: string) => {
    setUndo(draft);
    setDraft(next);
    setCaretLine(-1);
    setToast({ msg, undo: true });
  };

  const waInvalid = draft.meta.whatsapp.trim() !== "" && !cleanWhatsapp(draft.meta.whatsapp);
  const igInvalid = draft.meta.instagram.trim() !== "" && !cleanInstagram(draft.meta.instagram);
  const restaurantWa = menu?.whatsapp ?? "";

  const message = `Oi! Montei uma prévia do cardápio de vocês como página de celular. Abre aqui: ${link}`;
  const waShare = link ? `https://wa.me/?text=${encodeURIComponent(message)}` : "";
  const waRestaurant =
    link && restaurantWa ? `https://wa.me/${restaurantWa}?text=${encodeURIComponent(message)}` : "";

  const onCopy = async () => {
    if (!link) return;
    const ok = await copyText(link);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
      trackMenu("link_copy", { items, size: link.length });
    } else {
      setToast({ msg: "Não deu para copiar. Toque e segure no link para copiar à mão." });
    }
  };

  const onDownload = () => {
    if (!menu) return;
    const blob = new Blob([JSON.stringify(menu, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cardapio-${slugify(menu.name || "restaurante")}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    trackMenu("json_download", { items });
  };

  return (
    <div className="min-h-[100svh] bg-ink text-bone">
      <header className="border-b border-bone/10">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Systems Studio — início">
            <LogoMark className="h-[13px] w-auto" />
            <span className="type-label pt-px">Systems Studio</span>
          </Link>
          <span className="type-label text-ash">Ferramenta interna</span>
        </div>
      </header>

      <main className="shell pb-32 lg:pb-20">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_24.75rem] lg:gap-12 xl:gap-16">
          <div className="min-w-0">
          <section className="pt-12 sm:pt-16">
            <p className="type-label text-ash">Cardápio em página</p>
            <h1 className="type-xl stretch-tight mt-5 max-w-[14ch]">Do PDF à página.</h1>
            <p className="type-md mt-6 max-w-2xl text-ash">
              Cole o texto do cardápio do jeito que ele vier — do PDF, de uma foto ou de uma
              mensagem. Em segundos ele vira uma página de celular e um link para mandar ao
              dono do restaurante, antes mesmo da primeira reunião.
            </p>
          </section>

          <div className="mt-12 space-y-14 lg:mt-16">
            {/* 01 — texto */}
            <Step
              n="01"
              title="Texto do cardápio"
              actions={
                <>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => replace({ text: EXAMPLE_TEXT, meta: EXAMPLE_META }, "Exemplo carregado.")}
                  >
                    Exemplo
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    disabled={!sections}
                    onClick={() =>
                      replace(
                        { ...draft, text: serializeMenu(parsed) },
                        "Texto reescrito no formato da ferramenta.",
                      )
                    }
                    title="Reescreve o texto com # seção, > descrição e preço depois do travessão"
                  >
                    Arrumar texto
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    disabled={!text && draft.meta === EMPTY_META}
                    onClick={() => replace({ text: "", meta: EMPTY_META }, "Tudo apagado.")}
                  >
                    Novo
                  </button>
                </>
              }
              hint={
                <>
                  No celular, dá para tirar o texto de uma foto: abra a foto do cardápio, toque e
                  segure sobre o texto e escolha <em>Copiar</em>. Depois é só colar aqui.
                </>
              }
            >
              <LineEditor
                ref={editorRef}
                value={text}
                onChange={(v) => setDraft((d) => (d ? { ...d, text: v } : d))}
                lines={parsed.lines}
                caretLine={caretLine}
                onCaretLine={setCaretLine}
                label="Texto do cardápio"
                describedBy={legendId}
                placeholder={"ENTRADAS\nBruschetta de tomate ...... 32,00\npão italiano, tomate e manjericão\n\nBEBIDAS\nSuco 300ml 12,00 | 500ml 16,00"}
              />

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <p role="status" aria-live="polite" className="type-meta text-bone">
                  {items === 0
                    ? "Nenhum item lido ainda."
                    : `${sections} ${sections === 1 ? "seção" : "seções"} · ${items} ${items === 1 ? "item" : "itens"} · ${priced} com preço`}
                </p>
                <p id={legendId} className="type-meta text-ash sm:text-right">
                  Para forçar a leitura: <code className="text-bone"># seção</code> ·{" "}
                  <code className="text-bone">&gt; descrição</code> ·{" "}
                  <code className="text-bone">- item</code> · <code className="text-bone">* nota</code>
                </p>
              </div>

              {issues.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#e3a73f]/30 bg-[#e3a73f]/[0.06] p-4">
                  <p className="type-meta text-[#e3a73f]">
                    {issues.length === 1 ? "1 item ficou sem preço" : `${issues.length} itens ficaram sem preço`}{" "}
                    — confira se não é uma seção ou uma descrição.
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {issues.slice(0, 12).map((it) => (
                      <li key={it.line}>
                        <button
                          type="button"
                          onClick={() => editorRef.current?.focusLine(it.line)}
                          className="inline-flex max-w-[22rem] items-center gap-2 rounded-full border border-[#e3a73f]/30 px-3 py-1.5 text-left text-[13px] text-bone transition-colors hover:bg-[#e3a73f]/10"
                        >
                          <span className="type-meta shrink-0 text-[#e3a73f]">linha {it.line + 1}</span>
                          <span className="truncate">{it.text}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Step>

            {/* 02 — restaurante */}
            <Step
              n="02"
              title="Restaurante"
              hint="Tudo opcional, menos o nome. WhatsApp, Instagram e endereço viram botões na página."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Nome"
                  hint={
                    !draft.meta.name.trim() && parsed.nameGuess
                      ? `Lido do texto: “${parsed.nameGuess}”. Escreva para trocar.`
                      : undefined
                  }
                >
                  {(p) => (
                    <input
                      id={p.id}
                      aria-describedby={p.describedBy}
                      className={inputCls}
                      value={draft.meta.name}
                      onChange={(e) => setMeta("name", e.target.value)}
                      placeholder={parsed.nameGuess || "Casa Sete"}
                      maxLength={80}
                      autoComplete="off"
                    />
                  )}
                </Field>
                <Field label="Frase">
                  {(p) => (
                    <input
                      id={p.id}
                      className={inputCls}
                      value={draft.meta.tagline}
                      onChange={(e) => setMeta("tagline", e.target.value)}
                      placeholder="Cozinha de bairro, sete mesas."
                      maxLength={140}
                      autoComplete="off"
                    />
                  )}
                </Field>
                <Field label="Horário">
                  {(p) => (
                    <input
                      id={p.id}
                      className={inputCls}
                      value={draft.meta.hours}
                      onChange={(e) => setMeta("hours", e.target.value)}
                      placeholder="Ter–Dom · 18h–23h"
                      maxLength={140}
                      autoComplete="off"
                    />
                  )}
                </Field>
                <Field label="Endereço" hint="Vira o botão “Mapa”.">
                  {(p) => (
                    <input
                      id={p.id}
                      aria-describedby={p.describedBy}
                      className={inputCls}
                      value={draft.meta.address}
                      onChange={(e) => setMeta("address", e.target.value)}
                      placeholder="Rua, número — bairro, cidade"
                      maxLength={160}
                      autoComplete="off"
                    />
                  )}
                </Field>
                <Field
                  label="WhatsApp do restaurante"
                  error={waInvalid ? "Número com DDD, ex.: (11) 98765-4321." : undefined}
                >
                  {(p) => (
                    <input
                      id={p.id}
                      aria-describedby={p.describedBy}
                      aria-invalid={p.invalid || undefined}
                      className={inputCls}
                      value={draft.meta.whatsapp}
                      onChange={(e) => setMeta("whatsapp", e.target.value)}
                      placeholder="(11) 98765-4321"
                      inputMode="tel"
                      autoComplete="off"
                    />
                  )}
                </Field>
                <Field label="Instagram" error={igInvalid ? "Só o @ do perfil, ex.: @casasete." : undefined}>
                  {(p) => (
                    <input
                      id={p.id}
                      aria-describedby={p.describedBy}
                      aria-invalid={p.invalid || undefined}
                      className={inputCls}
                      value={draft.meta.instagram}
                      onChange={(e) => setMeta("instagram", e.target.value)}
                      placeholder="@casasete"
                      autoComplete="off"
                      autoCapitalize="off"
                    />
                  )}
                </Field>
              </div>
            </Step>

            {/* 03 — direção visual */}
            <Step
              n="03"
              title="Direção visual"
              hint="Três direções para o dono ver que o desenho é uma escolha. O site de verdade não sai de nenhuma delas: é desenhado do zero."
            >
              <fieldset>
                <legend className="sr-only">Direção visual da prévia</legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  {THEMES.map((t: Theme) => {
                    const spec = THEME_SPECS[t];
                    return (
                      <label
                        key={t}
                        className="group cursor-pointer rounded-xl border border-bone/15 p-3 transition-colors hover:border-bone/40 has-checked:border-bone has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-bone"
                      >
                        <input
                          type="radio"
                          name="direcao"
                          value={t}
                          checked={draft.meta.theme === t}
                          onChange={() => setMeta("theme", t)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className="flex h-20 flex-col justify-between rounded-lg p-3"
                          style={{ background: spec.headBg, color: spec.headFg }}
                        >
                          <span
                            className="text-[1.6rem] leading-none"
                            style={{
                              fontFamily: spec.display,
                              fontWeight: t === "papel" ? 400 : t === "noite" ? 700 : 800,
                              fontStretch: t === "noite" ? "72%" : t === "feira" ? "125%" : undefined,
                              textTransform: t === "papel" ? undefined : "uppercase",
                            }}
                          >
                            Aa
                          </span>
                          <span className="flex gap-1.5">
                            <span className="h-2 w-7 rounded-full" style={{ background: spec.accent }} />
                            <span
                              className="h-2 w-4 rounded-full"
                              style={{ background: spec.bg, outline: `1px solid ${spec.line}` }}
                            />
                          </span>
                        </span>
                        <span className="mt-3 flex items-center justify-between">
                          <span className="font-medium">{spec.label}</span>
                          <span
                            aria-hidden="true"
                            className="grid h-5 w-5 place-items-center rounded-full border border-bone/30 group-has-checked:border-bone group-has-checked:bg-bone group-has-checked:text-ink"
                          >
                            <IconCheck className="h-3 w-3 opacity-0 group-has-checked:opacity-100" />
                          </span>
                        </span>
                        <span className="type-meta mt-1 block text-ash">{spec.hint}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </Step>

            {/* 04 — enviar */}
            <Step
              n="04"
              title="Enviar"
              hint="O cardápio inteiro vai dentro do link — não fica guardado em servidor nenhum. Quem abre vê exatamente esta versão; mudou um preço, gere o link de novo."
            >
              <div className="rounded-xl border border-bone/15 bg-ink-2 p-4 sm:p-5">
                <p className="type-label text-ash">Link da prévia</p>
                <p className="mt-2 truncate font-mono text-[13px] text-bone/90" title={link}>
                  {link || "—"}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={onCopy} disabled={!link} className={btnPrimary}>
                    {copied ? <IconCheck className="h-4 w-4" /> : <IconLink className="h-4 w-4" />}
                    {copied ? "Link copiado" : "Copiar link"}
                  </button>
                  <a
                    href={waRestaurant || waShare || undefined}
                    aria-disabled={!link || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => link && trackMenu("link_whatsapp", { to: waRestaurant ? "restaurante" : "contato" })}
                    className={btnSecondary}
                  >
                    <IconChat className="h-4 w-4" />
                    {waRestaurant ? "Mandar no WhatsApp do restaurante" : "Mandar no WhatsApp"}
                  </a>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={link || undefined}
                    aria-disabled={!link || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => link && trackMenu("link_open")}
                    className={`${btnGhost} aria-disabled:pointer-events-none aria-disabled:opacity-40`}
                  >
                    <IconExternal className="h-3.5 w-3.5" />
                    Abrir prévia
                  </a>
                  {waRestaurant && (
                    <a
                      href={waShare}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackMenu("link_whatsapp", { to: "contato" })}
                      className={btnGhost}
                    >
                      <IconChat className="h-3.5 w-3.5" />
                      Escolher outro contato
                    </a>
                  )}
                  <button type="button" onClick={onDownload} disabled={!menu} className={btnGhost}>
                    <IconDownload className="h-3.5 w-3.5" />
                    Dados para o projeto (.json)
                  </button>
                </div>
                {link && (
                  <p className="type-meta mt-4 text-ash">
                    {link.length.toLocaleString("pt-BR")} caracteres.
                    {link.length > 7000
                      ? " Link longo: alguns aplicativos cortam links desse tamanho — teste antes de mandar."
                      : " Cabe sem problema numa mensagem de WhatsApp."}
                  </p>
                )}
              </div>
              <p className="type-meta mt-4 text-ash">
                Quem recebe pode tocar em <em>Editar</em> no rodapé da prévia para reabrir este
                cardápio aqui, corrigir e gerar um link novo.
              </p>
            </Step>
          </div>

          </div>

          <aside aria-label="Prévia" className="hidden lg:block">
            <div className="sticky top-6 pt-10">
              <PhoneFrame menu={menu} focus={focus} />
            </div>
          </aside>
        </div>
      </main>

      {/* celular: ações sempre à mão */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-bone/10 bg-ink/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-xl gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            disabled={!menu}
            className={`${btnSecondary} h-11 flex-1 px-3 text-[14px] disabled:pointer-events-none disabled:opacity-40`}
          >
            Ver prévia
          </button>
          <button type="button" onClick={onCopy} disabled={!link} className={`${btnPrimary} h-11 flex-1 px-3 text-[14px]`}>
            {copied ? <IconCheck className="h-4 w-4" /> : <IconLink className="h-4 w-4" />}
            {copied ? "Copiado" : "Copiar link"}
          </button>
        </div>
      </div>

      {previewOpen && menu && <MobilePreview menu={menu} onClose={closePreview} />}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 lg:bottom-8"
        >
          <div className="flex max-w-xl items-center gap-3 rounded-full border border-bone/15 bg-ink-3 py-2 pl-5 pr-2 text-[14px] text-bone shadow-2xl">
            <span>{toast.msg}</span>
            {toast.undo && undo && (
              <button
                type="button"
                onClick={() => {
                  setDraft(undo);
                  setUndo(null);
                  setToast(null);
                }}
                className="h-8 rounded-full bg-bone px-3.5 text-[13px] font-medium text-ink"
              >
                Desfazer
              </button>
            )}
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => setToast(null)}
              className="grid h-8 w-8 place-items-center rounded-full text-ash hover:text-bone"
            >
              <IconClose className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

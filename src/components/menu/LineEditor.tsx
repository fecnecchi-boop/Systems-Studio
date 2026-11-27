"use client";

import { forwardRef, useImperativeHandle, useRef, type ReactNode } from "react";
import type { LineInfo, LineRole } from "@/lib/menu/parse";

/**
 * Campo de texto com "raio-x": cada linha ganha uma etiqueta com o que o
 * leitor entendeu dela, e os preços ficam realçados.
 *
 * Técnica: um espelho (div) atrás de um <textarea> transparente, com a
 * mesma fonte, padding e quebra de linha. O espelho desenha só fundo e
 * etiquetas; o texto visível e o cursor são do textarea de verdade — então
 * colar, desfazer, corretor e leitor de tela funcionam como em qualquer
 * campo. O espelho define a altura, e o textarea cresce junto com ele.
 */

/** etiqueta curta para tela estreita */
const SHORT: Record<LineRole, string> = {
  blank: "",
  section: "S",
  item: "I",
  desc: "D",
  price: "R$",
  note: "N",
  title: "T",
};

const TAG: Record<LineRole, string> = {
  blank: "",
  section: "SEÇÃO",
  item: "ITEM",
  desc: "DESC",
  price: "PREÇO",
  note: "NOTA",
  title: "TÍTULO",
};

const ROLE_CLASS: Record<LineRole, string> = {
  blank: "",
  section: "before:text-bone after:bg-bone/[0.07]",
  item: "before:text-ash",
  desc: "before:text-ash/60",
  price: "before:text-[#e3a73f]",
  note: "before:text-ash/50",
  title: "before:text-ash/50",
};

/** etiqueta na coluna da esquerda (::before) e faixa de fundo (::after) */
const LINE =
  "relative min-h-[1.7em] before:absolute before:left-[-2.15rem] before:top-[0.5em] before:w-[1.5rem] before:text-center before:font-mono before:text-[9px] before:leading-none before:tracking-[0.08em] before:content-[attr(data-short)] sm:before:left-[-4.85rem] sm:before:w-[4rem] sm:before:text-right sm:before:tracking-[0.12em] sm:before:content-[attr(data-tag)] after:pointer-events-none after:absolute after:inset-y-0 after:left-[-2.5rem] after:right-[-1rem] after:content-[''] sm:after:left-[-5.25rem]";

/** mesma caixa nos dois: qualquer diferença aqui desalinha o realce */
const BOX =
  "m-0 border-0 px-4 py-4 pl-[2.5rem] sm:pl-[5.25rem] font-mono text-[13px] leading-[1.7] tracking-normal whitespace-pre-wrap [overflow-wrap:break-word] [word-break:normal] [tab-size:4]";

export type LineEditorHandle = {
  focusLine: (line: number) => void;
  textarea: () => HTMLTextAreaElement | null;
};

type Props = {
  value: string;
  onChange: (v: string) => void;
  lines: LineInfo[];
  /** linha do cursor, para realçar e sincronizar a prévia */
  caretLine: number;
  onCaretLine: (line: number) => void;
  placeholder?: string;
  label: string;
  describedBy?: string;
};

function renderLine(text: string, info: LineInfo | undefined): ReactNode {
  if (!info || !info.prices.length) return text;
  const out: ReactNode[] = [];
  let at = 0;
  info.prices.forEach(([a, b], k) => {
    if (a > at) out.push(text.slice(at, a));
    out.push(
      <span
        key={k}
        className="rounded-[3px] bg-[#e3a73f]/25 shadow-[0_0_0_2px_rgba(227,167,63,0.25)]"
      >
        {text.slice(a, b)}
      </span>,
    );
    at = b;
  });
  if (at < text.length) out.push(text.slice(at));
  return out;
}

export const LineEditor = forwardRef<LineEditorHandle, Props>(function LineEditor(
  { value, onChange, lines, caretLine, onCaretLine, placeholder, label, describedBy },
  ref,
) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const rows = value.split("\n");

  const lineAt = (pos: number) => {
    let n = 0;
    for (let k = 0; k < pos && k < value.length; k++) if (value.charCodeAt(k) === 10) n++;
    return n;
  };
  const reportCaret = () => {
    const ta = taRef.current;
    if (ta) onCaretLine(lineAt(ta.selectionStart));
  };

  useImperativeHandle(ref, () => ({
    textarea: () => taRef.current,
    focusLine(line: number) {
      const ta = taRef.current;
      if (!ta) return;
      const parts = value.split("\n");
      let start = 0;
      for (let k = 0; k < line && k < parts.length; k++) start += parts[k].length + 1;
      const end = start + (parts[line]?.length ?? 0);
      ta.focus({ preventScroll: true });
      ta.setSelectionRange(start, end);
      onCaretLine(line);
      // a linha certa no meio da tela (o textarea não rola: quem rola é a página)
      const mirrorLine = ta.parentElement?.querySelector<HTMLElement>(`[data-line="${line}"]`);
      mirrorLine?.scrollIntoView({ block: "center", behavior: "smooth" });
    },
  }));

  return (
    <div className="relative min-h-[26rem] overflow-hidden rounded-xl border border-bone/15 bg-ink-2 focus-within:border-bone/40">
      {/* régua da coluna de etiquetas */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[2.1rem] top-0 w-px bg-bone/10 sm:left-[4.6rem]"
      />

      {/* espelho: define a altura e desenha etiquetas + realces */}
      <div aria-hidden="true" className={`${BOX} pointer-events-none min-h-[26rem] text-transparent`}>
        {rows.map((text, k) => {
          const info = lines[k];
          const role: LineRole = info?.role ?? "blank";
          const warn = info?.warn === "no-price";
          return (
            <div
              key={k}
              data-line={k}
              data-tag={warn ? "S/ PREÇO" : TAG[role]}
              data-short={warn ? "!" : SHORT[role]}
              className={`${LINE} ${
                warn ? "before:text-[#e3a73f] after:bg-[#e3a73f]/[0.08]" : ROLE_CLASS[role]
              } ${k === caretLine ? "after:shadow-[inset_2px_0_0_0_rgba(243,241,236,0.55)]" : ""}`}
            >
              {renderLine(text, info)}
              {/* garante altura de uma linha mesmo vazia */}
              {"​"}
            </div>
          );
        })}
      </div>

      <textarea
        ref={taRef}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          onCaretLine(lineAt(e.target.selectionStart));
        }}
        onSelect={reportCaret}
        onKeyUp={reportCaret}
        onClick={reportCaret}
        placeholder={placeholder}
        aria-label={label}
        aria-describedby={describedBy}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        maxLength={60_000}
        className={`${BOX} absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent text-bone caret-bone outline-none placeholder:text-ash/50 selection:bg-bone/25 selection:text-bone`}
      />
    </div>
  );
});

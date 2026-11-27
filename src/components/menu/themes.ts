import type { CSSProperties } from "react";
import type { Theme } from "@/lib/menu/types";

/**
 * Três direções visuais para a prévia. Não são "temas" no sentido de
 * produto: existem para o dono do restaurante ver que o desenho é uma
 * escolha. O projeto real é desenhado do zero — por isso cada direção
 * muda tipografia, ritmo e cor ao mesmo tempo, não só a paleta.
 *
 * Contrastes conferidos (texto sobre fundo, WCAG AA ≥ 4.5:1) — ver
 * `npm test` → themes.test.ts.
 */
export type ThemeSpec = {
  label: string;
  hint: string;
  bg: string;
  fg: string;
  muted: string;
  line: string;
  chip: string;
  accent: string;
  accentFg: string;
  /** fundo do cabeçalho (feira usa bloco de cor) */
  headBg: string;
  headFg: string;
  headMuted: string;
  display: string;
  body: string;
};

const SERIF = "var(--font-instrument), Georgia, 'Times New Roman', serif";
const SANS = "var(--font-archivo), 'Helvetica Neue', Arial, sans-serif";

export const THEME_SPECS: Record<Theme, ThemeSpec> = {
  papel: {
    label: "Papel",
    hint: "Bistrô · serifa · papel quente",
    bg: "#f4eee3",
    fg: "#1f1b16",
    muted: "#62594e",
    line: "rgba(31, 27, 22, 0.16)",
    chip: "rgba(31, 27, 22, 0.06)",
    accent: "#8f3519",
    accentFg: "#fbf7f0",
    headBg: "#f4eee3",
    headFg: "#1f1b16",
    headMuted: "#62594e",
    display: SERIF,
    body: SANS,
  },
  noite: {
    label: "Noite",
    hint: "Bar · condensada · âmbar",
    bg: "#12110f",
    fg: "#f1e9dc",
    muted: "#a89f92",
    line: "rgba(241, 233, 220, 0.14)",
    chip: "rgba(241, 233, 220, 0.07)",
    accent: "#e3a73f",
    accentFg: "#12110f",
    headBg: "#12110f",
    headFg: "#f1e9dc",
    headMuted: "#a89f92",
    display: SANS,
    body: SANS,
  },
  feira: {
    label: "Feira",
    hint: "Rua · larga · tomate",
    bg: "#fbf6ec",
    fg: "#1b1713",
    muted: "#5c5248",
    line: "rgba(27, 23, 19, 0.14)",
    chip: "rgba(27, 23, 19, 0.06)",
    accent: "#b3321b",
    accentFg: "#fff8ee",
    headBg: "#b3321b",
    headFg: "#fff8ee",
    headMuted: "#fbe3d6",
    display: SANS,
    body: SANS,
  },
};

/** Variáveis CSS do tema, aplicadas na raiz da prévia. */
export function themeVars(theme: Theme): CSSProperties {
  const t = THEME_SPECS[theme];
  return {
    "--m-bg": t.bg,
    "--m-fg": t.fg,
    "--m-muted": t.muted,
    "--m-line": t.line,
    "--m-chip": t.chip,
    "--m-accent": t.accent,
    "--m-accent-fg": t.accentFg,
    "--m-head-bg": t.headBg,
    "--m-head-fg": t.headFg,
    "--m-head-muted": t.headMuted,
    "--m-display": t.display,
    "--m-body": t.body,
  } as CSSProperties;
}

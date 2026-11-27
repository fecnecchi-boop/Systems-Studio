import { test } from "node:test";
import assert from "node:assert/strict";
import { THEME_SPECS } from "../themes.ts";

/** Contraste WCAG 2.x entre duas cores #rrggbb. */
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, b2] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

for (const [name, t] of Object.entries(THEME_SPECS)) {
  test(`direção "${name}": todo par de texto passa AA (4.5:1)`, () => {
    const pairs: Array<[string, string, string]> = [
      ["texto", t.fg, t.bg],
      ["texto secundário", t.muted, t.bg],
      ["destaque como texto", t.accent, t.bg],
      ["texto sobre destaque", t.accentFg, t.accent],
      ["cabeçalho", t.headFg, t.headBg],
      ["cabeçalho secundário", t.headMuted, t.headBg],
    ];
    for (const [label, fg, bg] of pairs) {
      const r = contrast(fg, bg);
      assert.ok(r >= 4.5, `${label}: ${fg} sobre ${bg} = ${r.toFixed(2)}:1`);
    }
  });
}

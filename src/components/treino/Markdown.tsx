import type { ReactNode } from "react";

/*
 * Renderizador mínimo de markdown: parágrafos, listas e **negrito**.
 *
 * É pouco de propósito. A alternativa seria uma biblioteca de markdown
 * mais `dangerouslySetInnerHTML` — e aí texto vindo de um modelo passaria
 * a poder injetar HTML na página. Aqui o texto vira nó do React, nunca
 * HTML: não há superfície de injeção, e o custo é não suportar tabela.
 */

function inline(text: string, keyBase: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((chunk, i) => {
    if (chunk.startsWith("**") && chunk.endsWith("**") && chunk.length > 4) {
      return (
        <strong key={`${keyBase}-${i}`} className="font-medium text-bone">
          {chunk.slice(2, -2)}
        </strong>
      );
    }
    return chunk;
  });
}

export function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  const lines = text.split("\n");
  let list: string[] = [];

  const flushList = (key: string) => {
    if (!list.length) return;
    blocks.push(
      <ul key={key} className="my-2 space-y-1.5 pl-4">
        {list.map((item, i) => (
          <li key={i} className="list-disc marker:text-ash">
            {inline(item, `${key}-${i}`)}
          </li>
        ))}
      </ul>,
    );
    list = [];
  };

  lines.forEach((raw, i) => {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)$/);
    if (bullet) {
      list.push(bullet[1]);
      return;
    }
    flushList(`l-${i}`);
    if (!line.trim()) return;
    blocks.push(
      <p key={`p-${i}`} className="my-2 leading-relaxed">
        {inline(line, `p-${i}`)}
      </p>,
    );
  });
  flushList("l-end");

  return <div className="text-sm text-bone-3">{blocks}</div>;
}

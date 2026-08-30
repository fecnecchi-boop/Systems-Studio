"use client";

import { useState } from "react";
import { SectionHead } from "./SectionHead";
import { Reveal, DrawLine } from "@/components/ui/Reveal";
import type { Dict } from "@/content";

export function Difference({ dict }: { dict: Dict }) {
  const t = dict.difference;
  const [col, setCol] = useState<number | null>(null);

  return (
    <section
      id="diferencial"
      aria-labelledby="diferencial-title"
      className="on-light scroll-mt-24 bg-bone py-24 text-ink sm:py-32 lg:py-40"
    >
      <div className="shell">
        <SectionHead
          light
          id="diferencial-title"
          index={t.index}
          label={t.label}
          title={t.title}
          lead={t.lead}
        />

        {/* quatro pilares — sem tabela de preço, só o modelo de cobrança */}
        <ul className="mt-16 grid gap-px border border-ink/12 bg-ink/12 sm:mt-24 sm:grid-cols-2">
          {t.pillars.map((p, i) => (
            <Reveal
              as="li"
              key={p.n}
              delay={i * 0.05}
              className="group relative flex flex-col bg-bone p-8 sm:p-10 lg:p-12"
            >
              <span className="type-label tabular-nums text-slate">{p.n}</span>
              <h3 className="type-lg mt-6">{p.title}</h3>
              <p className="type-md mt-4 max-w-prose text-slate">{p.body}</p>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 block h-px origin-left scale-x-0 bg-ink transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
              />
            </Reveal>
          ))}
        </ul>

        {/* comparação honesta */}
        <Reveal className="mt-20 sm:mt-28">
          <DrawLine dark />
          <div className="-mx-[clamp(1.25rem,5vw,5rem)] overflow-x-auto px-[clamp(1.25rem,5vw,5rem)]">
            <table
              className="w-full min-w-[42rem] border-collapse text-left"
              onMouseLeave={() => setCol(null)}
            >
              <caption className="sr-only">{t.table.caption}</caption>
              <thead>
                <tr>
                  <td className="w-[18%] py-6" />
                  {t.table.cols.map((c, i) => (
                    <th
                      key={c}
                      scope="col"
                      onMouseEnter={() => setCol(i)}
                      className={`w-[27.33%] py-6 align-bottom transition-opacity duration-300 ${
                        col !== null && col !== i ? "opacity-35" : "opacity-100"
                      }`}
                    >
                      <span
                        className={`block text-lg font-medium sm:text-xl ${
                          i === 0 ? "text-ink" : "text-slate"
                        }`}
                      >
                        {c}
                      </span>
                      {i === 0 && (
                        <span
                          aria-hidden="true"
                          className="mt-3 block h-0.5 w-full bg-ink"
                        />
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {t.table.rows.map((row) => (
                  <tr
                    key={row.k}
                    className={
                      "honest" in row && row.honest
                        ? "border-t border-ink/25"
                        : "border-t border-ink/12"
                    }
                  >
                    <th
                      scope="row"
                      className="type-label py-6 pe-6 align-top font-medium text-slate"
                    >
                      {row.k}
                    </th>
                    {row.v.map((v, i) => (
                      <td
                        key={i}
                        onMouseEnter={() => setCol(i)}
                        className={`py-6 pe-6 align-top text-[0.95rem] leading-relaxed transition-opacity duration-300 sm:text-base ${
                          col !== null && col !== i ? "opacity-35" : "opacity-100"
                        } ${i === 0 ? "font-medium text-ink" : "text-slate"}`}
                      >
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="type-meta mt-6 max-w-prose text-slate">{t.tableNote}</p>
        </Reveal>
      </div>
    </section>
  );
}

import { SectionHead } from "./SectionHead";
import { Reveal } from "@/components/ui/Reveal";
import { FOUNDERS } from "@/content/site.config";
import type { Dict } from "@/content";
import type { Lang } from "@/content/site.config";

export function Team({ dict, lang }: { dict: Dict; lang: Lang }) {
  const t = dict.team;

  return (
    <section
      id="time"
      aria-labelledby="time-title"
      className="scroll-mt-24 bg-ink py-24 sm:py-32 lg:py-40"
    >
      <div className="shell">
        <SectionHead
          id="time-title"
          index={t.index}
          label={t.label}
          title={t.title}
          lead={t.lead}
        />

        <ul className="mt-16 sm:mt-24">
          {FOUNDERS.map((f, i) => (
            <Reveal
              as="li"
              key={f.name}
              delay={i * 0.05}
              className="group relative overflow-hidden border-t border-bone/10 last:border-b"
            >
              {/* numeral fantasma que entra pela direita no hover */}
              <span
                aria-hidden="true"
                className="stretch-tight pointer-events-none absolute -right-4 top-1/2 hidden -translate-y-1/2 translate-x-10 text-[7rem] font-semibold leading-none tracking-[-0.045em] text-bone/0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0 group-hover:text-bone/[0.07] lg:block"
              >
                {String(i + 1).padStart(2, "0")}
              </span>

              <div className="relative grid gap-3 py-8 sm:py-10 lg:grid-cols-12 lg:items-baseline lg:gap-10">
                <span className="type-label tabular-nums text-ash lg:col-span-1">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <div className="lg:col-span-5">
                  {/* a etiqueta fica fora do h3 de propósito: dentro dele,
                      o leitor de tela lê "nomeNome a preencher" grudado */}
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
                    <h3 className="type-lg text-bone">{f.name}</h3>
                    {f.placeholder && (
                      <span className="type-label rounded-full border border-bone/25 px-2 py-1 text-ash">
                        {t.placeholderNote}
                      </span>
                    )}
                  </div>
                  <span className="type-label mt-3 inline-block text-ash">
                    {t.disciplines[f.discipline]}
                  </span>
                </div>

                <p className="type-md max-w-prose text-ash lg:col-span-6">
                  {f.focus[lang]}
                </p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

import { SectionHead } from "./SectionHead";
import { Reveal } from "@/components/ui/Reveal";
import { BUILT_SYSTEMS } from "@/content/site.config";
import type { Dict } from "@/content";
import type { Lang } from "@/content/site.config";

/** Hachura diagonal em CSS — aparece no hover. Sem imagem, sem ícone. */
const HATCH =
  "repeating-linear-gradient(135deg, rgba(243,241,236,0.055) 0px, rgba(243,241,236,0.055) 1px, transparent 1px, transparent 7px)";

export function Systems({ dict, lang }: { dict: Dict; lang: Lang }) {
  const t = dict.systems;

  return (
    <section
      id="sistemas"
      aria-labelledby="sistemas-title"
      className="scroll-mt-24 bg-ink py-24 sm:py-32 lg:py-40"
    >
      <div className="shell">
        <SectionHead
          id="sistemas-title"
          index={t.index}
          label={t.label}
          title={t.title}
          lead={t.lead}
        />

        <ul className="mt-16 grid gap-px border border-bone/10 bg-bone/10 sm:mt-24 lg:grid-cols-2">
          {BUILT_SYSTEMS.map((s, i) => (
            <Reveal
              as="li"
              key={s.index}
              delay={i * 0.08}
              className="group relative flex flex-col bg-ink p-8 sm:p-10 lg:p-14"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100"
                style={{ backgroundImage: HATCH }}
              />

              <div className="relative flex items-start justify-between gap-6">
                <span className="stretch-tight block text-[4.5rem] font-semibold leading-[0.8] tracking-[-0.045em] text-bone/15 transition-colors duration-700 group-hover:text-bone/35 sm:text-[6rem]">
                  {s.index}
                </span>
                <span className="type-label whitespace-nowrap rounded-full border border-bone/20 px-3 py-1.5 text-ash">
                  {s.status[lang]}
                </span>
              </div>

              <h3 className="type-lg relative mt-10 text-bone sm:mt-14">
                {s.kind[lang]}
              </h3>

              <dl className="relative mt-6 flex flex-wrap gap-x-8 gap-y-2 border-t border-bone/10 pt-6">
                <div className="flex items-baseline gap-2">
                  <dt className="type-label text-ash">{t.sectorLabel}</dt>
                  <dd className="type-meta text-bone">{s.sector[lang]}</dd>
                </div>
              </dl>

              <p className="type-md relative mt-6 max-w-prose flex-1 text-ash">
                {s.body[lang]}
              </p>

              {s.placeholder && (
                <p className="type-meta relative mt-8 border-l-2 border-bone/30 ps-3 text-ash/80">
                  {lang === "pt"
                    ? "Texto placeholder — substituir pela descrição real do sistema."
                    : "Placeholder copy — replace with the real system description."}
                </p>
              )}
            </Reveal>
          ))}
        </ul>

        <Reveal delay={0.1}>
          <p className="type-meta mt-8 max-w-prose text-ash">{t.disclaimer}</p>
        </Reveal>
      </div>
    </section>
  );
}

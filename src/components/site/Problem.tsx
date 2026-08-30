import { SectionHead } from "./SectionHead";
import { Reveal } from "@/components/ui/Reveal";
import type { Dict } from "@/content";

export function Problem({ dict }: { dict: Dict }) {
  const t = dict.problem;

  return (
    <section
      id="problema"
      aria-labelledby="problema-title"
      className="scroll-mt-24 bg-ink py-24 sm:py-32 lg:py-40"
    >
      <div className="shell">
        <SectionHead
          id="problema-title"
          index={t.index}
          label={t.label}
          title={t.title}
          lead={t.lead}
        />

        <ul className="mt-16 sm:mt-24">
          {t.items.map((item, i) => (
            <Reveal
              as="li"
              key={item.n}
              delay={i * 0.06}
              className="group relative border-t border-bone/10 last:border-b"
            >
              {/* wipe de fundo no hover — cresce da esquerda */}
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-left scale-x-0 bg-bone/[0.035] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
              />
              <div className="relative grid gap-4 py-8 sm:py-12 lg:grid-cols-12 lg:gap-10">
                <span className="type-label tabular-nums text-ash transition-colors duration-500 group-hover:text-bone lg:col-span-1">
                  {item.n}
                </span>
                <h3 className="type-lg text-bone lg:col-span-5">{item.title}</h3>
                <p className="type-md max-w-prose text-ash lg:col-span-6">
                  {item.body}
                </p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

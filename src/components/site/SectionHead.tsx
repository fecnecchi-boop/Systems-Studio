import { Reveal, RevealWords, DrawLine } from "@/components/ui/Reveal";

/**
 * Cabeçalho de seção. O número em mono + a régua fina são o que dá ritmo
 * editorial ao scroll: cada bloco se anuncia igual, o conteúdo abaixo é
 * que muda de forma.
 */
export function SectionHead({
  index,
  label,
  title,
  lead,
  light,
  id,
  className,
}: {
  index: string;
  label: string;
  title: string;
  lead?: string;
  /** true quando a seção está sobre off-white */
  light?: boolean;
  id: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <Reveal className="flex items-baseline gap-4 sm:gap-6">
        <span
          className={`type-label tabular-nums ${light ? "text-slate" : "text-ash"}`}
        >
          {index}
        </span>
        <span className={`type-label ${light ? "text-ink" : "text-bone"}`}>
          {label}
        </span>
      </Reveal>

      <DrawLine dark={light} className="mt-4 sm:mt-6" />

      <div className="mt-8 grid gap-x-10 gap-y-6 sm:mt-12 lg:grid-cols-12">
        <RevealWords
          id={id}
          as="h2"
          text={title}
          className={`type-xl stretch-tight lg:col-span-7 ${
            light ? "text-ink" : "text-bone"
          }`}
        />
        {lead && (
          <Reveal
            delay={0.12}
            className="lg:col-span-5 lg:col-start-8 lg:pt-2"
          >
            <p
              className={`type-md max-w-prose ${light ? "text-slate" : "text-ash"}`}
            >
              {lead}
            </p>
          </Reveal>
        )}
      </div>
    </div>
  );
}

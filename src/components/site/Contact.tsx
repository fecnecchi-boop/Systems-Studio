import { Reveal, RevealWords, DrawLine } from "@/components/ui/Reveal";
import { WhatsAppCta } from "@/components/ui/WhatsAppCta";
import type { Dict } from "@/content";
import type { Lang } from "@/content/site.config";

export function Contact({ dict, lang }: { dict: Dict; lang: Lang }) {
  const t = dict.contact;

  return (
    <section
      id="contato"
      aria-labelledby="contato-title"
      className="scroll-mt-24 bg-ink pb-24 pt-24 sm:pb-32 sm:pt-32 lg:pb-40 lg:pt-40"
    >
      <div className="shell">
        <Reveal className="flex items-baseline gap-4 sm:gap-6">
          <span className="type-label tabular-nums text-ash">{t.index}</span>
          <span className="type-label text-bone">{t.label}</span>
        </Reveal>

        <DrawLine className="mt-4 sm:mt-6" />

        <RevealWords
          id="contato-title"
          as="h2"
          text={t.title}
          className="type-mega stretch-tight mt-10 max-w-[18ch] text-bone sm:mt-16"
        />

        <div className="mt-12 grid gap-12 sm:mt-20 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <Reveal>
              <p className="type-md max-w-prose text-ash">{t.lead}</p>
            </Reveal>

            <Reveal delay={0.1} className="mt-10">
              <div className="flex flex-col items-start gap-4">
                <WhatsAppCta lang={lang} label={t.cta} where="contato" />
                <p className="type-meta text-ash">{t.ctaNote}</p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.16} className="lg:col-span-5 lg:col-start-8">
            <h3 className="type-label text-ash">{t.bringTitle}</h3>
            <ul className="mt-5">
              {t.bring.map((b, i) => (
                <li
                  key={b}
                  className="flex items-baseline gap-4 border-t border-bone/10 py-4 last:border-b"
                >
                  <span className="type-label tabular-nums text-ash">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-base text-bone sm:text-lg">{b}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

import { Header } from "./Header";
import { Hero } from "./Hero";
import { Problem } from "./Problem";
import { WhatWeDo } from "./WhatWeDo";
import { Systems } from "./Systems";
import { Concept } from "./Concept";
import { Difference } from "./Difference";
import { Team } from "./Team";
import { Contact } from "./Contact";
import { Footer } from "./Footer";
import { StructuredData } from "./StructuredData";
import { PlaceholderGuard } from "./PlaceholderGuard";
import { Marquee } from "@/components/ui/Marquee";
import { Cursor } from "@/components/ui/Cursor";
import { Grain } from "@/components/ui/Grain";
import { ScrollProgress, SectionRail } from "@/components/ui/ScrollRail";
import { getDict } from "@/content";
import { NAV_SECTIONS, type Lang } from "@/content/site.config";

export function Site({ lang }: { lang: Lang }) {
  const dict = getDict(lang);

  return (
    <>
      <StructuredData lang={lang} />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-bone focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-ink"
      >
        {dict.nav.skip}
      </a>

      <span id="top" aria-hidden="true" />

      <ScrollProgress />
      <SectionRail ids={NAV_SECTIONS} total={NAV_SECTIONS.length} />
      <Cursor />
      <Grain />

      <Header lang={lang} dict={dict} sectionIds={NAV_SECTIONS} />

      <main id="main">
        <Hero lang={lang} dict={dict} />

        {/* faixa cinética: a provocação da marca, em movimento */}
        <div className="border-y border-bone/10 bg-bone text-ink">
          <p className="sr-only">{dict.marquee}</p>
          <Marquee text={dict.marquee} dark />
        </div>

        <Problem dict={dict} />
        <WhatWeDo dict={dict} />
        <Systems dict={dict} lang={lang} />
        <Concept dict={dict} />
        <Difference dict={dict} />
        <Team dict={dict} lang={lang} />
        <Contact dict={dict} lang={lang} />
      </main>

      <Footer dict={dict} />

      <PlaceholderGuard />
    </>
  );
}

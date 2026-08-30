import { LogoMark } from "@/components/ui/Logo";
import { SOCIAL } from "@/content/site.config";
import type { Dict } from "@/content";

export function Footer({ dict }: { dict: Dict }) {
  const t = dict.footer;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-bone/10 bg-ink">
      <div className="shell py-14 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <LogoMark className="h-7 w-auto text-bone" />
            <p className="type-lg mt-6 max-w-[16ch] text-bone">{t.tagline}</p>
            <p className="type-meta mt-4 max-w-prose text-ash">{t.note}</p>
          </div>

          <nav
            aria-label={t.navLabel}
            className="lg:col-span-3 lg:col-start-7"
          >
            <ul className="space-y-3">
              {dict.nav.items.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="type-label text-ash transition-colors hover:text-bone"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3 lg:col-start-10">
            <ul className="space-y-3">
              {SOCIAL.instagram && (
                <li>
                  <a
                    href={SOCIAL.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="type-label text-ash transition-colors hover:text-bone"
                  >
                    {t.instagram} ↗
                  </a>
                </li>
              )}
              {SOCIAL.email && (
                <li>
                  <a
                    href={`mailto:${SOCIAL.email}`}
                    className="type-label text-ash transition-colors hover:text-bone"
                  >
                    {t.email} ↗
                  </a>
                </li>
              )}
              <li>
                <a
                  href="#top"
                  className="type-label text-ash transition-colors hover:text-bone"
                >
                  {t.backToTop} ↑
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-bone/10 pt-6 sm:mt-20 sm:flex-row sm:items-center sm:justify-between">
          <p className="type-meta text-ash">
            © {year} Systems Studio. {t.rights}
          </p>
          <p className="type-meta text-ash">Next.js · TypeScript · Vercel</p>
        </div>
      </div>
    </footer>
  );
}

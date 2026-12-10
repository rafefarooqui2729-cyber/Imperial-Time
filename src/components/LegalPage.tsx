import type { ReactNode } from "react";

export type LegalSection = { heading: string; body: ReactNode };

export default function LegalPage({
  eyebrow,
  title,
  intro,
  updated,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <div className="pt-24 sm:pt-28 lg:pt-32">
      <header className="container-x grid gap-6 pb-10 md:grid-cols-12 md:items-end md:gap-x-8 sm:pb-14">
        <div className="md:col-span-8">
          <p className="eyebrow text-burgundy">{eyebrow}</p>
          <h1 className="display mt-3 text-[clamp(2.5rem,7.5vw,6rem)] sm:mt-4">{title}</h1>
        </div>
        <div className="md:col-span-4">
          <p className="text-sm leading-relaxed text-stone">{intro}</p>
          <p className="eyebrow mt-4 text-stone/70">Last updated: {updated}</p>
        </div>
      </header>

      <section className="container-x section-y border-t border-charcoal/15">
        <div className="grid gap-10 md:grid-cols-12 md:gap-x-8">
          <div className="md:col-span-3">
            <nav aria-label="On this page" className="sticky top-24 hidden md:block">
              <p className="eyebrow mb-4 text-stone">Contents</p>
              <ol className="space-y-2 text-sm text-stone">
                {sections.map((s, i) => (
                  <li key={s.heading}>
                    <a href={`#section-${i + 1}`} className="hover:text-burgundy">{s.heading}</a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
          <div className="max-w-3xl space-y-10 md:col-span-8 md:col-start-5">
            {sections.map((s, i) => (
              <section key={s.heading} id={`section-${i + 1}`} className="scroll-mt-28">
                <h2 className="serif text-2xl sm:text-3xl">{s.heading}</h2>
                <div className="mt-3 space-y-4 text-sm leading-relaxed text-ink/80 sm:text-[0.95rem]">{s.body}</div>
              </section>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

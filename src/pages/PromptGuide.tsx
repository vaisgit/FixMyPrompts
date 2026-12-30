import SiteLayout from '@/components/SiteLayout';
import { guidePages } from '@/content/guide-pages';
import { promptGuides } from '@/content/prompt-guides';

type Props = { path: string };

export default function PromptGuide({ path }: Props) {
  const guide = promptGuides.find(item => item.path === path);
  const page = guidePages.find(item => item.path === path);
  if (!guide || !page) throw new Error(`Missing guide for ${path}`);

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-[48rem] flex-1 px-5 pb-12 pt-7 sm:px-8 sm:pt-16">
        <article>
          <h1 className="text-[2rem] font-semibold leading-tight tracking-tight text-[#202820] sm:text-4xl">
            {page.title}
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-700">{guide.intro}</p>

          <nav aria-label="Prompt guides" className="mt-5">
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {guidePages.map(item => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    aria-current={item.path === path ? 'page' : undefined}
                    className="inline-flex min-h-11 items-center rounded text-primary underline underline-offset-4 aria-[current=page]:font-semibold aria-[current=page]:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {item.linkLabel}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {guide.sections.map(section => (
            <section key={section.title} className="mt-7 border-t border-[#c9d1c6] pt-5">
              <h2 className="text-xl font-semibold">{section.title}</h2>
              {section.paragraphs.map(paragraph => (
                <p key={paragraph} className="mt-3 text-base leading-7 text-slate-700">{paragraph}</p>
              ))}
            </section>
          ))}

          <section className="mt-7 border-t border-[#c9d1c6] pt-5">
            <h2 className="text-xl font-semibold">Before and after</h2>
            <dl className="mt-3 space-y-3 text-base leading-7">
              <div>
                <dt className="text-sm font-semibold">Rough draft</dt>
                <dd>{guide.example.draft}</dd>
              </div>
              <div className="rounded-lg bg-[#edf1e9] px-4 py-3">
                <dt className="text-sm font-semibold">Clearer prompt</dt>
                <dd>{guide.example.rewrite}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm leading-6 text-slate-700">{guide.example.note}</p>
            <a href="/" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              Try improving your own prompt
            </a>
          </section>

          <section className="mt-7 border-t border-[#c9d1c6] pt-5">
            <h2 className="text-base font-semibold">Source guides</h2>
            <ul className="mt-2 space-y-2 text-sm leading-6">
              {guide.sources.map(source => (
                <li key={source.href}>
                  <a href={source.href} className="text-primary underline underline-offset-4">{source.label}</a>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </main>
    </SiteLayout>
  );
}

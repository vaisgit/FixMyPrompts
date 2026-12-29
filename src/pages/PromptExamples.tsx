import SiteLayout from '@/components/SiteLayout';
import { promptExamples } from '@/lib/prompt-examples';

export default function PromptExamples() {
  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-[48rem] flex-1 px-5 pb-12 pt-7 sm:px-8 sm:pt-16">
        <h1 className="text-[2rem] font-semibold leading-tight tracking-tight text-[#202820] sm:text-4xl">
          AI prompt examples
        </h1>
        <p className="mt-3 max-w-xl text-base leading-7 text-slate-700">
          A useful prompt tells the AI what to do, who it’s for, and what the answer should look like.
          Here are three rough drafts and how you could improve them.
        </p>
        {promptExamples.map(example => (
          <section key={example.id} id={example.id} className="mt-7 border-t border-[#c9d1c6] pt-5">
            <h2 className="text-xl font-semibold">{example.title}</h2>
            <dl className="mt-3 space-y-3 text-base leading-7">
              <div>
                <dt className="text-sm font-semibold">Rough draft</dt>
                <dd>{example.draft}</dd>
              </div>
              <div className="rounded-lg bg-[#edf1e9] px-4 py-3">
                <dt className="text-sm font-semibold">Clearer prompt</dt>
                <dd>{example.revision}</dd>
              </div>
            </dl>
            <p className="mt-3 text-sm leading-6 text-slate-700">{example.note}</p>
            <a
              href={`/?example=${example.id}`}
              className="inline-flex min-h-11 items-center rounded text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Try this draft
            </a>
          </section>
        ))}
      </main>
    </SiteLayout>
  );
}

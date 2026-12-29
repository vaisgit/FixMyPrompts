import { Link } from 'react-router-dom';

const PrivacyPolicy = () => <div className="min-h-screen bg-[#f8f7f3] text-slate-900">
  <header className="border-b border-slate-200/80 bg-white"><div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:h-[68px] sm:px-8">
    <Link to="/" aria-label="FixMyPrompts home" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><img src="/fixmyprompts-logo.png" alt="FixMyPrompts" className="h-8 w-auto" /></Link>
    <Link to="/" className="inline-flex min-h-11 items-center text-sm font-medium text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Back to the tool</Link>
  </div></header>
  <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-14">
    <article className="max-w-2xl">
      <p className="mb-3 text-sm font-semibold text-primary">FixMyPrompts</p>
      <h1 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">Privacy, in plain language.</h1>
      <p className="mt-4 text-base leading-7 text-slate-700">This page explains what happens when you use the prompt tool.</p>
      <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
        <section className="py-5"><h2 className="text-lg font-semibold">Prompts you submit</h2><p className="mt-2 leading-7 text-slate-700">We send your prompt to Google’s Gemini API to create a revision. We also store the full prompt in a private Cloudflare database for up to 30 days to investigate abuse and service errors. Each record includes the time, task type, request path, result status, browser user-agent, referring page, and a keyed hash of the connection IP; Cloudflare’s verified-bot category is included when available. The records are only available to FixMyPrompts operators and are automatically deleted after 30 days. Google processes requests under the terms that apply to the API project. Please do not enter passwords or sensitive personal information.</p></section>
        <section className="py-5"><h2 className="text-lg font-semibold">Feedback</h2><p className="mt-2 leading-7 text-slate-700">If you choose Yes or Not quite, the service records an aggregate feedback count. It does not need the text of your prompt for that count.</p></section>
        <section className="py-5"><h2 className="text-lg font-semibold">Site analytics</h2><p className="mt-2 leading-7 text-slate-700">The site loads Google Analytics to understand visits and usage. Google may process device and usage information according to its own policies. Analytics is separate from the prompt text sent for rewriting.</p></section>
        <section className="py-5"><h2 className="text-lg font-semibold">Questions</h2><p className="mt-2 leading-7 text-slate-700">For questions about this page or the service, use the <Link to="/contact" className="font-medium text-primary underline underline-offset-4">contact page</Link>.</p></section>
      </div>
      <p className="mt-5 text-sm text-slate-600">Updated December 29, 2026</p>
    </article>
  </main>
</div>;

export default PrivacyPolicy;

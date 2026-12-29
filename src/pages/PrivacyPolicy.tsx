import { Link } from 'react-router-dom';
import SiteLayout, { usePageMetadata } from '@/components/SiteLayout';

const PrivacyPolicy = () => {
  usePageMetadata({
    title: 'FixMyPrompts Privacy Policy',
    description: 'How FixMyPrompts handles submitted prompts, feedback, and site analytics.',
    path: '/privacy-policy',
  });

  return <SiteLayout>
  <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
    <article className="max-w-2xl">
      <p className="mb-3 text-sm font-semibold text-primary">FixMyPrompts</p>
      <h1 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">Privacy policy</h1>
      <p className="mt-4 text-base leading-7 text-slate-700">This page explains what happens when you use the prompt tool.</p>
      <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
        <section className="py-5"><h2 className="text-lg font-semibold">Prompts you submit</h2><p className="mt-2 leading-7 text-slate-700">To help prevent abuse and investigate service errors, we temporarily store the full prompt you submit. Prompts are automatically deleted within 30 days. We send prompts to Google’s Gemini API to create a revision; Google processes them under the terms that apply to the API project. Please avoid including sensitive personal information.</p></section>
        <section className="py-5"><h2 className="text-lg font-semibold">Feedback</h2><p className="mt-2 leading-7 text-slate-700">If you choose Yes or Not quite, the service records an aggregate feedback count. It does not need the text of your prompt for that count.</p></section>
        <section className="py-5"><h2 className="text-lg font-semibold">Site analytics</h2><p className="mt-2 leading-7 text-slate-700">The site loads Google Analytics to understand visits and usage. Google may process device and usage information according to its own policies. Analytics is separate from the prompt text sent for rewriting.</p></section>
        <section className="py-5"><h2 className="text-lg font-semibold">Questions</h2><p className="mt-2 leading-7 text-slate-700">For questions about this page or the service, use the <Link to="/contact" className="font-medium text-primary underline underline-offset-4">contact page</Link>.</p></section>
      </div>
      <p className="mt-5 text-sm text-slate-600">Updated December 29, 2026</p>
    </article>
  </main>
  </SiteLayout>;
};

export default PrivacyPolicy;

import { useRef, useState } from 'react';
import { Check, Copy, ArrowUpRight, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';

const categories = ['General', 'Creative Writing', 'Research', 'Problem Solving', 'Image Gen'];

const Index = () => {
  const [inputPrompt, setInputPrompt] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('General');
  const [improvedPrompt, setImprovedPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const resultRef = useRef<HTMLElement>(null);

  const handleSubmit = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!inputPrompt.trim()) {
      toast({ title: 'Add a rough prompt first', description: 'A sentence or a few notes are enough.', variant: 'destructive' });
      return;
    }
    setIsLoading(true);
    setImprovedPrompt('');
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL ?? '';
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 45000);
      let response: Response;
      try {
        response = await fetch(`${apiBase}/api/rewrite`, {
          method: 'POST', signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ originalPrompt: inputPrompt, category: selectedCategory === 'Image Gen' ? 'Image Generation' : selectedCategory }),
        });
      } finally { window.clearTimeout(timeout); }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429) throw new Error('Too many requests. Wait a minute and try again.');
        if (response.status >= 500) throw new Error('The prompt service is having trouble. Please try again shortly.');
        throw new Error(data.error || 'We could not use that prompt. Please check it and try again.');
      }
      if (typeof data.improvedPrompt !== 'string' || !data.improvedPrompt.trim()) throw new Error('The service returned an empty result. Please try again.');
      setImprovedPrompt(data.improvedPrompt);
      setFeedback(null);
      window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (error) {
      toast({ title: 'Couldn’t improve the prompt', description: error instanceof DOMException && error.name === 'AbortError' ? 'The request took too long. Please try again.' : error instanceof Error ? error.message : 'Please try again in a moment.', variant: 'destructive' });
    } finally { setIsLoading(false); }
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(improvedPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast({ title: 'Copy failed', description: 'Select the prompt and copy it manually.', variant: 'destructive' });
    }
  };

  const sendFeedback = async (liked: boolean) => {
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL ?? '';
      const response = await fetch(`${apiBase}/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ liked }) });
      if (!response.ok) throw new Error('Feedback unavailable');
      setFeedback(liked);
    } catch {
      toast({ title: 'Feedback could not be sent', description: 'Please try again later.', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f7f3] text-slate-900">
      <header className="border-b border-slate-200/80">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="FixMyPrompts home" className="inline-flex items-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <img src="/fixmyprompts-logo.png" alt="FixMyPrompts" className="h-9 w-auto" />
          </Link>
          <a href="#how-it-works" className="min-h-11 inline-flex items-center gap-1 text-sm font-medium text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            How it works <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16 sm:px-8">
        <section className="grid gap-8 py-10 sm:py-14 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16 lg:py-20">
          <div className="max-w-lg">
            <p className="mb-4 text-sm font-semibold tracking-wide text-primary">A small edit can change the answer</p>
            <h1 className="font-serif text-[2.65rem] font-medium leading-[1.08] tracking-[-0.035em] sm:text-6xl">Give your idea a clearer prompt.</h1>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-700 sm:text-lg">Say what you’re trying to do in your own words. We’ll shape it into a prompt with clearer context and direction.</p>
            <div className="mt-8 border-l-2 border-primary pl-4 text-sm leading-6 text-slate-700">
              <p className="font-medium text-slate-900">A quick example</p>
              <p className="mt-1">“Help me write about dogs” becomes a request with a reader, a focus, and a useful format.</p>
              <button type="button" onClick={() => { setInputPrompt('Help me write about dogs'); setSelectedCategory('Creative Writing'); document.getElementById('prompt-input')?.focus(); }} className="mt-2 min-h-11 font-semibold text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Try this example</button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_12px_32px_rgba(28,40,32,0.06)] sm:p-7">
            <label htmlFor="prompt-input" className="mb-2 block text-sm font-semibold">Your rough prompt</label>
            <Textarea id="prompt-input" maxLength={8000} placeholder="For example: Help me write a short email asking to reschedule a meeting." value={inputPrompt} onChange={(e) => setInputPrompt(e.target.value)} className="min-h-40 resize-y rounded-lg border-slate-300 bg-white text-base leading-7 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-primary" />
            <p className="mt-2 text-sm leading-5 text-slate-600">Avoid passwords or sensitive personal information.</p>

            <label htmlFor="prompt-category" className="mb-2 mt-6 block text-sm font-semibold">What are you making?</label>
            <select id="prompt-category" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:max-w-sm">
              {categories.map((category) => <option key={category} value={category}>{category === 'Image Gen' ? 'Image generation prompt' : category}</option>)}
            </select>

            <Button type="submit" disabled={isLoading} className="mt-6 min-h-12 w-full rounded-lg bg-primary px-6 text-base font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto">
              {isLoading ? <><span aria-hidden="true" className="mr-3 h-4 w-4 animate-spin rounded-full border-b-2 border-white motion-reduce:animate-none" />Working on it…</> : <><Sparkles aria-hidden="true" className="mr-2 h-5 w-5" />Improve prompt</>}
            </Button>
            <p className="mt-3 text-sm text-slate-600">Free to try · No account needed</p>
          </form>
        </section>

        {improvedPrompt && <section ref={resultRef} aria-labelledby="result-heading" aria-live="polite" className="mb-14 scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="result-heading" className="text-xl font-semibold">Your revised prompt</h2>
            <Button type="button" onClick={copyPrompt} variant="outline" className="min-h-11 rounded-lg border-slate-300">{copied ? <><Check aria-hidden="true" className="mr-2 h-4 w-4" />Copied</> : <><Copy aria-hidden="true" className="mr-2 h-4 w-4" />Copy prompt</>}</Button>
          </div>
          <p className="mt-5 whitespace-pre-wrap rounded-lg bg-[#f8f7f3] p-4 text-base leading-7">{improvedPrompt}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="mr-2 text-sm text-slate-700">Was this useful?</span>
            <Button type="button" variant="outline" disabled={feedback !== null} onClick={() => sendFeedback(true)} className="min-h-11"><ThumbsUp aria-hidden="true" className="mr-2 h-4 w-4" />Yes</Button>
            <Button type="button" variant="outline" disabled={feedback !== null} onClick={() => sendFeedback(false)} className="min-h-11"><ThumbsDown aria-hidden="true" className="mr-2 h-4 w-4" />No</Button>
            {feedback !== null && <span role="status" className="text-sm text-slate-600">Thanks for the feedback.</span>}
          </div>
        </section>}

        <section id="how-it-works" className="grid gap-6 border-t border-slate-200 py-8 sm:grid-cols-3 sm:gap-8 sm:py-10">
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">01</p><h2 className="font-semibold">Start with the idea</h2><p className="mt-2 text-sm leading-6 text-slate-700">A rough sentence is enough. You don’t need to know prompt-writing rules.</p></div>
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">02</p><h2 className="font-semibold">Choose the kind of task</h2><p className="mt-2 text-sm leading-6 text-slate-700">The category gives the rewrite a little more direction.</p></div>
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">03</p><h2 className="font-semibold">Review and use it</h2><p className="mt-2 text-sm leading-6 text-slate-700">Copy the result, adjust it, and use it in the AI tool you prefer.</p></div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-sm text-slate-600 sm:px-8">
          <span>© {new Date().getFullYear()} FixMyPrompts</span>
          <nav aria-label="Footer"><Link to="/privacy-policy" className="min-h-11 inline-flex items-center underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Privacy</Link><Link to="/contact" className="ml-5 min-h-11 inline-flex items-center underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Contact</Link></nav>
        </div>
      </footer>
    </div>
  );
};

export default Index;

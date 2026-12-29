import { useRef, useState } from 'react';
import { Check, Copy, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';

const taskTypes = [
  { label: 'General', value: 'General' },
  { label: 'Writing', value: 'Creative Writing' },
  { label: 'Research', value: 'Research' },
  { label: 'Problem solving', value: 'Problem Solving' },
  { label: 'Image prompt', value: 'Image Generation' },
];
const starter = 'Help me write a short email asking to reschedule a meeting.';

export default function Index() {
  const [inputPrompt, setInputPrompt] = useState(starter);
  const [category, setCategory] = useState('Creative Writing');
  const [improvedPrompt, setImprovedPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const resultRef = useRef<HTMLElement>(null);

  const improve = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!inputPrompt.trim()) {
      toast({ title: 'Write what you want the AI to do', description: 'A rough sentence is enough.', variant: 'destructive' });
      return;
    }
    setLoading(true);
    setImprovedPrompt('');
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 45000);
      let response: Response;
      try {
        response = await fetch(`${import.meta.env.VITE_API_BASE_URL ?? ''}/api/rewrite`, { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ originalPrompt: inputPrompt, category }) });
      } finally { window.clearTimeout(timeout); }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(response.status === 429 ? 'Wait a minute, then try again.' : response.status >= 500 ? 'The prompt service is having trouble. Please try again shortly.' : data.error || 'Please edit the prompt and try again.');
      if (typeof data.improvedPrompt !== 'string' || !data.improvedPrompt.trim()) throw new Error('The service returned an empty result. Please try again.');
      setImprovedPrompt(data.improvedPrompt);
      setFeedback(null);
      window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    } catch (error) {
      toast({ title: 'Couldn’t improve the prompt', description: error instanceof DOMException && error.name === 'AbortError' ? 'The request took too long. Please try again.' : error instanceof Error ? error.message : 'Please try again in a moment.', variant: 'destructive' });
    } finally { setLoading(false); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(improvedPrompt); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    catch { toast({ title: 'Copy failed', description: 'Select the prompt and copy it manually.', variant: 'destructive' }); }
  };

  const sendFeedback = async (liked: boolean) => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL ?? ''}/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ liked }) });
      if (!response.ok) throw new Error();
      setFeedback(liked);
    } catch { toast({ title: 'Feedback isn’t connected in staging yet', description: 'Your prompt still worked. The feedback store needs its own staging endpoint.', variant: 'destructive' }); }
  };

  return <div className="min-h-screen bg-[#f8f7f3] text-slate-900">
    <header className="border-b border-slate-200/80"><div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-[68px] sm:px-8">
      <Link to="/" aria-label="FixMyPrompts home" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><img src="/fixmyprompts-logo.png" alt="FixMyPrompts" className="h-8 w-auto sm:h-9" /></Link>
      <Link to="/privacy-policy" className="inline-flex min-h-11 items-center text-sm font-medium text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Privacy</Link>
    </div></header>
    <main className="mx-auto max-w-6xl px-4 pb-10 sm:px-8 sm:pb-16">
      <section className="grid gap-3 py-4 sm:gap-8 sm:py-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16 lg:py-20">
        <div className="max-w-lg lg:pt-1">
          <h1 className="font-serif text-[1.9rem] font-medium leading-[1.08] tracking-[-0.025em] sm:text-5xl">Turn a rough idea into a prompt you can use.</h1>
          <p className="mt-2 max-w-md text-sm leading-5 text-slate-700 sm:mt-5 sm:text-lg sm:leading-7">Write what you want the AI to do. We’ll make the request clearer and easier to follow.</p>
          <div className="mt-7 hidden border-l-2 border-primary pl-4 text-sm leading-6 text-slate-700 lg:block"><p className="font-medium text-slate-900">For example</p><p className="mt-1">“Help me write about dogs” becomes a request with a reader, a focus, and a useful format.</p><button type="button" onClick={() => { setInputPrompt('Help me write about dogs'); setCategory('Creative Writing'); document.getElementById('prompt-input')?.focus(); }} className="mt-2 min-h-11 font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Use this example</button></div>
        </div>
        <form onSubmit={improve} className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_12px_32px_rgba(28,40,32,0.06)] sm:p-7">
          <label htmlFor="prompt-input" className="mb-1.5 block text-sm font-semibold">What do you want the AI to do?</label>
          <Textarea id="prompt-input" maxLength={8000} value={inputPrompt} onChange={e => setInputPrompt(e.target.value)} className="min-h-24 resize-y rounded-lg border-slate-300 bg-white text-base leading-6 focus-visible:ring-2 focus-visible:ring-primary sm:min-h-36 sm:leading-7" />
          <p className="mt-1.5 text-xs leading-4 text-slate-600 sm:text-sm">Example loaded — edit it or run it as is.</p>
          <div className="mt-2 flex flex-wrap gap-2" aria-label="Example prompts">
            <button type="button" onClick={() => setInputPrompt('Explain compound interest to me like I’m new to personal finance.')} className="min-h-9 rounded-full border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm">Explain a topic</button>
            <button type="button" onClick={() => setInputPrompt('Help me plan a 3-day trip to Kyoto with a moderate budget.')} className="min-h-9 rounded-full border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm">Plan a trip</button>
          </div>
          <fieldset className="mt-3 sm:mt-6"><legend className="mb-2 text-sm font-semibold">Task type</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {taskTypes.map(item => <button key={item.value} type="button" aria-pressed={category === item.value} onClick={() => setCategory(item.value)} className={`min-h-10 rounded-lg border px-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-11 sm:px-3 ${category === item.value ? 'border-primary bg-primary text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-primary'}`}>{item.label}</button>)}
          </div></fieldset>
          <Button type="submit" disabled={loading} className="mt-3 min-h-12 w-full rounded-lg bg-primary px-6 text-base font-semibold text-primary-foreground hover:bg-primary/90 sm:mt-6 sm:w-auto">{loading ? <><span aria-hidden="true" className="mr-3 h-4 w-4 animate-spin rounded-full border-b-2 border-white motion-reduce:animate-none" />Improving…</> : <><Sparkles aria-hidden="true" className="mr-2 h-5 w-5" />Improve my prompt · Free</>}</Button>
        </form>
      </section>

      {improvedPrompt && <section ref={resultRef} aria-labelledby="result-heading" aria-live="polite" className="mb-10 scroll-mt-4 border-t-2 border-primary/30 pt-4 sm:mb-14 sm:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Revised from your draft</p><h2 id="result-heading" className="mt-1 text-xl font-semibold">Your improved prompt</h2></div><Button type="button" onClick={copy} variant="outline" className="min-h-11 rounded-lg border-slate-300">{copied ? <><Check aria-hidden="true" className="mr-2 h-4 w-4" />Copied</> : <><Copy aria-hidden="true" className="mr-2 h-4 w-4" />Copy prompt</>}</Button></div>
        <p className="mt-4 whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-4 text-base leading-7 sm:p-6">{improvedPrompt}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2"><span className="mr-2 text-sm text-slate-700">Did this get closer?</span><Button type="button" variant="outline" disabled={feedback !== null} onClick={() => sendFeedback(true)} className="min-h-11">Yes</Button><Button type="button" variant="outline" disabled={feedback !== null} onClick={() => sendFeedback(false)} className="min-h-11">Not quite</Button>{feedback !== null && <span role="status" className="text-sm text-slate-600">Thanks. That helps us improve the rewrite.</span>}</div>
      </section>}
    </main>
    <footer className="border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-sm text-slate-600 sm:px-8"><span>© {new Date().getFullYear()} FixMyPrompts</span><nav aria-label="Footer"><Link to="/privacy-policy" className="min-h-11 inline-flex items-center underline-offset-4 hover:underline">Privacy</Link><Link to="/contact" className="ml-5 min-h-11 inline-flex items-center underline-offset-4 hover:underline">Contact</Link></nav></div></footer>
  </div>;
}

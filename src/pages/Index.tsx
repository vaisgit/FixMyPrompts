import { useRef, useState } from 'react';
import { Check, Copy, Sparkles, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import SiteLayout, { usePageMetadata } from '@/components/SiteLayout';
import TrustIndicator from '@/components/TrustIndicator';

const taskTypes = [
  { label: 'General', value: 'General' },
  { label: 'Writing', value: 'Creative Writing' },
  { label: 'Research', value: 'Research' },
  { label: 'Problem solving', value: 'Problem Solving' },
  { label: 'Image generation', value: 'Image Generation' },
];
const starter = 'Write a sales pitch for a project management app.';

export default function Index() {
  usePageMetadata({
    title: 'FixMyPrompts: AI Prompt Improvement Tool & Optimizer for Gemini, ChatGPT, Claude, Midjourney & More',
    description: 'Turn a rough idea into a clearer AI prompt for writing, research, problem solving, or image generation. Free to try.',
    path: '/',
  });
  const [inputPrompt, setInputPrompt] = useState(starter);
  const [category, setCategory] = useState('General');
  const [improvedPrompt, setImprovedPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [feedbackPending, setFeedbackPending] = useState(false);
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
      if (!response.ok) throw new Error(data.error || (response.status === 429 ? 'The AI request quota is exhausted. Please try again later.' : response.status >= 500 ? 'The prompt service is having trouble. Please try again shortly.' : 'Please edit the prompt and try again.'));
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
    if (feedbackPending || feedback !== null) return;
    setFeedbackPending(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_FEEDBACK_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? ''}/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ liked }) });
      if (!response.ok) throw new Error();
      setFeedback(liked);
    } catch { toast({ title: 'Feedback couldn’t be sent', description: 'Your prompt still worked. Please try again later.', variant: 'destructive' }); }
    finally { setFeedbackPending(false); }
  };

  return <SiteLayout>
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-5 sm:px-8 sm:pb-8">
      <section className="grid gap-3 py-4 sm:gap-8 sm:py-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16 lg:py-10">
        <div className="max-w-lg lg:pt-1">
          <h1 className="font-serif text-[1.9rem] font-medium leading-[1.08] tracking-[-0.025em] sm:text-5xl">Turn a rough idea into a prompt you can use.</h1>
          <p className="mt-2 max-w-md text-sm leading-5 text-slate-700 sm:mt-5 sm:text-lg sm:leading-7">Write what you want the AI to do. We’ll make your prompt clearer and easier to follow.</p>
          <div className="mt-5 hidden border-l-2 border-primary pl-4 text-sm leading-6 text-slate-700 lg:block"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">A quick example</p><p className="mt-2"><span className="font-medium text-slate-900">Rough idea</span><br />“Write a sales pitch for a project management app.”</p><p className="mt-3"><span className="font-medium text-slate-900">Clearer prompt</span><br />“Write a 30-second spoken pitch for a project management app for small marketing teams. Lead with the problem of missed deadlines, explain one benefit without inventing product claims, and end with an invitation to book a demo. Use friendly, direct language.”</p></div>
          <TrustIndicator />
        </div>
        <form onSubmit={improve} className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_12px_32px_rgba(28,40,32,0.06)] sm:p-7">
          <label htmlFor="prompt-input" className="mb-1.5 block text-sm font-semibold">What do you want the AI to do?</label>
          <Textarea id="prompt-input" maxLength={8000} value={inputPrompt} onChange={e => setInputPrompt(e.target.value)} className="min-h-24 resize-y rounded-lg border-slate-300 bg-white text-base leading-6 focus-visible:ring-2 focus-visible:ring-primary sm:min-h-36 sm:leading-7" />
          <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-5"><span className="text-sm font-medium text-slate-700">Task type <span className="font-normal text-slate-500">(optional)</span></span><select aria-label="Task type, optional" value={category} onChange={e => setCategory(e.target.value)} className="min-h-10 rounded-md border-0 bg-transparent px-1 text-sm font-semibold text-primary underline decoration-primary/40 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{taskTypes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
          <Button type="submit" disabled={loading} className="mt-3 min-h-12 w-full rounded-lg bg-primary px-6 text-base font-semibold text-primary-foreground hover:bg-primary/90 sm:mt-5 sm:w-auto">{loading ? <><span aria-hidden="true" className="mr-3 h-4 w-4 animate-spin rounded-full border-b-2 border-white motion-reduce:animate-none" />Improving…</> : <><Sparkles aria-hidden="true" className="mr-2 h-5 w-5" />Improve my prompt (Free)</>}</Button>
        </form>
        {!improvedPrompt && <aside aria-label="Prompt example" className="-mt-1 rounded-xl border border-slate-200/80 bg-white/70 px-4 py-3 text-sm leading-6 text-slate-700 lg:hidden">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Example</p>
          <p className="mt-1"><span className="font-medium text-slate-900">Rough idea:</span> Write a sales pitch for a project management app.</p>
          <p className="mt-2"><span className="font-medium text-slate-900">Clearer prompt:</span> Write a 30-second spoken pitch for a project management app for small marketing teams. Lead with the problem of missed deadlines, explain one benefit without inventing product claims, and end with an invitation to book a demo. Use friendly, direct language.</p>
        </aside>}
      </section>

      {improvedPrompt && <section ref={resultRef} aria-labelledby="result-heading" aria-live="polite" className="mb-10 scroll-mt-4 border-t-2 border-primary/30 pt-4 sm:mb-14 sm:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Revised from your draft</p><h2 id="result-heading" className="mt-1 text-xl font-semibold">Your improved prompt</h2></div><Button type="button" onClick={copy} variant="outline" className="min-h-11 rounded-lg border-slate-300">{copied ? <><Check aria-hidden="true" className="mr-2 h-4 w-4" />Copied</> : <><Copy aria-hidden="true" className="mr-2 h-4 w-4" />Copy prompt</>}</Button></div>
        <p className="mt-4 whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-4 text-base leading-7 sm:p-6">{improvedPrompt}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2"><span className="mr-2 text-sm text-slate-700">Did this get closer?</span><Button type="button" variant="outline" disabled={feedback !== null || feedbackPending} onClick={() => sendFeedback(true)} className="min-h-11">Yes</Button><Button type="button" variant="outline" disabled={feedback !== null || feedbackPending} onClick={() => sendFeedback(false)} className="min-h-11">Not quite</Button>{feedback !== null && <span role="status" className="text-sm text-slate-600">Thanks. That helps us improve the rewrite.</span>}</div>
      </section>}
    </main>
  </SiteLayout>;
}

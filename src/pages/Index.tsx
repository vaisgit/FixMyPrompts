import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Copy } from 'lucide-react';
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
const exampleDraft = 'Write a sales pitch for a project management app.';
const exampleRevision = 'Write a 30-second pitch for a project management app. Open with the problem of missed deadlines and close with an invitation to book a demo.';

export default function Index() {
  usePageMetadata({
    title: 'FixMyPrompts: AI Prompt Improvement Tool & Optimizer for Gemini, ChatGPT, Claude, Midjourney & More',
    description: 'Turn a rough idea into a clearer AI prompt for writing, research, problem solving, or image generation. Free to try.',
    path: '/',
  });
  const [inputPrompt, setInputPrompt] = useState('');
  const [category, setCategory] = useState('General');
  const [improvedPrompt, setImprovedPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<boolean | null>(null);
  const [feedbackPending, setFeedbackPending] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (improvedPrompt) resultHeadingRef.current?.focus();
  }, [improvedPrompt]);

  const useExample = () => {
    setInputPrompt(exampleDraft);
    setCategory('General');
    setError('');
    inputRef.current?.focus();
  };

  const improve = async (event: React.FormEvent) => {
    event.preventDefault();
    if (loading || feedbackPending) return;
    if (!inputPrompt.trim()) {
      setError('Enter a draft or try the example.');
      inputRef.current?.focus();
      return;
    }
    setError('');
    setLoading(true);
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
      setCopied(false);
      setImprovedPrompt(data.improvedPrompt);
      setFeedback(null);
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') {
        setError('The request took too long. Please try again.');
      } else {
        setError(cause instanceof Error ? cause.message : 'Please try again in a moment.');
      }
    } finally {
      setLoading(false);
    }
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

  return (
    <SiteLayout>
      <main className="mx-auto w-full max-w-[48rem] flex-1 px-5 pb-8 pt-7 sm:px-8 sm:pb-12 sm:pt-16">
        <div className="mb-6 sm:mb-9">
          <h1 className="text-[2rem] font-semibold leading-[1.08] tracking-[-0.045em] text-[#202820] sm:text-[3.25rem]">
            Improve your AI prompt
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-slate-700 sm:text-base">
            Turn a rough draft into a clearer prompt for ChatGPT, Claude, or Gemini.
          </p>
        </div>

        <form onSubmit={improve}>
          <label htmlFor="prompt-input" className="mb-2 block text-sm font-semibold text-[#202820]">Your draft</label>
          <Textarea
            ref={inputRef}
            id="prompt-input"
            maxLength={8000}
            value={inputPrompt}
            onChange={event => {
              setInputPrompt(event.target.value);
              if (error) setError('');
            }}
            className="min-h-28 resize-y rounded-xl border-[#788578] bg-[#edf1e9] px-4 py-3 text-base leading-6 text-[#202820] ring-offset-[#f8f7f3] focus-visible:ring-primary sm:min-h-36 sm:px-5 sm:py-4"
          />
          <div className="mt-2 flex flex-col gap-1 sm:mt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
            <div className="flex flex-wrap items-center gap-x-2">
              <label htmlFor="task-type" className="text-sm text-slate-700">
                Task type <span className="text-slate-500">(optional)</span>
              </label>
              <select
                id="task-type"
                value={category}
                onChange={event => setCategory(event.target.value)}
                className="min-h-11 max-w-full rounded-md bg-transparent px-1 text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {taskTypes.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </div>
            <Button type="submit" disabled={loading || feedbackPending} className="min-h-12 w-full rounded-[0.625rem] px-5 text-sm font-semibold sm:w-auto">
              {loading ? 'Improving…' : 'Improve my prompt (Free)'}
            </Button>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
        </form>

        {improvedPrompt ? (
          <section aria-labelledby="result-heading" className="mt-6 border-t border-[#c9d1c6] pt-4 sm:mt-8 sm:pt-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <h2 ref={resultHeadingRef} id="result-heading" tabIndex={-1} className="scroll-mt-4 text-lg font-semibold">
                Improved prompt
              </h2>
              <Button type="button" onClick={copy} variant="outline" className="min-h-11 rounded-lg border-[#788578] bg-transparent hover:bg-[#edf1e9] hover:text-[#202820]">
                {copied ? <Check aria-hidden="true" className="mr-2 h-4 w-4" /> : <Copy aria-hidden="true" className="mr-2 h-4 w-4" />}
                {copied ? 'Copied' : 'Copy prompt'}
              </Button>
              <span role="status" className="sr-only">{copied ? 'Prompt copied' : ''}</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words text-base leading-7 text-[#202820]">
              {improvedPrompt}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1 text-sm text-slate-700">
              {feedback === null ? (
                <>
                  <span className="mr-1">Was this useful?</span>
                  <Button type="button" variant="ghost" disabled={loading || feedbackPending} onClick={() => sendFeedback(true)} className="min-h-11">Yes</Button>
                  <Button type="button" variant="ghost" disabled={loading || feedbackPending} onClick={() => sendFeedback(false)} className="min-h-11">Not quite</Button>
                </>
              ) : <p role="status" className="min-h-11 py-3">Thanks for the feedback.</p>}
            </div>
          </section>
        ) : (
          <div className="mt-4 border-t border-[#d3d8ce] sm:mt-6">
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded text-sm font-medium text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                <ChevronDown aria-hidden="true" className="h-4 w-4 group-open:rotate-180" />
                See an example
              </summary>
              <dl className="grid gap-2 pb-1 text-sm leading-6 text-slate-700">
                <div><dt className="font-semibold text-slate-900">Before</dt><dd>{exampleDraft}</dd></div>
                <div><dt className="font-semibold text-slate-900">After</dt><dd>{exampleRevision}</dd></div>
              </dl>
              <button
                type="button"
                disabled={loading || !!inputPrompt.trim()}
                onClick={useExample}
                className="mb-2 min-h-11 rounded text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:hidden"
              >
                Use this draft
              </button>
            </details>
            <TrustIndicator />
          </div>
        )}
      </main>
    </SiteLayout>
  );
}

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import SiteLayout from '@/components/SiteLayout';
import TrustIndicator from '@/components/TrustIndicator';

import { trackPromptEvent } from '@/lib/analytics';
import { promptExamples } from '@/lib/prompt-examples';

const taskTypes = [
  { label: 'General', value: 'General' },
  { label: 'Writing', value: 'Creative Writing' },
  { label: 'Research', value: 'Research' },
  { label: 'Problem solving', value: 'Problem Solving' },
  { label: 'Image generation', value: 'Image Generation' },
];
const defaultDraft = 'Write a one-page explanation of how rainbows form.';
const exampleDraft = 'Write a sales pitch for a scheduling app for independent barbers.';

export default function Index() {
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
    const exampleId = new URLSearchParams(window.location.search).get('example');
    const example = promptExamples.find(item => item.id === exampleId);
    if (example && !inputRef.current?.value) {
      setInputPrompt(example.draft);
      setCategory(example.category);
    }
  }, []);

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
    const hasDraft = inputPrompt.trim().length > 0;
    const originalPrompt = hasDraft ? inputPrompt : defaultDraft;
    if (!hasDraft) setInputPrompt(originalPrompt);
    setError('');
    setLoading(true);
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 45000);
      let response: Response;
      try {
        response = await fetch(`${import.meta.env.VITE_API_BASE_URL ?? ''}/api/rewrite`, { method: 'POST', signal: controller.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ originalPrompt, category }) });
      } finally { window.clearTimeout(timeout); }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || (response.status === 429 ? 'The AI request quota is exhausted. Please try again later.' : response.status >= 500 ? 'The prompt service is having trouble. Please try again shortly.' : 'Please edit the prompt and try again.'));
      if (typeof data.improvedPrompt !== 'string' || !data.improvedPrompt.trim()) throw new Error('The service returned an empty result. Please try again.');
      setCopied(false);
      setImprovedPrompt(data.improvedPrompt);
      setFeedback(null);
      trackPromptEvent('prompt_rewrite_success');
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
    try {
      await navigator.clipboard.writeText(improvedPrompt);
      trackPromptEvent('prompt_copy');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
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
        <div className="mb-3 sm:mb-6">
          <h1 className="text-[2rem] font-semibold leading-[1.08] tracking-[-0.045em] text-[#202820] sm:text-[3.25rem]">
            Improve your AI prompt
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-slate-700 sm:text-base">
            Start with what you want AI to do. Get a clearer prompt you can copy into ChatGPT, Claude, or Gemini.
          </p>
        </div>

        <form onSubmit={improve}>
          <div className="flex min-h-11 items-center justify-between gap-2">
            <label htmlFor="prompt-input" className="text-sm font-semibold text-[#202820]">Your draft</label>
            {!loading && !inputPrompt.trim() && (
              <button
                type="button"
                onClick={useExample}
                className="min-h-11 rounded px-1 text-sm font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Use an example
              </button>
            )}
          </div>
          <Textarea
            ref={inputRef}
            id="prompt-input"
            maxLength={8000}
            value={inputPrompt}
            placeholder={defaultDraft}
            onChange={event => {
              setInputPrompt(event.target.value);
              if (error) setError('');
            }}
            className="min-h-28 resize-y rounded-xl border-[#788578] bg-[#edf1e9] px-4 py-3 text-base leading-6 text-[#202820] placeholder:text-slate-600 ring-offset-[#f8f7f3] focus-visible:ring-primary sm:min-h-36 sm:px-5 sm:py-4"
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
              {loading ? 'Improving…' : (
                <>
                  Improve my prompt (Free)
                  <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4 shrink-0" />
                </>
              )}
            </Button>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
        </form>

        {improvedPrompt ? (
          <section aria-labelledby="result-heading" className="mt-6 sm:mt-8">
            <div className="rounded-xl border border-[#c9d1c6] bg-[#f0f2ec]">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[#c9d1c6] px-3 py-2 sm:px-5">
                <h2 ref={resultHeadingRef} id="result-heading" tabIndex={-1} className="scroll-mt-4 rounded-sm text-base font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                  Improved prompt
                </h2>
                <Button
                  type="button"
                  onClick={copy}
                  variant="outline"
                  className="min-h-11 rounded-lg border-[#788578] bg-transparent px-3 text-primary hover:bg-[#e3e9df] hover:text-primary motion-reduce:transition-none"
                >
                  {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  {copied ? 'Copied' : 'Copy prompt'}
                </Button>
                <span role="status" className="sr-only">{copied ? 'Prompt copied' : ''}</span>
              </div>
              <p className="whitespace-pre-wrap break-words px-4 py-3 text-base leading-7 text-[#202820] sm:px-5 sm:py-4">
                {improvedPrompt}
              </p>
            </div>

            <div role="group" aria-label="Prompt feedback" className="mt-3 flex min-h-11 flex-wrap items-center gap-2 text-sm text-slate-700">
              {feedback === null && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loading || feedbackPending}
                    onClick={() => sendFeedback(true)}
                    className="min-h-11 rounded-lg border-[#788578] bg-transparent px-3 hover:bg-[#edf1e9] hover:text-slate-900 motion-reduce:transition-none"
                  >
                    <ThumbsUp aria-hidden="true" />
                    Helpful
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loading || feedbackPending}
                    onClick={() => sendFeedback(false)}
                    className="min-h-11 rounded-lg border-[#788578] bg-transparent px-3 hover:bg-[#edf1e9] hover:text-slate-900 motion-reduce:transition-none"
                  >
                    <ThumbsDown aria-hidden="true" />
                    Not helpful
                  </Button>
                </>
              )}
              <p role="status" className={feedback === null ? 'sr-only' : undefined}>{feedback !== null ? 'Thanks for the feedback.' : ''}</p>
            </div>
          </section>
        ) : (
          <TrustIndicator />
        )}
      </main>
    </SiteLayout>
  );
}

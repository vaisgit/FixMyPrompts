import { useState, useRef } from 'react';
import { Copy, Sparkles, RotateCcw, Check, ThumbsUp, ThumbsDown, SlidersHorizontal, Timer, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';

const Index = () => {
  const [inputPrompt, setInputPrompt] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('General');
  const [improvedPrompt, setImprovedPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);
  const [feedbackState, setFeedbackState] = useState<{ [promptId: string]: 'liked' | 'disliked' | null }>({});

  const categories = [
    'General',
    'Creative Writing', 
    'Research',
    'Problem Solving',
    'Image Gen'
  ];

  const exampleCards = [
    {
      before: "Write about dogs",
      after: "Write a 500-word informative article about dog breeds, focusing on temperament differences, care requirements, and suitability for different family types. Include specific examples and practical advice for potential dog owners."
    },
    {
      before: "Help me with my business",
      after: "Act as a business consultant and provide a comprehensive analysis of my small e-commerce startup. Include actionable strategies for customer acquisition, revenue optimization, and competitive positioning in the online retail space."
    },
    {
      before: "Make an image of a sunset",
      after: "Create a photorealistic image of a golden hour sunset over a calm ocean, with warm orange and pink hues reflecting on the water, silhouetted palm trees in the foreground, and dramatic clouds in the sky. Shot with a wide-angle lens, high resolution, professional photography style."
    }
  ];

  const handleSubmit = async () => {
    if (!inputPrompt.trim()) {
      toast({ title: "Add a prompt first", description: "Write a rough idea and we’ll make it clearer.", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    setShowResult(false);

    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL ?? '';
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 45000);
      const response = await fetch(`${apiBase}/api/rewrite`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          originalPrompt: inputPrompt,
          category: selectedCategory === 'Image Gen' ? 'Image Generation' : selectedCategory
        })
      }).finally(() => window.clearTimeout(timeout));

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 429) throw new Error('Too many requests. Wait a minute and try again.');
        if (response.status >= 500) throw new Error('The prompt service is having trouble. Please try again shortly.');
        throw new Error(errorData.error || 'We could not use that prompt. Please check it and try again.');
      }

      const data = await response.json();
      setImprovedPrompt(data.improvedPrompt);
      setShowResult(true);
      
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ 
          behavior: 'smooth',
          block: 'start'
        });
      }, 100);

    } catch (error) {
      console.error('Error improving prompt:', error);
      toast({ title: "Couldn’t improve the prompt", description: error instanceof DOMException && error.name === 'AbortError' ? "The request took too long. Please try again." : error instanceof Error ? error.message : "Please try again in a moment.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(improvedPrompt);
      setCopied(true);
      toast({
        title: "Copied to clipboard!",
        description: "Your improved prompt is ready to use."
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Please select and copy manually.",
        variant: "destructive"
      });
    }
  };

  const handleRetry = () => {
    handleSubmit();
  };

  const promptId = improvedPrompt ? btoa(unescape(encodeURIComponent(improvedPrompt))).slice(0, 16) : '';

  const handleFeedback = async (liked: boolean) => {
    if (!promptId || feedbackState[promptId]) return;
    try {
      await fetch('/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promptId, liked }),
      });
      setFeedbackState((prev) => ({ ...prev, [promptId]: liked ? 'liked' : 'disliked' }));
    } catch (e) {
      toast({ title: 'Feedback failed', description: 'Please try again later.', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="w-full px-5 py-5 sm:py-7">
        <div className="mx-auto flex max-w-5xl items-center">
          <img 
            src="/fixmyprompts-logo.png" 
            alt="FixMyPrompts" 
            className="h-10 object-contain"
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-5 pb-16">
        
        {/* Hero Section */}
        <section className="mb-7 max-w-2xl sm:mb-10">
          <p className="mb-3 text-sm font-medium uppercase tracking-[0.12em] text-primary">A clearer starting point</p>
          <h1 className="mb-4 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
            Make your next prompt easier to use.
          </h1>
          <p className="max-w-xl text-base leading-7 text-slate-600 sm:text-lg">Write the rough version. Get a more specific prompt you can copy into the AI tool you already use.</p>
        </section>

        {/* Tool Section */}
        <section className="mb-8 sm:mb-12">
          <div className="max-w-3xl border-y border-slate-200 bg-white py-5 sm:py-7">
            
            {/* Input Area */}
            <div className="mb-4 sm:mb-5">
              <label htmlFor="prompt-input" className="mb-2 block text-sm font-semibold text-slate-800">Your rough prompt</label>
              <Textarea
                id="prompt-input"
                maxLength={8000}
                placeholder="For example: Help me write a short email asking to reschedule a meeting."
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                className="min-h-36 resize-y rounded-lg border-slate-300 bg-white text-base leading-7 placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-primary"
              />
              <p className="mt-2 text-sm text-slate-600">Avoid entering passwords or sensitive personal information.</p>
            </div>

            {/* Category Pills */}
            <div className="mb-5 sm:mb-6">
              <label htmlFor="prompt-category" className="mb-2 block text-sm font-semibold text-slate-800">What are you making?</label>
              <select id="prompt-category" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="h-11 w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                {categories.map((category) => <option key={category} value={category}>{category === 'Image Gen' ? 'Image generation prompt' : category}</option>)}
              </select>
            </div>

            {/* CTA Button */}
            <div className="mb-2">
              <Button
                onClick={handleSubmit}
                disabled={isLoading}
className="min-h-12 w-full rounded-lg bg-primary px-6 text-base font-semibold text-primary-foreground hover:bg-primary/90 sm:w-auto"
              >
                {isLoading ? (
                  <>
                    <span aria-hidden="true" className="mr-3 h-4 w-4 animate-spin rounded-full border-b-2 border-white motion-reduce:animate-none"></span>
                    Improving...
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden="true" className="mr-2 h-5 w-5" />
                    Improve prompt
                  </>
                )}
              </Button>
            </div>

            <p className="mt-4 text-sm text-slate-600">No account needed. Review the result before you use it.</p>
          </div>
        </section>

        {/* Result Section */}
        {showResult && (
          <section ref={resultRef} aria-labelledby="result-heading" className="mb-12 scroll-mt-6 sm:mb-16">
<div className="bg-primary/5 rounded-2xl border border-primary/20 p-4 sm:p-6 md:p-8 shadow-sm">
              <h2 id="result-heading" className="text-lg sm:text-xl font-semibold text-slate-900 mb-4 flex items-center">
<Sparkles className="w-4 h-4 sm:w-5 sm:h-5 mr-2 text-primary" />
                Your improved prompt
              </h2>
<div className="bg-white rounded-xl p-3 sm:p-4 mb-4 border border-primary/30">
                <p className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {improvedPrompt}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-between items-center">
                <div className="flex flex-col sm:flex-row gap-3 justify-center sm:justify-start w-full sm:w-auto">
                  <Button
                    onClick={handleCopy}
                    variant="outline"
className="border-primary/30 hover:bg-primary/10 rounded-lg"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 mr-2 text-green-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>
                  <Button
                    onClick={handleRetry}
                    variant="outline"
                    disabled={isLoading}
                    className="rounded-lg"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Retry
                  </Button>
                </div>
                <div className="flex flex-col items-end gap-1 w-full sm:w-auto">
                  <span className="text-xs text-slate-500 mb-1">How did we do?</span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
className={`rounded-lg flex items-center gap-2 ${feedbackState[promptId] === 'liked' ? 'border-primary bg-primary/10 shadow' : ''}`}
                      onClick={() => handleFeedback(true)}
                      disabled={!!feedbackState[promptId]}
                    >
                      <ThumbsUp className="w-4 h-4" /> I love it
                    </Button>
                    <Button
                      variant="outline"
                      className={`rounded-lg flex items-center gap-2 ${feedbackState[promptId] === 'disliked' ? 'border-red-500 bg-red-50 shadow' : ''}`}
                      onClick={() => handleFeedback(false)}
                      disabled={!!feedbackState[promptId]}
                    >
                      <ThumbsDown className="w-4 h-4" /> Not good
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Examples Section */}
        <section className="mb-12 sm:mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-center text-slate-900 mb-6 sm:mb-8">
            See it in action
          </h2>
          <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
            {exampleCards.map((example, index) => (
              <Card key={index} className="shadow-sm hover:shadow-md transition-shadow duration-300 border-slate-200/60 rounded-xl">
                <CardContent className="p-4 sm:p-6">
                  <div className="mb-4">
                    <Badge variant="destructive" className="mb-2 text-xs rounded-full">BEFORE</Badge>
                    <p className="text-slate-600 text-sm italic">"{example.before}"</p>
                  </div>
                  <div>
<Badge variant="default" className="mb-2 text-xs bg-primary text-primary-foreground rounded-full">AFTER</Badge>
                    <p className="text-slate-800 text-sm font-medium leading-relaxed">
                      {example.after}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Benefits Section */}
        <section className="mb-12 sm:mb-16">
<div className="bg-secondary text-foreground border-0 rounded-2xl p-6 sm:p-8">
            <div className="grid gap-6 sm:gap-8 md:grid-cols-3 text-center">
              <div className="space-y-3">
                <div className="flex justify-center">
<SlidersHorizontal className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold">Structure</h3>
<p className="text-sm sm:text-base text-muted-foreground leading-relaxed">Format your prompt the right way to get high-quality results instantly.</p>
              </div>
              <div className="space-y-3">
                <div className="flex justify-center">
<Timer className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold">Speed</h3>
<p className="text-sm sm:text-base text-muted-foreground leading-relaxed">Skip prompt trial-and-error and get to the answer faster.</p>
              </div>
              <div className="space-y-3">
                <div className="flex justify-center">
<Zap className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold">Efficiency</h3>
<p className="text-sm sm:text-base text-muted-foreground leading-relaxed">Make every token count — get more done without burning through credits.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-8 sm:py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="mb-4">
            <Link to="/privacy-policy" className="text-slate-300 hover:text-white mx-3 sm:mx-4 transition-colors text-sm sm:text-base">Privacy Policy</Link>
            <Link to="/contact" className="text-slate-300 hover:text-white mx-3 sm:mx-4 transition-colors text-sm sm:text-base">Contact</Link>
          </div>
          <p className="text-slate-400 text-xs sm:text-sm">
            © {new Date().getFullYear()} FixMyPrompts
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;

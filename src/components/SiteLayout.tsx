import type { ReactNode } from 'react';

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <div className="flex min-h-[100dvh] flex-col bg-[#f8f7f3] text-slate-900">
    <header className="border-b border-slate-200/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-[68px] sm:px-8">
        <a href="/" aria-label="FixMyPrompts home" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <img src="/fixmyprompts-logo.png" alt="FixMyPrompts" className="h-8 w-auto" />
        </a>
        <nav aria-label="Main" className="flex items-center gap-5">
          <a href="/privacy-policy" className="inline-flex min-h-11 items-center text-sm font-medium text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Privacy</a>
          <a href="/contact" className="inline-flex min-h-11 items-center text-sm font-medium text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Contact</a>
        </nav>
      </div>
    </header>
    {children}
    <footer className="mt-auto border-t border-slate-200 bg-[#f8f7f3]">
      <div className="mx-auto flex min-h-11 max-w-6xl items-center justify-between gap-4 px-4 text-xs text-slate-600 sm:px-8">
        <span>© 2027 FixMyPrompts</span>
        <a href="/how-to-improve-ai-prompts" className="inline-flex min-h-11 items-center rounded underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">Prompting guide</a>
      </div>
    </footer>
  </div>;
}

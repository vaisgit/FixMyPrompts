import { Link } from 'react-router-dom';
import { useEffect, type ReactNode } from 'react';

type PageMetadata = { title: string; description: string; path: string };

export function usePageMetadata({ title, description, path }: PageMetadata) {
  useEffect(() => {
    document.title = title;
    const canonical = `https://fixmyprompts.com${path}`;

    const setMeta = (selector: string, attribute: string, value: string) => {
      let element = document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector);
      if (!element) {
        element = document.createElement(selector.startsWith('link') ? 'link' : 'meta') as HTMLMetaElement | HTMLLinkElement;
        document.head.append(element);
      }
      element.setAttribute(attribute, value);
    };

    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:url"]', 'content', canonical);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
    setMeta('link[rel="canonical"]', 'href', canonical);
  }, [title, description, path]);
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return <div className="flex min-h-[100dvh] flex-col bg-[#f8f7f3] text-slate-900">
    <header className="border-b border-slate-200/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-[68px] sm:px-8">
        <Link to="/" aria-label="FixMyPrompts home" className="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <img src="/fixmyprompts-logo.png" alt="FixMyPrompts" className="h-8 w-auto" />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-5">
          <Link to="/privacy-policy" className="inline-flex min-h-11 items-center text-sm font-medium text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Privacy</Link>
          <Link to="/contact" className="inline-flex min-h-11 items-center text-sm font-medium text-slate-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Contact</Link>
        </nav>
      </div>
    </header>
    {children}
    <footer className="mt-auto border-t border-slate-200 bg-[#f8f7f3]">
      <div className="mx-auto max-w-6xl px-4 py-2 text-xs text-slate-500 sm:px-8">© {new Date().getFullYear()} FixMyPrompts</div>
    </footer>
  </div>;
}

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Privacy Policy | FixMyPrompts</title><meta name="robots" content="index,follow"><style>body{font:16px/1.65 system-ui,sans-serif;color:#17212b;background:#f8f7f3;margin:0}main{max-width:760px;margin:48px auto;padding:0 20px}a{color:#315b54}h1{font-size:clamp(2rem,6vw,3rem);line-height:1.1}section{border-top:1px solid #d5d9d5;padding:20px 0}</style></head><body><main><p><a href="/">FixMyPrompts</a></p><h1>Privacy policy</h1><p>This page explains how FixMyPrompts handles information when you use the prompt tool.</p><section><h2>Prompts you submit</h2><p>To help prevent abuse and investigate service errors, we temporarily store the full prompt you submit. Prompts are automatically deleted within 30 days. We send prompts to Google’s Gemini API to create a revision; Google processes them under the terms that apply to the API project. Please avoid including sensitive personal information.</p></section><section><h2>Feedback and analytics</h2><p>If you choose Yes or Not quite, the service records an aggregate feedback count. The site also loads Google Analytics to understand visits and usage; Google may process device and usage information under its own policies.</p></section><section><h2>Questions</h2><p>For questions, use the <a href="/contact">contact page</a>.</p><p>Updated December 29, 2026</p></section></main></body></html>`;

export default {
  async fetch(request) {
    if (request.method !== 'GET') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
    }

    const url = new URL(request.url);
    if (url.pathname === '/privacy-policy') {
      return new Response(html, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
        },
      });
    }

    if (url.pathname === '/') {
      const upstream = await fetch('https://fixmyprompts.pages.dev/');
      const upstreamHtml = await upstream.text();
      const navigationFix = `<script>document.addEventListener('click',function(event){const link=event.target.closest('a[href="/privacy-policy"]');if(link){event.preventDefault();event.stopImmediatePropagation();window.location.assign(link.href)}},true);</script>`;
      const headers = new Headers(upstream.headers);
      headers.delete('content-length');
      headers.delete('content-encoding');
      headers.delete('etag');
      headers.set('Cache-Control', 'public, max-age=60');
      return new Response(upstreamHtml.replace('</body>', `${navigationFix}</body>`), {
        status: upstream.status,
        headers,
      });
    }

    return new Response('Not found', { status: 404 });
  },
};

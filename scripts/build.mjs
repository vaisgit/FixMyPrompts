import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { build } from 'vite';

const { values } = parseArgs({
  options: {
    outDir: { type: 'string', default: 'dist' },
    mode: { type: 'string', default: 'production' },
  },
});
const outDir = resolve(values.outDir);
const origin = 'https://fixmyprompts.com';

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function pageMetadata(template, page, isNotFound) {
  if (!page.title) return template;
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const canonical = origin + page.path;

  const html = template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*"/g, (_, prefix) => `${prefix}${title}"`)
    .replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*"/g, (_, prefix) => `${prefix}${description}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, (_, prefix) => `${prefix}${canonical}"`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');

  if (isNotFound) {
    return html
      .replace(/<link rel="canonical"[^>]*>/, '')
      .replace(/<meta property="og:url"[^>]*>/, '')
      .replace('content="index,follow"', 'content="noindex,follow"');
  }

  return html.replace(/(<link rel="canonical" href=")[^"]*"/, (_, prefix) => `${prefix}${canonical}"`);
}

await build({ mode: values.mode, build: { outDir, manifest: true } });
const template = await readFile(resolve(outDir, 'index.html'), 'utf8');
const manifest = JSON.parse(await readFile(resolve(outDir, '.vite/manifest.json'), 'utf8'));
const ssrDir = await mkdtemp(resolve('.vite-prerender-'));

try {
  await build({
    publicDir: false,
    mode: values.mode,
    build: {
      ssr: 'src/site-pages.ts',
      outDir: ssrDir,
      rollupOptions: { output: { entryFileNames: 'pages.mjs' } },
    },
  });
  const { pages, notFound } = await import(pathToFileURL(resolve(ssrDir, 'pages.mjs')).href);
  for (const page of [...pages, notFound]) {
    const { default: Page } = await page.load();
    const markup = renderToString(createElement(Page, { path: page.path }));
    const html = pageMetadata(template, page, page === notFound)
      .replace('<div id="root"></div>', () => `<div id="root" data-page="${page.path}">${markup}</div>`);
    const pageChunk = manifest[page.clientEntry];
    const output = page.hydrate && pageChunk
      ? html.replace('</head>', () => `<link rel="modulepreload" href="/${pageChunk.file}">\n</head>`)
      : html
      .replace(/<script type="module"[^>]*><\/script>/g, '')
      .replace(/<link rel="modulepreload"[^>]*>/g, '');
    await writeFile(resolve(outDir, page.file), output);
  }

  const urls = pages.map(page => `  <url><loc>${origin}${page.path}</loc></url>`).join('\n');
  await writeFile(resolve(outDir, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);

  // Worker source lives under public/ for historical reasons and is deployed by Wrangler.
  // Exclude it from Pages output without moving or changing the Worker entrypoint.
  await rm(resolve(outDir, 'api'), { recursive: true, force: true });
  await rm(resolve(outDir, '.vite'), { recursive: true, force: true });
} finally {
  await rm(ssrDir, { recursive: true, force: true });
}

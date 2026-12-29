# SEO and production migration plan

## Current position

This is a hosting and application release, not a domain move, as long as production remains on `https://fixmyprompts.com` and the existing paths stay unchanged. The current production Pages project is an ad-hoc upload last deployed in October 2025. `fixmyprompts-staging` is connected to this GitHub branch. Pushing the branch does not replace the production Pages project.

The production homepage currently uses the title:

> FixMyPrompts: AI Prompt Improvement Tool & Optimizer for Gemini, ChatGPT, DALLE, Midjourney, Claude, and More

The staging source now keeps the established “AI Prompt Improvement Tool & Optimizer” phrase and current product names while dropping the old DALL·E reference. It keeps the root canonical, social card URL, Google Analytics measurement ID, sitemap, and robots file. The old production HTML has a very long `meta keywords` list and a `SearchAction` even though there is no site search. The staging source removes those; meta keywords are not a substitute for useful page content, and the search action does not describe a real feature.

The homepage, privacy, and contact paths remain `/`, `/privacy-policy`, and `/contact`. `/blog` is still a placeholder and is not in the sitemap. Leave it out until it has useful original content.

## SEO work in this release

- Keep production URLs, the social-card asset, and the analytics measurement ID.
- Keep the recognizable title phrase and current tool names during the first release. Do not add “Nano Banana” to the title without Search Console evidence that people search for it and that the image-prompt category genuinely serves that intent.
- Keep a concise page description focused on the actual tool and use cases.
- Add page-specific title, description, and canonical updates for the homepage, privacy, and contact routes. Because this is a single-page app, these updates happen after JavaScript runs. Before production, check the raw HTML/social preview for each route; if social crawlers need route-specific previews, add static route HTML or a small edge-rendered metadata response.
- Keep the current Organization and WebSite markup only while its company details remain accurate. Do not add review/rating markup or other rich-result markup without visible, verifiable data.
- Use the real example and visible before/after copy as product content. The product owner confirmed the current figures as `1M+ prompts improved` and users from `50+ countries`; keep the analytics/source report available to substantiate them.

Google’s current guidance says title links are generated from several page signals, not just the `<title>`, and changes can take days or weeks to be recrawled. It also recommends accurate, concise titles. [Title link guidance](https://developers.google.com/search/docs/appearance/title-link)

For Google AI search features, keep following ordinary technical SEO and publish genuinely useful, original examples. Google does not require special AI markup or an `llms.txt` file. [AI features guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

## Migration sequence

1. **Record a baseline.** Export up to 16 months of Search Console page/query/country clicks, impressions, CTR, and average position. Export GA4 organic landing-page sessions and conversions for the same period. Mark the last 28 days and compare with the same period a year earlier. This review did not have access to those reports, so it cannot estimate a percentage traffic change.
2. **Finish staging checks.** Check home, contact, privacy, mobile view, metadata, canonical URLs, sitemap, analytics, improve requests, and feedback. Staging feedback and prompt-audit resources are separate. The dedicated `fixmyprompts-staging-api` Worker now has a separate Gemini key, KV, D1 audit table, and durable rate limiter. Staging Pages must build with `VITE_API_BASE_URL=https://fixmyprompts-staging-api.s-vaisakhan.workers.dev` before end-to-end prompt checks.
3. **Deploy the compatible production Worker.** After the final release approval, deploy `wrangler.toml` to the existing `fixmyprompts` Worker so the updated prompt rules, prompt audit writes, and durable rate limiter are live. Preserve the existing Gemini secret and D1/KV bindings; the config names the four current API routes explicitly. Confirm the Worker deployment and API smoke test before changing Pages.
4. **Prepare the production Pages project.** Connect the existing `fixmyprompts` Pages project to GitHub or configure a controlled project cutover. Do not point production at the default `main` until its source matches the deployed application and Worker contract. Keep the old Pages deployment available for rollback.
5. **Promote with the same domain and paths.** Do not change DNS or invent new public paths for this release. Verify the custom domain serves the intended GitHub build and that `/`, `/privacy-policy`, and `/contact` return successfully. Remove the `fixmyprompts-policy` Worker routes for `/` and `/privacy-policy*` after the Pages build is ready to serve those paths. If a URL must change, make a one-to-one permanent redirect, update internal links and sitemap entries, and keep unrelated URLs out of homepage redirects. [Hosting changes without URL changes](https://developers.google.com/search/docs/crawling-indexing/site-move-no-url-changes) · [Moves with URL changes](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)
6. **Check Search Console after cutover.** Inspect the homepage and important URLs, submit the sitemap, and monitor indexing, crawl errors, clicks, impressions, CTR, and organic landing-page sessions daily for the first week, then weekly for at least a month. Keep rollback ready if the site or API is broken; expect search recrawling to take time, not a guaranteed zero-fluctuation outcome.

Google recommends consistent canonical signals and sitemap URLs. A sitemap helps discovery; it does not force indexing or rankings. [Canonical guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) · [Sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Release blockers and risks

- The production Worker is separate from Pages and is not connected to GitHub. Prompt-audit code is committed, but production logging still needs a safe Worker deployment that preserves the write-only Gemini secret.
- The previous staging Pages deployment was built with the production API URL. The Pages project build setting is now changed to the isolated staging Worker; wait for and verify the next GitHub-backed deployment before using prompt submission from the preview.
- The production privacy notice and root navigation are currently intercepted by the separate `fixmyprompts-policy` Worker. Once the new Pages build is serving the production hostname, remove that Worker’s `/` and `/privacy-policy*` routes so the React pages and shared layout serve those URLs directly. Verify the homepage, privacy, and contact routes immediately after that route change.
- Search Console and GA4 traffic history were not available in this review. Keep established title terms until query data shows which product names have no meaningful baseline.
- A deployment to the same domain and URL paths avoids the main URL migration risks, but a substantial copy/layout change can still change search relevance and click-through. There is no responsible way to promise that organic sessions will not fluctuate.
- Keep all routes indexable only on production. The Cloudflare Access staging host currently returns an access screen to unauthenticated requests; confirm it stays protected and does not enter the production sitemap.

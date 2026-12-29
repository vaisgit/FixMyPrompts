# Prompt audit storage

Valid requests to `/improve`, `/api/rewrite`, and `/api/evaluate` are written to the private Cloudflare D1 database `fixmyprompts_prompt_audit`. Prompts are stored outside Worker invocation logs so they can be queried without placing prompt text in the general observability stream.

Each row includes the full submitted prompt, request time and route, task category, response status, prompt length, user-agent, origin, referrer, Cloudflare's verified-bot category when available, and an HMAC of the connecting IP. The HMAC key is a Worker secret named `PROMPT_AUDIT_HMAC_KEY`; raw IP addresses are not stored in this table. A scheduled hourly job deletes rows older than 30 days.

In Cloudflare, open **Storage & databases → D1 → `fixmyprompts_prompt_audit` → D1 Studio**. To inspect recent requests:

```sql
SELECT created_at, route, category, prompt_text, prompt_length,
       response_status, client_ip_hash, verified_bot_category, user_agent
FROM prompt_submissions
ORDER BY created_at DESC
LIMIT 100;
```

To find repeated request patterns without opening prompt text:

```sql
SELECT client_ip_hash, user_agent, verified_bot_category,
       COUNT(*) AS requests,
       MIN(created_at) AS first_seen,
       MAX(created_at) AS last_seen
FROM prompt_submissions
WHERE created_at >= datetime('now', '-24 hours')
GROUP BY client_ip_hash, user_agent, verified_bot_category
ORDER BY requests DESC
LIMIT 100;
```

This is an abuse investigation signal, not proof that a visitor is a bot. IP hashes can group traffic from shared networks and can change when the HMAC key is rotated.

## Staging feedback

Staging thumbs-up/down feedback uses the separate Worker `fixmyprompts-staging-feedback` and D1 database `fixmyprompts_staging_feedback`. It stores only aggregate `likes` and `dislikes`; it does not write to the production Durable Object. The Pages project has `VITE_FEEDBACK_API_URL` set for both its production and preview build environments.

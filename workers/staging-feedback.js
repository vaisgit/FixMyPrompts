function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function isAllowedOrigin(origin) {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    return url.protocol === 'https:' && (
      url.hostname === 'fixmyprompts-staging.pages.dev' ||
      url.hostname.endsWith('.fixmyprompts-staging.pages.dev')
    );
  } catch {
    return false;
  }
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders(origin),
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!isAllowedOrigin(origin)) {
      return new Response('Forbidden', { status: 403, headers: { 'Cache-Control': 'no-store' } });
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (new URL(request.url).pathname !== '/feedback') {
      return json({ error: 'Not found' }, 404, origin);
    }

    if (request.method === 'GET') {
      const row = await env.STAGING_FEEDBACK_DB.prepare(
        'SELECT likes, dislikes FROM feedback_counts WHERE id = 1',
      ).first();
      const total = row.likes + row.dislikes;
      return json({ percent: total ? Math.round((row.likes / total) * 100) : 0, total }, 200, origin);
    }

    if (request.method !== 'POST') {
      return json({ error: 'Method not allowed' }, 405, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON' }, 400, origin);
    }
    if (typeof body.liked !== 'boolean') {
      return json({ error: 'liked must be a boolean' }, 400, origin);
    }

    await env.STAGING_FEEDBACK_DB.prepare(
      'UPDATE feedback_counts SET likes = likes + ?, dislikes = dislikes + ? WHERE id = 1',
    ).bind(body.liked ? 1 : 0, body.liked ? 0 : 1).run();

    return json({ success: true }, 200, origin);
  },
};

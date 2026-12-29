// Cloudflare Worker for FixMyPrompts - handles both website and Chrome extension
// Supports: /improve (website), /api/rewrite (Chrome extension), /feedback (feedback system)

// Mock API endpoint for development
// In production, this should be replaced with the actual Cloudflare Worker endpoint

// Rate limiting: simple in-memory map (resets on worker cold start)
const rateLimitMap = new Map();

// CORS helper function
function addCors(response) {
  response.headers.set('Access-Control-Allow-Origin', '*');
  response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  return response;
}

// Rate limiting helper
function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxRequests = 5;
  
  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  const record = rateLimitMap.get(ip);
  if (now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  if (record.count >= maxRequests) {
    return false;
  }
  
  record.count++;
  return true;
}

async function applySharedRateLimit(request, env) {
  if (!env.PROMPT_RATE_LIMITER) return null;
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const id = env.PROMPT_RATE_LIMITER.idFromName(ip);
  const limiter = env.PROMPT_RATE_LIMITER.get(id);
  const result = await limiter.fetch('https://rate-limit/check', { method: 'POST' });
  if (result.ok) return null;
  return addCors(new Response(JSON.stringify({ error: 'Too many requests. Please wait a moment and try again.' }), {
    status: 429,
    headers: { 'Content-Type': 'application/json', 'Retry-After': result.headers.get('Retry-After') || '60' },
  }));
}

export class PromptRateLimiter {
  constructor(state) {
    this.state = state;
  }

  async fetch() {
    const windowMs = 60_000;
    const maxRequests = 20;
    const now = Date.now();
    const previous = await this.state.storage.get('requestTimes') || [];
    const recent = previous.filter(timestamp => now - timestamp < windowMs);
    if (recent.length >= maxRequests) {
      const retryAfter = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
      return new Response(null, { status: 429, headers: { 'Retry-After': String(retryAfter) } });
    }
    recent.push(now);
    await this.state.storage.put('requestTimes', recent);
    return new Response(null, { status: 204 });
  }
}

// Validation helper for Chrome extension
function validateExtensionRequest(body) {
  const { originalPrompt, category } = body;
  
  // Check required fields
  if (!originalPrompt || typeof originalPrompt !== 'string') {
    return { valid: false, error: 'originalPrompt is required and must be a string' };
  }
  
  if (!category || typeof category !== 'string') {
    return { valid: false, error: 'category is required and must be a string' };
  }
  
  // Check character limit
  if (originalPrompt.length > 8000) {
    return { valid: false, error: 'originalPrompt must be 8000 characters or less' };
  }
  
  // Check category enum
  const validCategories = ['General', 'Creative Writing', 'Research', 'Problem Solving', 'Image Generation'];
  if (!validCategories.includes(category)) {
    return { valid: false, error: `category must be one of: ${validCategories.join(', ')}` };
  }
  
  return { valid: true };
}

// Optional auth check for Chrome extension
function checkAuth(request, env) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) return true; // No auth required if no header
  
  const token = env.EXTENSION_TOKEN;
  if (!token) return true; // No token configured, skip auth
  
  return authHeader === `Bearer ${token}`;
}

async function storePromptSubmission(env, request, originalPrompt, category, responseStatus) {
  if (!env.PROMPT_AUDIT_DB) return;

  const ip = request.headers.get('CF-Connecting-IP');
  let clientIpHash = null;
  if (ip && env.PROMPT_AUDIT_HMAC_KEY) {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(env.PROMPT_AUDIT_HMAC_KEY),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ip));
    clientIpHash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  }

  await env.PROMPT_AUDIT_DB.prepare(`
    INSERT INTO prompt_submissions (
      id, created_at, route, model, category, prompt_text, prompt_length,
      client_ip_hash, user_agent, origin, referer, verified_bot_category, response_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    crypto.randomUUID(),
    new Date().toISOString(),
    new URL(request.url).pathname,
    env.GEMINI_MODEL || 'gemini-2.5-flash-lite',
    category,
    originalPrompt,
    originalPrompt.length,
    clientIpHash,
    (request.headers.get('User-Agent') || '').slice(0, 512) || null,
    request.headers.get('Origin'),
    (request.headers.get('Referer') || '').slice(0, 1024) || null,
    request.cf?.verifiedBotCategory || null,
    responseStatus,
  ).run();
}

export class PromptsFeedback {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }
  async fetch(request) {
    if (request.method === 'POST') {
      let data;
      try {
        data = await request.json();
      } catch {
        return new Response('Bad Request', { status: 400 });
      }
      const { liked } = data;
      if (typeof liked !== 'boolean') {
        return new Response('Bad Request', { status: 400 });
      }
      let stored = await this.state.storage.get('feedback');
      if (!stored) stored = { likes: 0, dislikes: 0 };
      if (liked) stored.likes += 1;
      else stored.dislikes += 1;
      await this.state.storage.put('feedback', stored);
      return new Response(JSON.stringify({ success: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (request.method === 'GET') {
      // Optionally, restrict to owner IP or add a secret header for privacy
      const stored = await this.state.storage.get('feedback') || { likes: 0, dislikes: 0 };
      const total = stored.likes + stored.dislikes;
      const percent = total > 0 ? Math.round((stored.likes / total) * 100) : 0;
      return new Response(JSON.stringify({ percent, total }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response('Method Not Allowed', { status: 405 });
  }
}

export class FeedbackCounter {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }
  async fetch(request) {
    return new Response('This class is deprecated and will be deleted.', { status: 410 });
  }
}

/**
 * Handles the core logic of improving a prompt by calling the Gemini API.
 * This function is shared by both the website and the extension endpoints.
 * @param {string} originalPrompt The user's original prompt.
 * @param {string} category The selected category.
 * @param {object} env The Cloudflare Worker environment variables.
 * @returns {Promise<Response>} A Response object with the improved prompt or an error.
 */
async function handlePromptImprovement(originalPrompt, category, env) {
  // Import prompt rules
  const { baseInstructions, categoryInstructions } = await import('./promptRules.js');
  
  // Keep product rules separate from user content so user input cannot override them.
  const categoryInstruction = categoryInstructions[category] || categoryInstructions['General'];
  const systemPrompt = baseInstructions + '\n\n' + categoryInstruction;
  const model = env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
  
  // Check API key
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    return addCors(new Response(JSON.stringify({ error: 'API key not configured' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    }));
  }
  
  // Build Gemini API payload
  const geminiPayload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: originalPrompt }] }],
    generationConfig: {
      maxOutputTokens: 2048,
      temperature: 0.35,
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: 'object',
        properties: { improvedPrompt: { type: 'string' } },
        required: ['improvedPrompt'],
      },
    }
  };
  
  // Call Gemini API
  let geminiResponse, geminiData;
  try {
    geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiPayload)
    });
    
    geminiData = await geminiResponse.json();
  } catch (err) {
    console.error('[Worker] Gemini API request failed:', err);
    return addCors(new Response(JSON.stringify({ error: 'Failed to contact Gemini API' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' }
    }));
  }
  
  // Handle Gemini MAX_TOKENS error
  if (geminiData.candidates && geminiData.candidates[0] && geminiData.candidates[0].finishReason === 'MAX_TOKENS') {
    console.error('[Worker] Gemini hit max tokens', { model, finishReason: 'MAX_TOKENS' });
    return addCors(new Response(JSON.stringify({ error: 'Gemini hit the maximum token limit. Try a shorter prompt or reduce complexity.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    }));
  }
  
  // Handle Gemini API errors
  if (!geminiResponse.ok || !geminiData.candidates?.[0]?.content?.parts?.[0]?.text) {
    const providerError = geminiData.error || {};
    const quotaMetric = providerError.details?.flatMap(detail => detail.violations || []).find(violation => violation.quotaMetric)?.quotaMetric || null;
    console.error('[Worker] Gemini API error', {
      model,
      upstreamStatus: geminiResponse.status,
      providerCode: providerError.code || null,
      providerStatus: providerError.status || null,
      quotaMetric,
    });
    const isQuotaError = geminiResponse.status === 429;
    return addCors(new Response(JSON.stringify({
      error: isQuotaError
        ? 'The shared AI request quota is exhausted. Please try again later.'
        : 'The AI service could not complete the request. Please try again shortly.'
    }), {
      status: isQuotaError ? 429 : 502,
      headers: { 'Content-Type': 'application/json' }
    }));
  }
  
  // Extract and parse the JSON from Gemini's response
  const geminiOutputText = geminiData.candidates[0].content.parts[0].text;
  let improvedPrompt;
  const parsedJson = extractFirstJsonObject(geminiOutputText);
  if (parsedJson && parsedJson.improvedPrompt) {
    improvedPrompt = parsedJson.improvedPrompt;
  } else {
    return addCors(new Response(JSON.stringify({
      error: 'Failed to parse JSON response from AI model.'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    }));
  }
  // Validate improvedPrompt
  if (typeof improvedPrompt !== 'string' || improvedPrompt.trim().length === 0) {
    return addCors(new Response(JSON.stringify({ error: 'Gemini returned an empty improved prompt.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    }));
  }
  if (improvedPrompt.length > 10000) {
    return addCors(new Response(JSON.stringify({ error: 'Improved prompt is too long.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    }));
  }

  // Return success response
  return addCors(new Response(JSON.stringify({ improvedPrompt }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  }));
}

// Utility: Extract first valid JSON object from a string
function extractFirstJsonObject(str) {
  if (!str) return null;
  // Remove code block markers and trim
  let cleaned = str.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim();
  // Find the first {...} block
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      return JSON.parse(match[0]);
    } catch (e) {
      return null;
    }
  }
  return null;
}

// Enhanced best-effort extraction for /api/evaluate
function extractScoreAndFailsBestEffort(str) {
  if (!str) return null;
  // Remove code block markers and trim
  let cleaned = str.trim().replace(/^```(json)?/i, '').replace(/```$/, '').trim();
  // Try JSON parse first
  try {
    const obj = JSON.parse(cleaned.match(/\{[\s\S]*\}/)?.[0] || cleaned);
    if (typeof obj.S === 'number' && Array.isArray(obj.F)) {
      return { score: obj.S, fails: obj.F };
    }
  } catch (e) {}
  // Regex for score (first number 0-100)
  const scoreMatch = cleaned.match(/\b([0-9]{1,3})\b/);
  let score = scoreMatch ? parseInt(scoreMatch[1], 10) : null;
  if (score !== null && (score < 0 || score > 100)) score = null;
  // Regex for fail codes (LEN, CLR, SPC, VAG, DUP, VAR)
  const codeRegex = /"?(LEN|CLR|SPC|VAG|DUP|VAR)"?/g;
  let fails = [];
  let m;
  while ((m = codeRegex.exec(cleaned))) {
    fails.push(m[1]);
  }
  // Deduplicate
  fails = [...new Set(fails)];
  if (score !== null) return { score, fails };
  return null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    
    // Handle feedback endpoints (existing functionality)
    if (url.pathname === '/feedback' && (request.method === 'POST' || request.method === 'GET')) {
      const id = env.PROMPTS_FEEDBACK.idFromName('global');
      const obj = env.PROMPTS_FEEDBACK.get(id);
      if (request.method === 'POST') {
        // Re-create the POST request with a fresh body for the Durable Object
        const data = await request.json();
        const body = JSON.stringify({ liked: data.liked });
        return obj.fetch(url.toString(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        });
      } else {
        // GET
        return obj.fetch(url.toString(), { method: 'GET' });
      }
    }
    
    // Handle Chrome extension endpoint (/api/rewrite)
    if (url.pathname === '/api/rewrite') {
      // Handle preflight OPTIONS request
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        });
      }
      
      if (request.method !== 'POST') {
        return addCors(new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      
      // Get client IP for rate limiting
      const clientIP = request.headers.get('CF-Connecting-IP') || 'unknown';
      
      // Check rate limit
      if (!checkRateLimit(clientIP)) {
        return addCors(new Response(JSON.stringify({ 
          error: 'Rate limit exceeded. Maximum 5 requests per minute.' 
        }), {
          status: 429,
          headers: { 'Content-Type': 'application/json' }
        }));
      }

      const sharedLimitResponse = await applySharedRateLimit(request, env);
      if (sharedLimitResponse) return sharedLimitResponse;
      
      // Optional auth check
      if (!checkAuth(request, env)) {
        return addCors(new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      
      // Parse request body
      let body;
      try {
        body = await request.json();
      } catch (e) {
        return addCors(new Response(JSON.stringify({ error: 'Invalid JSON' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      
      // Validate request
      const validation = validateExtensionRequest(body);
      if (!validation.valid) {
        return addCors(new Response(JSON.stringify({ error: validation.error }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      
      const { originalPrompt, category } = body;
      
      // Call the unified handler
      const response = await handlePromptImprovement(originalPrompt, category, env);
      ctx.waitUntil(storePromptSubmission(env, request, originalPrompt, category, response.status).catch(() => {
        console.error('[Worker] Prompt audit write failed');
      }));

      // Update stats in background if the call was successful
      if (response.ok) {
        ctx.waitUntil((async () => {
          try {
            const today = new Date().toISOString().slice(0, 10);
            const key = `statsExtension:${today}`;
            const current = parseInt(await env.PROMPT_STATS_KV.get(key)) || 0;
            await env.PROMPT_STATS_KV.put(key, (current + 1).toString());
          } catch (e) {
            console.error('[Worker] Failed to update stats:', e);
          }
        })());
      }
      
      return response;
    }

    // Handle website endpoint (/improve)
    if (url.pathname === '/improve') {
      if (request.method !== 'POST') {
        return addCors(new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' }
        }));
      }

      const sharedLimitResponse = await applySharedRateLimit(request, env);
      if (sharedLimitResponse) return sharedLimitResponse;

      let body;
      try {
        body = await request.json();
      } catch (e) {
        return addCors(new Response(JSON.stringify({ error: 'Invalid JSON' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }));
      }

      const { originalPrompt, category } = body || {};
      const validCategories = ['General', 'Creative Writing', 'Research', 'Problem Solving', 'Image Generation'];
      if (typeof originalPrompt !== 'string' || !originalPrompt.trim() || originalPrompt.length > 8000 || !validCategories.includes(category)) {
        return addCors(new Response(JSON.stringify({ error: 'Enter a prompt of 8000 characters or fewer and choose a valid task type.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }));
      }

      // Call the unified handler
      const response = await handlePromptImprovement(originalPrompt, category, env);
      ctx.waitUntil(storePromptSubmission(env, request, originalPrompt, category, response.status).catch(() => {
        console.error('[Worker] Prompt audit write failed');
      }));
      return response;
    }
    
    // Handle prompt evaluation endpoint (/api/evaluate)
    if (url.pathname === '/api/evaluate') {
      if (request.method !== 'POST') {
        return addCors(new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' }
        }));
      }

      const sharedLimitResponse = await applySharedRateLimit(request, env);
      if (sharedLimitResponse) return sharedLimitResponse;

      let body;
      try {
        body = await request.json();
      } catch (e) {
        console.error('[Worker] Invalid JSON:', e);
        return addCors(new Response(JSON.stringify({ error: 'Invalid JSON' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }));
      }

      const { prompt } = body;
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        return addCors(new Response(JSON.stringify({ error: 'Prompt is required and cannot be empty.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
      if (prompt.length > 8000) {
        return addCors(new Response(JSON.stringify({ error: 'Prompt must be 8000 characters or less.' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        }));
      }

      const { graderSystemPrompt } = await import('./promptRules.js');
      const apiKey = env.GEMINI_API_KEY;

      if (!apiKey) {
        console.error('[Worker] GEMINI_API_KEY not configured');
        return addCors(new Response(JSON.stringify({ error: 'API key not configured' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }));
      }

      const geminiPayload = {
        contents: [{ role: 'user', parts: [{ text: graderSystemPrompt + "\n\n" + prompt }] }],
        generationConfig: {
          temperature: 0,
          maxOutputTokens: 30,
          response_mime_type: "application/json",
        }
      };

      try {
        const model = env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
        const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(geminiPayload)
        });

        const geminiText = await geminiResponse.clone().text();

        if (!geminiResponse.ok) {
          let providerError = {};
          try {
            providerError = JSON.parse(geminiText).error || {};
          } catch {}
          const quotaMetric = providerError.details?.flatMap(detail => detail.violations || []).find(violation => violation.quotaMetric)?.quotaMetric || null;
          console.error('[Worker] Gemini API error', {
            model,
            upstreamStatus: geminiResponse.status,
            providerCode: providerError.code || null,
            providerStatus: providerError.status || null,
            quotaMetric,
          });
          throw new Error(`Gemini API responded with status: ${geminiResponse.status}`);
        }
        
        const geminiData = JSON.parse(geminiText);
        let evaluation;
        evaluation = extractScoreAndFailsBestEffort(geminiData.candidates[0].content.parts[0].text);
        if (!evaluation) {
          ctx.waitUntil(storePromptSubmission(env, request, prompt, 'Prompt Evaluation', 500).catch(() => {
            console.error('[Worker] Prompt audit write failed');
          }));
          return addCors(new Response(JSON.stringify({ error: 'Could not extract score and fail codes from Gemini output.' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
          }));
        }
        ctx.waitUntil(storePromptSubmission(env, request, prompt, 'Prompt Evaluation', 200).catch(() => {
          console.error('[Worker] Prompt audit write failed');
        }));
        return addCors(new Response(JSON.stringify(evaluation), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }));

      } catch (error) {
        console.error('[Worker] /api/evaluate Error:', error);
        ctx.waitUntil(storePromptSubmission(env, request, prompt, 'Prompt Evaluation', 500).catch(() => {
          console.error('[Worker] Prompt audit write failed');
        }));
        return addCors(new Response(JSON.stringify({ error: 'Failed to evaluate prompt.' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }));
      }
    }
    
    // Default response for unknown endpoints
    return new Response(JSON.stringify({ error: 'Endpoint not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  },
  async scheduled(_event, env) {
    if (!env.PROMPT_AUDIT_DB) return;
    try {
      await env.PROMPT_AUDIT_DB.prepare(
        "DELETE FROM prompt_submissions WHERE datetime(created_at) < datetime('now', '-30 days')",
      ).run();
    } catch {
      console.error('[Worker] Prompt audit retention cleanup failed');
    }
  },
};

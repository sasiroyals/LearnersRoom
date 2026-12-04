/* Learners Room Coach proxy: a Cloudflare Worker that lets learners use the AI Coach without their own API key.
   It forwards the Coach's streaming Messages API requests to Anthropic with YOUR key, which stays in the Worker's
   secrets and never reaches the browser. It only forwards what the Coach sends, and limits each visitor per day.

   Secrets and settings (see README.md in this folder):
     ANTHROPIC_API_KEY   secret, your Anthropic API key
     ALLOWED_ORIGINS     comma-separated origins allowed to call it, e.g. https://sasiroyals.github.io
     DAILY_LIMIT         requests per visitor per day (default 60)
     COACH_KV            a KV namespace binding that holds the per-visitor daily counts */

const API = 'https://api.anthropic.com/v1/messages';
const MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5']);
const MAX_TOKENS = 32000;   // the Coach's largest request (the interview scorecard) asks for 32000
const BETAS = new Set(['server-side-fallback-2026-07-01']);   // the only beta the Coach sends
const MAX_BODY = 600 * 1024; // the Coach's largest request (catalog + long interview) is well under this

function cors(origin){
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type, anthropic-version, anthropic-beta, authorization, x-api-key, anthropic-dangerous-direct-browser-access, x-stainless-arch, x-stainless-lang, x-stainless-os, x-stainless-package-version, x-stainless-retry-count, x-stainless-runtime, x-stainless-runtime-version, x-stainless-timeout, x-stainless-helper-method',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
function fail(status, message, origin){
  return new Response(JSON.stringify({type:'error', error:{type:'proxy_error', message}}), {status, headers:{'content-type':'application/json', ...(origin ? cors(origin) : {})}});
}

export default {
  async fetch(request, env){
    const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(s=> s.trim()).filter(Boolean);
    const origin = request.headers.get('Origin') || '';
    if(!allowed.includes(origin)) return fail(403, 'This proxy only answers the Learners Room site.', null);
    if(request.method === 'OPTIONS') return new Response(null, {status:204, headers:cors(origin)});
    const url = new URL(request.url);
    if(request.method !== 'POST' || url.pathname !== '/v1/messages') return fail(404, 'Only POST /v1/messages is forwarded.', origin);
    if(!env.ANTHROPIC_API_KEY) return fail(500, 'The proxy has no ANTHROPIC_API_KEY secret.', origin);
    if(!env.COACH_KV) return fail(500, 'The proxy has no COACH_KV binding, so it cannot enforce the daily limit.', origin);

    const text = await request.text();
    if(text.length > MAX_BODY) return fail(413, 'The request is too large.', origin);
    let body;
    try{ body = JSON.parse(text); }catch(e){ return fail(400, 'The request body is not JSON.', origin); }
    if(!MODELS.has(body.model)) return fail(400, 'That model is not offered by this proxy.', origin);
    if(body.stream !== true) return fail(400, 'Only streaming requests are forwarded.', origin);
    if(!(body.max_tokens > 0 && body.max_tokens <= MAX_TOKENS)) return fail(400, `max_tokens must be between 1 and ${MAX_TOKENS}.`, origin);
    if(body.tools || body.mcp_servers || body.container) return fail(400, 'Tools are not forwarded by this proxy.', origin);

    /* only the betas the Coach uses are passed on, so the proxy cannot be used to reach other features with your key */
    const beta = String(request.headers.get('anthropic-beta') || '').split(',').map(s=> s.trim()).filter(Boolean);
    if(beta.some(b=> !BETAS.has(b))) return fail(400, 'That beta feature is not offered by this proxy.', origin);

    /* one counter per visitor (by IP) per UTC day */
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    const key = `n:${day}:${ip}`;
    const limit = Number(env.DAILY_LIMIT || 60);
    const used = Number(await env.COACH_KV.get(key) || 0);
    if(used >= limit) return fail(429, `The free Coach allows ${limit} replies a day per visitor. Add your own API key in the Coach settings to keep going today.`, origin);
    await env.COACH_KV.put(key, String(used + 1), {expirationTtl: 60 * 60 * 26});

    /* the visitor's own credentials (the Coach sends a stand-in) are dropped; the request goes out with yours */
    const headers = {'content-type':'application/json', 'authorization':'Bearer ' + env.ANTHROPIC_API_KEY, 'anthropic-version':request.headers.get('anthropic-version') || '2026-10-21'};
    if(beta.length) headers['anthropic-beta'] = beta.join(',');
    const upstream = await fetch(API, {method:'POST', headers, body:text});
    const out = new Headers(cors(origin));
    out.set('content-type', upstream.headers.get('content-type') || 'application/json');
    const rid = upstream.headers.get('request-id'); if(rid) out.set('request-id', rid);
    out.set('x-coach-remaining', String(Math.max(0, limit - used - 1)));
    out.append('Access-Control-Expose-Headers', 'request-id, x-coach-remaining');
    return new Response(upstream.body, {status:upstream.status, headers:out});
  },
};

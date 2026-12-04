# Coach proxy (optional)

The AI Coach works without this: each learner adds their own Anthropic API key in **Coach → settings**, and the key
stays in their browser. Deploy this proxy only if you want learners to use the Coach **free, on your key**. You then
pay for their usage, so it limits each visitor to `DAILY_LIMIT` replies a day.

What it does (`worker.js`):

- answers only `POST /v1/messages`, only from the origins in `ALLOWED_ORIGINS`, only streaming requests, only the
  three models the Coach offers, with `max_tokens` capped at 32000 (the Coach's largest request), no tools and no
  beta features other than the one the Coach uses;
- counts each visitor's requests per UTC day in a KV namespace and refuses past the limit with a clear message;
- forwards the request to Anthropic with your key, which lives in the Worker's secrets and never reaches a browser.

The origin check only stops other web pages from using the proxy inside a visitor's browser: a script outside a
browser can send any `Origin` header. The per-visitor daily limit and the spend limit on your key are what bound
the cost, so keep both.

## Deploy on Cloudflare Workers

You need a Cloudflare account (the free plan is enough to start) and an Anthropic API key from
https://platform.claude.com/settings/keys. Set a monthly spend limit on that key's workspace in the Claude Console.

```bash
cd tools/coach-proxy
npx wrangler login
npx wrangler kv namespace create COACH_KV       # paste the printed id into wrangler.toml
npx wrangler secret put ANTHROPIC_API_KEY        # paste your key when asked
npx wrangler deploy                              # prints https://learnersroom-coach.<you>.workers.dev
```

Edit `ALLOWED_ORIGINS` and `DAILY_LIMIT` in `wrangler.toml` first if needed (the default origin is
`https://sasiroyals.github.io`).

## Switch the site to it

Create `src/config/coach.json` with the Worker's address, then rebuild and commit:

```json
{ "url": "https://learnersroom-coach.<you>.workers.dev" }
```

```bash
python build.py
```

The Coach then works for everyone without a key. A learner who adds their own key in settings uses that key instead
and is not limited. Delete `coach.json` (and rebuild) to switch back.

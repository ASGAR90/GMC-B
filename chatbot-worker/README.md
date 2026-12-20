# Ask the City: chatbot server

The website's "Ask GMC" button (`src/components/askGmc/`) sends questions here. This small Cloudflare Worker adds
the GMC knowledge base (`docs/chatbot/knowledge-base.md`) and streams Claude's answer back. It exists so the
Claude API key stays secret: the key lives only in this Worker's secrets, never in the website's code.

**Until it is deployed and its address is given to the site, the button answers on its own from the site's content** (`src/components/askGmc/localAnswers.ts`: keyword matching, no AI model, nothing sent anywhere).

## What it does

- **Model:** Claude Opus 5.5 at low effort (short, quick answers). If Claude declines a question, the API retries
  it on Anthropic's recommended fallback model (`fallbacks: "default"`).
- **Knowledge:** the whole knowledge base goes in with every question, prompt-cached, so repeat questions cost less.
  Edit `docs/chatbot/knowledge-base.md` and redeploy to change what the bot knows.
- **Limits:** 10 questions a minute per visitor, the last 10 turns of a conversation, 1,000 characters a question,
  answers capped at 4,096 tokens. Only the pages listed in `ALLOWED_ORIGINS` (wrangler.toml) can call it.
- **Privacy:** nothing is stored. Questions go to the Claude API and are not logged here (errors only).

## One-time setup (whoever owns the API billing)

1. **A Claude API key.** Create one in the Claude Console (https://platform.claude.com) for the organisation that
   will pay for it. Don't paste it into chat, code or this repo.
2. **A Cloudflare account** (the free plan is enough).
3. In this folder:

   ```bash
   npm install
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler deploy
   ```

   `secret put` asks for the key and stores it in Cloudflare. `deploy` prints the Worker's address, like
   `https://gmc-ask-the-city.<account>.workers.dev`.
4. **Give the site that address:** set `NEXT_PUBLIC_ASK_GMC_URL=<that address>` for the site's build (in the
   hosting's build settings, or a committed `.env.production`; it is not a secret), then rebuild and deploy the site.

## Try it locally

```bash
echo "ANTHROPIC_API_KEY=<your key>" > .dev.vars   # git-ignored
npm run dev                                       # Worker on http://localhost:8787
```

Then run the site with `NEXT_PUBLIC_ASK_GMC_URL=http://localhost:8787 pnpm dev -p 3220` (port 3220 is in
`ALLOWED_ORIGINS`).

## Changing things

- **The final domain:** add it to `ALLOWED_ORIGINS` in `wrangler.toml` and redeploy.
- **Questions per minute:** `simple = { limit = 10, period = 60 }` in `wrangler.toml`.
- **Cost:** spend is billed per question by the Claude API; check it in the Console's usage page.

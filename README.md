# Sequitur

Follow a rule from one case to the next.

Enter two Supreme Court cases. Sequitur finds the line between them and shows exactly what changed at each step.

## Setup

```bash
npm install
cp .env.local.example .env.local
# Fill in your API keys (both are free, no credit card)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API Keys

### CourtListener (free, no credit card)

1. Go to [courtlistener.com/sign-in](https://www.courtlistener.com/sign-in/)
2. Create a free account
3. Go to your profile → API token
4. Add to `.env.local` as `COURTLISTENER_TOKEN`

Without this token the app still works, but CourtListener's anonymous rate limit throttles aggressively. Authenticated limit is 5,000 queries/hour.

### Groq (free, no credit card)

1. Go to [console.groq.com](https://console.groq.com)
2. Create a free account
3. Create an API key
4. Add to `.env.local` as `GROQ_API_KEY`

Without this key, all synthesis paragraphs fall back to deterministic stubs generated from CourtListener syllabi with a banner explaining the LLM is offline. The line still renders completely.

## Vocabulary

- **Sequitur**: One doctrinal step from a citing case to its precedent or vice versa. The atomic unit.
- **Line**: An ordered sequence of sequiturs from an origin case to a terminus case.
- **Branch**: An alternative line that diverges from the main line at one point.
- **Spine**: The main path through the citation graph.
- The verb is **trace**. The user traces a line of sequiturs between two cases.

## Deploy to Vercel

```bash
vercel --prod
```

Add `COURTLISTENER_TOKEN` and `GROQ_API_KEY` to your Vercel project's environment variables.

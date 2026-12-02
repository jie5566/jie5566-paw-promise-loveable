# Paw Promise

*Love starts today. A promise lasts a lifetime.*

A reflection tool for people in Sweden thinking about adopting a dog. Built for Dogathon 2026, Stockholm.

```bash
npm install
npm run dev
```

See [CLAUDE.md](./CLAUDE.md) for mission, brand rules, architecture and development rules.

## Run it on your own computer

1. Double-click **Start Paw Promise.command** (installs on first run) and open http://localhost:5173.
2. Optional live AI (Google Gemini, free tier): double-click **Set Gemini Key.command**, paste a key from
   https://aistudio.google.com/apikey, then restart. The key is saved only in `.env.local`, which is never committed.

## Deploy (Vercel)

1. Import this GitHub repository at https://vercel.com/new (framework: Vite is detected from `vercel.json`).
2. Project → Settings → Environment Variables: add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`).
3. Deploy. The AI endpoint runs as a serverless function (`api/echo-ai.ts`, logic in `server/echoCore.ts`);
   each visitor gets a limited number of AI requests per hour so the free quota lasts.
   Without a key the app still works: Memory Echo falls back to its scripted conversation.

## Data and permissions

- Dog profiles are summarised from Hundstallet's public pages (see `src/data/dogs.json`); photos are cut-outs of
  Hundstallet's own photos. Confirm permission with Hundstallet before sharing widely.
- Weather: SMHI open data (CC BY 4.0). Facts and figures: see the Sources page in the app.

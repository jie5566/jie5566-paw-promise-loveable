# Paw Promise — App (CLAUDE.md)

Read this before changing anything in this app. The project-level instructions (the parent
folder's CLAUDE.md) and `design system/Paw_Promise_Brand_Update/BRAND_UPDATE.md` still apply.
The founder's **Product & UX Development Brief** (20 Nov 2026) gives creative ownership of IA,
flows, interaction, composition and motion — within the non-negotiables below.

> **Tagline:** Love starts today. A promise lasts a lifetime.
> Dogathon, Stockholm, 2 December 2026 — ~2-minute live demo.

## 1. Product

Paw Promise lets people experience a possible future with a dog **before** a lifelong commitment.
Not a questionnaire, personality test or matching platform. Goal: fewer dogs returned, adoptions
that last. Central question: *how does this experience genuinely improve life for the dog?*

### Non-negotiables

- **The app is not a judge.** It reflects; it never approves, rejects, grades, scores or ranks.
  "Not now" is a responsible outcome. Warm, honest, calm; no guilt, selling or preaching.
- **Facts need sources; dogs are never invented.** Imagined scenarios are labelled as such. Every
  fact has a source (`src/content/facts.ts` → `sources.ts`). Dog details only come from `dogs.json`;
  missing values stay "not documented — ask Hundstallet".
- **Privacy:** no account, no backend. Answers live in this tab's `sessionStorage`; "Start over" deletes.
- **Brand:** Blue Grey `#DCE3E7`, Charcoal `#27313A`, Muted Mustard `#D8B65C` (actions only, never
  body text), White for cards. Lora + DM Sans (provisional). Original SVG logo, never redrawn.
  Illustration colours stay inside the artwork. Buttons ≥ 52px, visible focus, works from 320px,
  `prefers-reduced-motion` respected.

## 2. Experience (what was built)

```
Start screen ─┬─ Explore my future (path A) ──────────────┐
              └─ Meet a dog (path B) → Dog profile ────────┤
                                                           ▼
                          About you (6 one-tap questions, ~20 s)
                                                           ▼
             Memory Echo — research-grounded adaptive conversation
               TODAY · 2026     capture your own words: why a dog?
               2031 · +5 years  scenario module A — echoes what you said today
               2036 · +10 years scenario module B — echoes what you said in 2031
               BACK TO TODAY    your words read back; one thing you'd want in place
                                                           ▼
             My Paw Promise — promising · worth thinking about · preparing · next steps
                              + the user's own promise (ready / prepare / not now)
```

- **Memory Echo** follows the founder's *AI Conversation Framework* and *Voice & Tone Guidelines v1.0*
  (`src/content/echo.ts`). Three layers: **Research** (facts.ts — sourced, never invented),
  **Scenario** (five modules: time & daily commitment, money, life changes, health & ageing,
  behaviour & feelings; `pickModules()` chooses the two most relevant from About you + the dog;
  health goes in 2036), **Conversation** (the future self's lines). Hard rules: every future event is a
  hypothetical ("Imagine it's 2031…"), never a memory or prediction; one question at a time; mostly
  one or two short sentences; no praise loops, guilt or pressure; "I don't know" is accepted; a vague
  answer ("I'll figure it out") gets ONE gentle follow-up asking for something concrete. Session memory
  keeps the person's own words (`echo['<id>.words']`) and quotes them back later and on the promise page.
  Free and rule-based today; the same structure is the spec for a later Claude version.
- **Scene** (`components/scene/SeasonScene.tsx`) rebuilds the marketing "Seasons" diorama live from
  transparent layers, same coordinates as `marketing/Paw_Promise_Motion_V4/make_animation.py`:
  seasons crossfade, autumn leaves fall, winter snow, the companionship pose at the end.
- **Answer modes:** before Memory Echo starts, the person picks **Prata / Skriv / Välj** (speak, write,
  choose) in `components/echo/ModePicker.tsx`; a small switch above the conversation changes it any time
  (remembered for the tab). "Välj" shows answers as tilted paper notes with mustard tape
  (`ChoiceCards`, `.pp-note`/`.pp-tape` in index.css); read-aloud is on by default only in voice mode.
- **Voice conversation (free, no AI service):** future you is read aloud (browser speech synthesis,
  e.g. macOS "Alva" for Swedish) and you answer by voice (browser speech recognition, sv-SE/en-GB)
  or by typing, in your own words. `src/conversation/interpret.ts` maps what you said to a story
  branch using per-question intents (`intents.ts`, sv + en, numbers for the cost guess). If it can't
  tell, future you says so and offers ideas — it never guesses. After the first mic use, it listens
  automatically after each question. Voice works in Chrome, Edge and Safari; Firefox falls back to
  typing. Recognition may run on Google/Apple servers (stated in the UI); Paw Promise stores nothing.
  **Next step (founder decision): add Claude** — implement the `Interpreter` interface via a small
  server endpoint that holds the API key (e.g. Supabase Edge Function), keep the local interpreter as
  fallback. The narrative structure and fact rules stay the same.
- **Natural voice clips:** every pre-recordable future-self line (214 lines, ~14k characters, sv + en, per dog; lines quoting
  the person's own words always use the browser voice) is listed in
  `voice/lines.json` (`npx tsx scripts/export-lines.ts` after any Memory Echo text change). Double-click
  **`Generate Voice.command`** → paste an ElevenLabs API key (used for that run only, never saved) →
  preview voices or generate all (~14,000 characters). Clips land in `public/audio/<lang>/<hash>.mp3`
  plus `public/audio/manifest.json`. At runtime `src/voice/clips.ts` plays a clip when the exact line
  has one, else falls back to the browser voice. No AI call at runtime → works offline at the demo.
- **Labels everywhere:** Imagined scenario · From research · Swedish rules · From Hundstallet's profile ·
  From your answers · Suggestion. All sources on `/sources`.
- **Demo helpers:** "Faster" toggle in Memory Echo; Start over on the promise page.

### Demo path (≈ 2 min)

Start → *Meet a dog* → **Rut** → *Imagine a future with Rut* → About you: *Away most of the day ·
Apartment in the city · Just me · Not yet · Possible, but tight · Changes are likely* → Memory Echo
(answer by voice in your own words — or type; shows Rut's profile notes, the countryside mismatch and the life-change chapter) →
*See my Paw Promise* → choose a promise. Use "Faster" if time is short.

## 3. Architecture

React 19 · TypeScript strict · Vite 7 · Tailwind v4 · React Router 7. No backend, no paid services.

```
src/
  App.tsx                 LocaleProvider → JourneyProvider → RouterProvider
  routes/paths.ts         All paths (/, /dogs, /dogs/:id, /about-you, /memory-echo, /my-promise, /sources)
  state/JourneyProvider   dogId, profile, echo answers, promise (sessionStorage)
  content/
    sources.ts            Source registry (Hundstallet reports, Jordbruksverket, Riksdagen)
    facts.ts              Verified facts, sv + en, each pointing to a source
    lifeSketch.ts         The six "About you" questions
    echo.ts               Memory Echo chapters, branching, pickChange()
    reflection.ts         Builds "My Paw Promise" (no score), items tagged by origin
  data/
    dogs.json             Hundstallet snapshot (from "dog information api/"), unchanged
    dogs.ts               Types, Swedish translations of the paraphrase, labels, helpers
  conversation/           intents.ts (what people may say), interpret.ts (free words → branch; AI seam)
  voice/                  speech.ts (recognition + browser voice), clips.ts (natural clips), useListener.ts
scripts/                  export-lines.ts (all spoken lines), generate-voice.mjs (ElevenLabs/OpenAI → mp3)
voice/lines.json          the spoken script; public/audio/ the generated clips
  components/echo/        Composer (mic, live transcript, type instead, ideas)
  i18n/                   strings.ts (UI copy sv/en), l10n.ts (L type), LocaleProvider (t, tr, f)
  components/scene/       SeasonScene
  components/ui/          ButtonLink/Button, SourceTag, FactCard, Icon (SVG)
  pages/                  Welcome, Dogs, Dog, AboutYou, MemoryEcho, Promise, Sources, NotFound
public/assets/paw-promise/
  brand/logo-original.svg     original logo, byte-identical
  start-screen.webp           founder's start artwork, painted buttons + painted logo copy removed (02d, 15)
  art/*.webp                  web copies of the brand + marketing layers (trimmed to visible area,
                              resized for 2× screens). Originals untouched in the brand folders.
```

### Research used (all in `facts.ts`)

- *Hundlivet i Sverige 2025* (Hundstallet / Mantap, n = 1 011): reasons, cost guesses vs SKK cost,
  rehoming considerations and reasons, insurance, long-term planning.
- *Hundrapporten 2026* (Hundstallet / Sifo, n = 1 010 owners): vet-bill resilience, postponed care.
- Jordbruksverket **SJVFS 2020:8**: daily outdoor walks, six-hour general advice, social contact,
  gradual alone-training. **Förordning 2007:1240**: marking and registration.

## 4. Commands

Double-click **`Start Paw Promise.command`** (installs on first run, then http://localhost:5173), or:

```bash
npm install && npm run dev
npm run typecheck
```

## 5. Working rules

1. Keep the non-negotiables in §1. If something reads like a verdict, rewrite it as reflection.
2. New fact → add to `facts.ts` with a source first. New dog → `dogs.json` + `dogs.ts` translation.
3. All copy in both `sv` and `en` (types enforce matching keys). Swedish needs native review.
4. Never edit files in `logo/` or the brand folders. Export web copies into `public/assets/paw-promise/art/`.
5. Re-check the demo path end to end after every change.

## 6. Log

- **01** Foundation · **02** Brand + Welcome · **02b–d** Start screen iterations → founder's
  artwork with painted buttons removed (founder decision 2026-11-20).
- **15** Welcome artwork: its painted copy of the logo (redrawn by the image generator, not the real mark) was
  removed from `start-screen.webp` (strokes in-painted with paper grain); the original SVG logo is laid on top at the
  same place (`WelcomePage.tsx`, LOGO_SRC), unmodified. The painted title/tagline were also removed and are real text now (Lora + DM Sans, t.meta.appName / t.meta.tagline, so Swedish shows the Swedish tagline).
- **14** Live on Vercel (GitHub `jie5566/paw-promise` → https://paw-promise-omega.vercel.app; `GEMINI_API_KEY` in Vercel env;
  `api/echo-ai.ts` per-visitor limit 40/h). Home-screen icon = original logo on Blue Grey (`public/icons`, manifest).
  iPhone/iPad: Safari's own speech recognition is never started (it crashed the page on tap); speech is recorded as
  16 kHz WAV in the browser and transcribed by Gemini (one-tap consent). Phones: during the conversation the scene
  shrinks to a strip (~1/4 screen, never cropped), tap to enlarge.
- **13** Seasonal artwork delivered (`art-briefs/delivered/`, generated with OpenAI image generation per the briefs; hill
  contours overlap the original ~94–95%): hills-spring, hills-autumn, sun, rain-cloud, blossom-branch, birch-autumn —
  wired into `SeasonScene` (spring/summer/autumn/winter hills, sun on summer and clear days, rain cloud on wet days).
  Mic troubleshooting: technical events only → `app/.logs/client.log` (git-ignored). First finding: Chrome-based browser
  gets `network` from its speech service → message suggests Safari / Google Chrome.
- **12** The real moment. Year and season come from today's date (`TODAY`, `seasonOf()`, Swedish seasons by month);
  future stations move on from the current season. "Today" stations, the ending and My Paw Promise show live
  weather from SMHI's open point forecast (`src/weather/`, SNOW1g v1, CC BY 4.0, no key, called from the browser,
  30-min session cache): rain / sleet / snow / fog / extra cloud as layers on the artwork, moon and stars after dark
  (the artwork is never recoloured). Stockholm by default; "Använd vädret där jag är" asks the browser for location,
  sends rounded coordinates only to SMHI and saves nothing beyond the session.
- **11** Any dog works. Memory Echo route B, the dog pages, mirrors, deep-station choice, My Paw Promise and the
  Hundstallet question list are generated from a dog's profile fields (`content/dogScenes.ts`, `content/dogFit.ts`,
  `textOf()` / `conditionsOf()` / `photoOf()` in `data/dogs.ts`): care_and_behavior → hesitations + first week;
  activities + preferred_home → ordinary year; compatibility → life changes; age + weight → older years;
  housing / experience tags / compatibility / unknowns vs About you → mirrors and questions.
  Greger, Rut and Silver keep their hand-written scenes on top (`?scenes=generic` shows the generated ones).
  With AI on, generated scenes are rewritten from the given profile facts only (task `scene`; checked: starts with
  "Tänk dig"/"Imagine", no new numbers, no question). New dogs may add `narrative.sv` (Swedish text) and
  `media.images[0].url` (photo); without them the English text is shown and the avatar is the dog's initial.
- **10** Memory Echo 2.0 (plan: Claude Doc "Memory Echo 2.0 — 对话方案"). Two conversations in `content/echo.ts`:
  - Route A · Explore my future (no dog): motive (why · the picture · the worry) → first week → first year →
    five years → ten years (Memory Keepsake drop) → optional farewell (can be skipped) → back to today.
  - Route B · Meet a dog: meet (why this dog · what in the profile makes you hesitate) → first week → an ordinary
    year → life changes → older years on the dog's own timeline (Silver: 2031) → back to today. Every station is
    built from the dog's documented Hundstallet facts.
  - Two stations go deep (situation → feeling → value), chosen by `isDeep()` from About you + motive answers.
  - Back to today: own words read back, up to two mirrors (`mirrors()`: two of their statements, or their
    situation and the dog's documented need, side by side — never a verdict), then a promise in their own words.
  - Keepsake now shows "Mitt löfte" (their promise); B also ends with "Dina frågor till Hundstallet"
    (`hundstalletQuestions()`: profile unknowns + hesitations + mirrors they want to talk about), also on My Paw Promise.
  - AI (when on): understands answers, writes future-you's reply, and may rephrase the next feeling/value/mirror
    question to build on the person's words (`next` → `nextQuestion`). Without AI, the same structure runs scripted.
  - Defaults chosen without founder sign-off (change freely): farewell included but skippable; demo dog Rut.
- **09** Founder feedback 2026-11-20:
  - Welcome page is responsive: on wide landscape screens (`wide:` variant, ≥900px) the artwork is a full-height
    poster on the left and a real-text welcome panel with the two entry points sits on the right.
  - Dog photos: round cut-out profiles in `public/assets/dogs/<id>.webp`, made from each dog's main photo on
    hundstallet.se (background removed, cropped; credited "Foto: Hundstallet"). Shown on the dog list, dog page,
    About you, Memory Echo, My Paw Promise and the keepsake (`components/dog/DogAvatar.tsx`).
    ⚠️ Reuse permission from Hundstallet still to be confirmed.
  - Dog-specific scenarios: every module (time, money, life, health, behaviour) has a variant per dog, built only
    from that dog's documented Hundstallet facts (`forDog()` in `content/echo.ts`).
  - Optional live AI (Google Gemini, free tier): `scripts/echo-ai-server.ts` adds `/api/echo-ai` to the Vite
    server; key in `.env.local` (GEMINI_API_KEY, optional GEMINI_MODEL; set with `Set Gemini Key.command`).
    AI only (1) understands free answers and (2) writes future-you's first reply line; facts, fact cards,
    keepsake and flow stay scripted. Off unless the person ticks the consent box (sessionStorage);
    "Live-AI" toggle in the toolbar. Falls back to the script on any error/timeout or without a key.
  - Voice: Premium/Enhanced system voices are preferred automatically; a tip explains how to download one
    on a Mac when only the basic voice exists. (No pre-generated clips exist yet.)
- **08** Memory Keepsake: in 2036 a taped paper card drops in with the user's own "why" from today
  (`MemoryDrop`); after the conversation and on My Paw Promise a 4:5 keepsake card (`KeepsakeCard`)
  shows the why + a future-self message chosen by the user's `wish` answer (`content/keepsake.ts`).
  "Save as image" renders a 1080×1350 PNG in the browser (`renderKeepsake.ts`, auto-fits text);
  "Share" uses the Web Share API where available. Nothing is uploaded. Re-opening Memory Echo no longer
  wipes earlier answers until the first new answer is given.
- **07** Memory Echo rebuilt on the Conversation Framework + Voice & Tone v1.0 (2026→2031→2036→today,
  5 modules, own-words echo, follow-ups, hypotheticals only). Voice script re-exported (214 lines, ~14k chars).
- **06** Answer mode picker (speak / write / choose) + paper-note answer cards.
- **05** Natural voice: pre-generated clips (ElevenLabs), browser voice as fallback.
- **04** Voice conversation: spoken future self, free spoken/typed answers, local interpreter.
- **03 (brief)** Full experience: two paths, About you, Memory Echo with seasons scene and branching,
  My Paw Promise, sources page, sv/en, web-optimised artwork.

## 7. Open decisions

- [ ] Permission from Hundstallet to show the dogs' photos (and data) in the demo
- [ ] Gemini key + model on the demo laptop; check the free-tier quota before 2 Dec

- [ ] Confirm Hundstallet's role and permission to show their dogs; re-check Rut/Greger/Silver
      availability before 2 Dec (dataset says "unverified").
- [ ] Dog photos (permission not confirmed — currently none).
- [ ] Sharing a reflection with Hundstallet (needs consent design).
- [ ] Claude-backed interpreter/replies (API key + server endpoint; local fallback stays).
- [ ] Generate the natural voice (ElevenLabs key) and pick the voice for "future you".
- [ ] Test the microphone on the demo laptop and browser in the actual room (noise!) before 2 Dec.
- [ ] Final typography; native Swedish copy review.

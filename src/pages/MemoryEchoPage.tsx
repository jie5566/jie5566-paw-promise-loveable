import { aiAvailable, askEchoAI, askEchoScene, readAIConsent, writeAIConsent } from '../ai/echoAI';
import { dogFactLines, profileLines } from '../ai/echoContext';
import type { EchoAIRequest } from '../ai/echoAITypes';
import { DogAvatar } from '../components/dog/DogAvatar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { Composer, type AnswerMode } from '../components/echo/Composer';
import { ModePicker, ModeSwitch } from '../components/echo/ModePicker';
import { KeepsakePanel, MemoryDrop } from '../components/keepsake/KeepsakeCards';
import { SeasonScene } from '../components/scene/SeasonScene';
import { ButtonLink } from '../components/ui/ButtonLink';
import { FactCard } from '../components/ui/FactCard';
import { Icon } from '../components/ui/Icon';
import { SourceTag } from '../components/ui/SourceTag';
import { buildStages, dogAgeIn, genericScenes, seasonOf, hundstalletQuestions, TODAY, type Ask, type Beat, type EchoCtx, type Stage, type Step } from '../content/echo';
import { buildKeepsake } from '../content/keepsake';
import { isProfileComplete } from '../content/lifeSketch';
import { interpretLocally } from '../conversation/interpret';
import { getDog } from '../data/dogs';
import { useLocale } from '../i18n/LocaleProvider';
import type { L } from '../i18n/l10n';
import { paths } from '../routes/paths';
import { useJourney } from '../state/JourneyProvider';
import { loadClipManifest, speakLine, stopAllSpeech } from '../voice/clips';
import { canSpeak, getVoiceGender, hasNaturalVoice, setVoiceGender, warmVoices, type VoiceGender } from '../voice/speech';
import { primeAudio, useListener } from '../voice/useListener';
import { useWeather } from '../weather/useWeather';
import type { SceneSpec } from '../content/dogScenes';

type Item =
  | { key: number; type: 'stage'; index: number }
  | { key: number; type: 'beat'; beat: Beat }
  | { key: number; type: 'ask'; ask: Ask }
  | { key: number; type: 'user'; text: string }
  | { key: number; type: 'end' };

type Pending =
  | { type: 'stage'; index: number }
  | { type: 'beat'; beat: Beat }
  | { type: 'ask'; ask: Ask; step: number }
  | { type: 'aiScene'; spec: SceneSpec }
  | { type: 'advance' }
  | { type: 'end' };

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MODE_KEY = 'paw-promise-echo-mode';

export function MemoryEchoPage() {
  const journey = useJourney();
  if (!isProfileComplete(journey.profile)) return <Navigate to={paths.aboutYou} replace />;
  return <EchoConversation />;
}

function EchoConversation() {
  const { t, tr, f, locale, formatDate } = useLocale();
  const { profile, dogId, answerEcho, resetEcho } = useJourney();
  const dog = getDog(dogId);

  /* ---------- Answer mode ---------- */
  const [mode, setModeState] = useState<AnswerMode | null>(() => {
    try {
      const m = sessionStorage.getItem(MODE_KEY);
      return m === 'voice' || m === 'type' || m === 'choose' ? m : null;
    } catch {
      return null;
    }
  });
  const [voiceOn, setVoiceOn] = useState(() => canSpeak() && mode === 'voice');
  const listenerRef = useRef<{ stop: () => void } | null>(null);
  const { weather, locateMe, locating } = useWeather();
  const [voiceGender, setVoiceGenderState] = useState<VoiceGender | null>(getVoiceGender);
  const [naturalVoice, setNaturalVoice] = useState(true);
  useEffect(() => {
    if (!canSpeak()) return;
    const check = () => setNaturalVoice(hasNaturalVoice(locale));
    check();
    window.speechSynthesis.addEventListener?.('voiceschanged', check);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', check);
  }, [locale]);
  const setMode = (m: AnswerMode) => {
    if (mode === null) setVoiceOn(canSpeak() && m === 'voice');
    setModeState(m);
    if (m !== 'voice') listenerRef.current?.stop();
    try {
      sessionStorage.setItem(MODE_KEY, m);
    } catch {
      /* ignore */
    }
  };

  /* ---------- Conversation memory (session memory layer) ---------- */
  const answersRef = useRef<Record<string, string>>({});
  const wordsRef = useRef<Record<string, string>>({});
  const generic = useMemo(genericScenes, []);
  const ctx = useCallback((): EchoCtx => ({ profile, dog, answers: answersRef.current, words: wordsRef.current, generic }), [profile, dog, generic]);
  const stages: Stage[] = useMemo(() => buildStages({ profile, dog, answers: {}, words: {}, generic }), [profile, dog, generic]);

  const [items, setItems] = useState<Item[]>([]);
  const [queue, setQueue] = useState<Pending[]>([]);
  const [activeAsk, setActiveAsk] = useState<{ ask: Ask; step: number } | null>(null);
  /** The current station's steps (built when the station starts, from the answers so far). */
  const stepsRef = useRef<Step[]>([]);
  const [stageIndex, setStageIndex] = useState(0);
  const [typing, setTyping] = useState(false);
  const [fast, setFast] = useState(prefersReducedMotion);
  const [ended, setEnded] = useState(false);
  const [speakingKey, setSpeakingKey] = useState<number | null>(null);
  const [showIdeas, setShowIdeas] = useState(false);
  const keyRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const shownFacts = useRef(new Set<string>());
  const handsFree = useRef(false);
  const freshRun = useRef(true);
  /* ---------- Optional live AI (Gemini via the local server; only with the person's consent) ---------- */
  const [aiServer, setAiServer] = useState(false);
  const [aiConsent, setAiConsentState] = useState(readAIConsent);
  const setAiConsent = (on: boolean) => {
    writeAIConsent(on);
    setAiConsentState(on);
  };
  useEffect(() => {
    void aiAvailable().then(setAiServer);
  }, []);
  const aiOn = aiServer && aiConsent;
  const aiRun = useRef(0);
  const aiOnRef = useRef(false);
  aiOnRef.current = aiOn;
  const sceneInFlight = useRef(false);
  const asked = useRef<Record<string, string>>({});
  const autoListened = useRef<string | null>(null);

  const name = dog?.name;
  const vars = useMemo(
    () => ({ dog: name ?? (locale === 'sv' ? 'hunden' : 'the dog'), Dog: name ?? (locale === 'sv' ? 'Hunden' : 'The dog') }),
    [name, locale],
  );

  const stagePending = useCallback(
    (i: number): Pending[] => {
      const s = stages[i]!;
      const c = ctx();
      stepsRef.current = s.steps(c);
      const first = stepsRef.current[0];
      const spec = s.scene?.(c);
      return [
        { type: 'stage', index: i },
        ...(spec ? [{ type: 'aiScene', spec } as Pending] : []),
        ...s.lead(c).map((beat): Pending => ({ type: 'beat', beat })),
        ...(first ? [{ type: 'ask', ask: first.ask(c), step: 0 } as Pending] : [{ type: 'advance' } as Pending]),
      ];
    },
    [stages, ctx],
  );

  const start = useCallback(() => {
    stopAllSpeech();
    setSpeakingKey(null);
    // Earlier answers stay until the first new answer is given, so visiting this page
    // again (e.g. with the back button) never wipes a finished conversation.
    freshRun.current = true;
    aiRun.current++;
    sceneInFlight.current = false;
    asked.current = {};
    answersRef.current = {};
    wordsRef.current = {};
    shownFacts.current = new Set();
    autoListened.current = null;
    setItems([]);
    setActiveAsk(null);
    setEnded(false);
    setStageIndex(0);
    setQueue(stagePending(0));
  }, [resetEcho, stagePending]);

  useEffect(() => {
    warmVoices();
    void loadClipManifest();
    return () => stopAllSpeech();
  }, []);
  const started = useRef(false);
  useEffect(() => {
    if (mode && !started.current) {
      started.current = true;
      start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  /* ---------- Voice out ---------- */
  const voiceRef = useRef({ voiceOn, fast });
  voiceRef.current = { voiceOn, fast };
  const speakItem = useCallback(
    (key: number, text: L) => {
      if (!voiceRef.current.voiceOn || voiceRef.current.fast) return;
      setSpeakingKey(key);
      void speakLine(tr(text, vars), locale).then(() => setSpeakingKey((k) => (k === key ? null : k)));
    },
    [tr, vars, locale],
  );

  /* ---------- Reveal the queue with a calm rhythm ---------- */
  useEffect(() => {
    if (activeAsk || speakingKey !== null || queue.length === 0) return;
    const [next, ...rest] = queue;
    if (!next) return;

    if (next.type === 'advance') {
      if (stageIndex + 1 < stages.length) {
        setStageIndex(stageIndex + 1);
        setQueue([...rest, ...stagePending(stageIndex + 1)]);
      } else setQueue([...rest, { type: 'end' }]);
      return;
    }
    if (next.type === 'aiScene') {
      // Generated scene (any dog): with AI on, it rewrites the draft line from the profile facts only.
      if (!aiOnRef.current || !dog) {
        setQueue(rest);
        return;
      }
      if (sceneInFlight.current) return;
      sceneInFlight.current = true;
      setTyping(true);
      const run = aiRun.current;
      const spec = next.spec;
      void askEchoScene({
        task: 'scene',
        locale,
        dog: { name: dog.name, facts: dogFactLines(dog, locale) },
        profile: profileLines(profile, locale),
        station: spec.station,
        facts: spec.facts.map((x) => x[locale]),
        draft: spec.draft[locale],
        earlier: Object.entries(wordsRef.current).map(([id, w]) => ({ question: asked.current[id] ?? id, words: w })),
      }).then((text) => {
        sceneInFlight.current = false;
        if (run !== aiRun.current) return;
        setTyping(false);
        setQueue((q) => {
          const [head, ...tail] = q;
          if (head?.type !== 'aiScene') return q;
          if (!text) return tail;
          const i = tail.findIndex((x) => x.type === 'beat' && x.beat.kind === 'say' && x.beat.text.sv === spec.draft.sv);
          if (i < 0) return tail;
          const copy = [...tail];
          copy[i] = { type: 'beat', beat: { kind: 'say', text: { sv: text, en: text }, dynamic: true } };
          return copy;
        });
      });
      return;
    }
    if (next.type === 'beat' && next.beat.kind === 'fact' && shownFacts.current.has(next.beat.id)) {
      setQueue(rest);
      return;
    }

    const spoken = next.type === 'ask' ? next.ask.prompt : next.type === 'beat' && next.beat.kind === 'say' ? next.beat.text : null;
    const delay = fast ? 140 : next.type === 'stage' ? 900 : spoken ? 600 + Math.min(1300, spoken[locale].length * 12) : 700;
    if (spoken && !fast) setTyping(true);

    const timer = window.setTimeout(() => {
      setTyping(false);
      setQueue(rest);
      const key = ++keyRef.current;
      if (next.type === 'stage') setItems((p) => [...p, { key, type: 'stage', index: next.index }]);
      else if (next.type === 'beat') {
        if (next.beat.kind === 'fact') shownFacts.current.add(next.beat.id);
        setItems((p) => [...p, { key, type: 'beat', beat: next.beat }]);
        if (next.beat.kind === 'say') speakItem(key, next.beat.text);
      } else if (next.type === 'ask') {
        setItems((p) => [...p, { key, type: 'ask', ask: next.ask }]);
        setShowIdeas(false);
        speakItem(key, next.ask.prompt);
        setActiveAsk({ ask: next.ask, step: next.step });
      } else if (next.type === 'end') {
        setItems((p) => [...p, { key, type: 'end' }]);
        setEnded(true);
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [queue, activeAsk, speakingKey, stageIndex, stages, stagePending, fast, locale, speakItem]);

  /* ---------- Answers ---------- */
  const buildAIRequest = (ask: Ask, layer: string, next: Ask | null, words: string, tapped: boolean): EchoAIRequest => {
    const st = stages[stageIndex]!;
    const scenario = st
      .lead(ctx())
      .flatMap((b) => (b.kind === 'say' || b.kind === 'dog' ? [tr(b.text, vars)] : []));
    return {
      locale,
      dog: dog ? { name: dog.name, facts: dogFactLines(dog, locale) } : undefined,
      profile: profileLines(profile, locale),
      stage: { year: st.year, slot: tr(st.chapter), topic: tr(st.title, vars), scenario },
      question: tr(ask.prompt, vars),
      options: ask.options.map((o) => ({ id: o.id, label: tr(o.label, vars) })),
      layer,
      next: next ? { layer: next.layer ?? 'situation', question: tr(next.prompt, vars) } : undefined,
      tapped,
      words,
      earlier: Object.entries(wordsRef.current).map(([id, w]) => ({ question: asked.current[id] ?? id, words: w })),
    };
  };

  /** AI writes future-you's first line; sourced fact cards and memory beats stay as scripted. */
  const withAILine = (beats: Beat[], line: string): Beat[] => {
    const ai: Beat = { kind: 'say', text: { sv: line, en: line }, dynamic: true };
    const i = beats.findIndex((b) => b.kind === 'say');
    return i === -1 ? [ai, ...beats] : [...beats.slice(0, i), ai, ...beats.slice(i + 1)];
  };

  const answer = (localOption: string, words: string, tapped = false) => {
    if (!activeAsk) return;
    listenerRef.current?.stop();
    stopAllSpeech();
    setSpeakingKey(null);
    setShowIdeas(false);
    const { ask, step } = activeAsk;
    if (freshRun.current) {
      freshRun.current = false;
      resetEcho();
    }
    setItems((p) => [...p, { key: ++keyRef.current, type: 'user', text: words }]);
    setActiveAsk(null);
    const steps = stepsRef.current;
    const current = steps[step];

    const finish = (optionId: string, aiLine?: string, nextQuestion?: string) => {
      answersRef.current = { ...answersRef.current, [ask.id]: optionId };
      wordsRef.current = { ...wordsRef.current, [ask.id]: words };
      answerEcho(ask.id, optionId);
      answerEcho(`${ask.id}.words`, words);
      const c = ctx();
      let beats = current?.reply?.(c, optionId) ?? [];
      if (aiLine) beats = withAILine(beats, aiLine);
      const next: Pending[] = beats.map((beat) => ({ type: 'beat', beat }));
      const skip = current?.layer === 'gate' && optionId === 'skip';
      const following = !skip ? steps[step + 1] : undefined;
      if (following) {
        let nextAsk = following.ask(c);
        if (nextQuestion) nextAsk = { ...nextAsk, prompt: { sv: nextQuestion, en: nextQuestion } };
        next.push({ type: 'ask', ask: nextAsk, step: step + 1 });
      } else next.push({ type: 'advance' });
      setQueue((q) => [...q, ...next]);
    };

    if (!aiOn) return finish(localOption);
    const run = ++aiRun.current;
    setTyping(true);
    // The next question, so AI can build it on these words (feeling, value and mirror layers only).
    const following = steps[step + 1];
    const peek = following && ['feeling', 'value', 'mirror'].includes(following.layer) ? following.ask(ctx()) : null;
    void askEchoAI(buildAIRequest(ask, current?.layer ?? 'situation', peek, words, tapped)).then((res) => {
      if (run !== aiRun.current) return;
      setTyping(false);
      const valid = new Set([...ask.options.map((o) => o.id), 'vague', 'unsure', 'other']);
      // A tapped card is certain; for free words, AI understanding wins over keyword matching.
      const choice = !tapped && res && valid.has(res.choice) ? res.choice : localOption;
      finish(choice, res?.reply, peek ? res?.nextQuestion : undefined);
    });
  };

  /** Free words (spoken or typed) → understood answer; anything unrecognised is kept as "other". */
  const handleWords = (alternatives: string[]) => {
    if (!activeAsk) return;
    const words = alternatives[0]?.trim() ?? '';
    if (!words) return;
    const labels = Object.fromEntries(activeAsk.ask.options.map((o) => [o.id, tr(o.label, vars)]));
    const result = interpretLocally(activeAsk.ask, alternatives, labels);
    answer(result.optionId ?? 'other', words);
  };
  const handleRef = useRef(handleWords);
  handleRef.current = handleWords;
  // With live AI on, Gemini can also write down speech when the browser's own recognition can't.
  const listener = useListener(locale, (alts) => handleRef.current(alts), { cloud: aiOn });
  listenerRef.current = listener;

  // New content is read from the top: when future-you starts a new turn (after the person's answer),
  // its first line is scrolled to the top of the screen once, and the page doesn't follow further —
  // the person reads on at their own pace ("Läs vidare" shows when there is more below).
  const logRef = useRef<HTMLOListElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const anchoredKey = useRef<number | null>(null);
  /** Room for the sticky date pill on phones (measured), else a small margin. */
  const anchorOffset = () => {
    const pill = document.querySelector<HTMLElement>('.pp-date-pill');
    const h = pill && pill.offsetParent ? pill.getBoundingClientRect().height : 0;
    return h ? h + 8 + 12 : 24;
  };
  /** Blank room under the conversation, just enough for the current turn's first line to reach the top. */
  const fitSpacer = useCallback(() => {
    const sp = spacerRef.current;
    const key = anchoredKey.current;
    if (!sp) return;
    const el = key === null ? null : logRef.current?.querySelector<HTMLElement>(`[data-key="${key}"]`);
    if (!el) {
      sp.style.height = '0px';
      return;
    }
    const below = sp.getBoundingClientRect().top - el.getBoundingClientRect().top; // anchor → end of content
    sp.style.height = `${Math.max(0, Math.round(window.innerHeight - anchorOffset() - below))}px`;
  }, []);
  useEffect(() => {
    let lastUser = -1;
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i]!.type === 'user') {
        lastUser = i;
        break;
      }
    }
    // The very first turn starts right under the toolbar: no jump.
    const first = lastUser < 0 ? undefined : items[lastUser + 1];
    if (!first || anchoredKey.current === first.key) {
      fitSpacer();
      return;
    }
    anchoredKey.current = first.key;
    fitSpacer();
    const el = logRef.current?.querySelector<HTMLElement>(`[data-key="${first.key}"]`);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - anchorOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [items, typing, activeAsk, fitSpacer]);
  useEffect(() => {
    window.addEventListener('resize', fitSpacer);
    return () => window.removeEventListener('resize', fitSpacer);
  }, [fitSpacer]);
  // On phones the answer box is docked at the bottom; "Keep reading" floats just above it.
  const [dockH, setDockH] = useState(0);
  useEffect(() => {
    const dock = document.querySelector<HTMLElement>('.pp-dock');
    if (!dock || getComputedStyle(dock).position !== 'sticky') return setDockH(0);
    const ro = new ResizeObserver(() => setDockH(dock.offsetHeight));
    ro.observe(dock);
    return () => ro.disconnect();
  }, [activeAsk, speakingKey, typing, mode]);
  // Is there more below the screen? (the end marker sits after the answer box)
  const [moreBelow, setMoreBelow] = useState(false);
  useEffect(() => {
    const el = endRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setMoreBelow(!e!.isIntersecting), { rootMargin: '0px 0px -8px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [mode]);
  useEffect(() => {
    if (mode !== 'voice' || !activeAsk || speakingKey !== null || !handsFree.current) return;
    if (autoListened.current === activeAsk.ask.id || listener.state !== 'idle') return;
    autoListened.current = activeAsk.ask.id;
    listener.start();
  }, [mode, activeAsk, speakingKey, listener]);
  useEffect(() => {
    if (listener.state === 'listening') {
      handsFree.current = true;
      stopAllSpeech();
    }
  }, [listener.state]);

  /* ---------- Labels ---------- */
  const stage = stages[stageIndex]!;
  const season = ended ? seasonOf() : stage.season;
  // Today's stations show the real moment: today's weather where the person is.
  const isToday = ended || !stage.imagined;
  const slotLabel = (s: Stage) => tr(s.chapter);
  const sceneCaption = isToday ? [formatDate(new Date()), weather ? cap(tr(weather.description)) : null].filter(Boolean).join(' · ') : String(stage.year);
  /** Phones: the scene becomes the conversation's faded background once an answer mode is chosen. */
  const bg = Boolean(mode);
  const ageLine = (s: Stage) => {
    if (s.year <= TODAY + 1) return null;
    const age = dogAgeIn(dog, s.year);
    return age !== null && name ? f(t.echo.dogAge, { name, age }) : null;
  };

  return (
    <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-10 lg:px-page">
      {/* Scene */}
      {/* Phones, once the conversation starts: the whole scene sits behind the conversation as a faded,
          full-width background (never cropped; the page colour continues above and below it). */}
      <div
        className={`sticky top-0 z-20 bg-blue-grey lg:z-0 lg:h-[calc(100svh-5rem)] lg:bg-transparent lg:pt-4 ${
          bg ? 'max-lg:pointer-events-none max-lg:fixed max-lg:inset-0 max-lg:z-0 max-lg:bg-transparent' : ''
        }`}
      >
        <div className="flex h-full flex-col justify-center">
          <div
            className={`mx-auto w-full max-w-[34rem] lg:max-w-none ${
              bg ? 'max-lg:max-w-none max-lg:opacity-40 max-lg:transition-opacity max-lg:duration-700 max-lg:[&_.pp-scene>p]:hidden' : ''
            }`}
          >
            <SeasonScene
              season={season}
              pose={ended ? 'rest' : stage.pose}
              weather={isToday && weather ? weather : null}
              caption={sceneCaption}
            />
            {weather && (
              <p className={`mt-1 flex flex-wrap items-center gap-x-2 px-2 text-[0.8rem] opacity-80 ${bg ? 'max-lg:hidden' : ''}`}>
                <span>{t.echo.weather.source}</span>
                {'geolocation' in navigator && tr(weather.place) !== tr({ sv: 'din plats', en: 'your location' }) && (
                  <button type="button" onClick={locateMe} disabled={locating} className="min-h-8 underline underline-offset-2" title={t.echo.weather.note}>
                    {locating ? t.echo.weather.locating : t.echo.weather.useMine}
                  </button>
                )}
              </p>
            )}
          </div>
          <div className="hidden px-2 pt-6 lg:block">
            <div className="flex items-center gap-4">
              {dog && <DogAvatar dog={dog} size={84} />}
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em]">{t.echo.title}</p>
                <p className="mt-1 font-heading text-2xl">{dog ? f(t.echo.withDog, { name: dog.name }) : t.echo.subtitle}</p>
              </div>
            </div>
            <p className="mt-3 max-w-md text-[0.95rem] opacity-90">{t.echo.imaginedNote}</p>
          </div>
        </div>
      </div>

      {/* Conversation */}
      <section className="relative z-10 px-page pb-16 pt-4 lg:px-0 lg:pt-8" aria-label={t.echo.title}>
        {bg && (
          <div className="pp-date-pill sticky top-2 z-30 mb-2 flex justify-center lg:hidden">
            <p className="rounded-full bg-white/90 px-3 py-1 text-sm font-semibold tracking-wide shadow-[0_2px_10px_-6px_rgb(39_49_58/0.5)]">
              {sceneCaption}
              {weather && isToday && <span className="ml-2 text-[0.75rem] font-normal opacity-70">{t.echo.weather.source}</span>}
            </p>
          </div>
        )}
        {!mode ? (
          <ModePicker onPick={setMode} aiServer={aiServer} aiConsent={aiConsent} onAiConsent={setAiConsent} />
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <div className="mr-auto flex items-center gap-3 lg:hidden">
                {dog && <DogAvatar dog={dog} size={52} decorative />}
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.14em]">{t.echo.title}</p>
                  <p className="text-[0.95rem]">{dog ? f(t.echo.withDog, { name: dog.name }) : t.echo.subtitle}</p>
                </div>
              </div>
              <ModeSwitch mode={mode} onChange={setMode} />
              {aiServer && (
                <button
                  type="button"
                  aria-pressed={aiConsent}
                  onClick={() => setAiConsent(!aiConsent)}
                  title={aiConsent ? t.echo.ai.onTitle : t.echo.ai.offTitle}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/70 px-3.5 text-sm font-semibold aria-pressed:bg-charcoal aria-pressed:text-white"
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2" />
                  </svg>
                  {t.echo.ai.chip}
                </button>
              )}
              {canSpeak() && (
                <button
                  type="button"
                  aria-pressed={voiceOn}
                  aria-label={voiceOn ? t.echo.voiceOn : t.echo.voiceOff}
                  title={voiceOn ? t.echo.voiceOn : t.echo.voiceOff}
                  onClick={() => {
                    if (voiceOn) {
                      stopAllSpeech();
                      setSpeakingKey(null);
                    }
                    setVoiceOn((v) => !v);
                  }}
                  className="grid size-11 place-items-center rounded-full bg-white/70 aria-pressed:bg-charcoal aria-pressed:text-white"
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 9v6h4l5 4V5L8 9H4Z" />
                    {voiceOn ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="m17 9 5 5m0-5-5 5" />}
                  </svg>
                </button>
              )}
              {voiceOn && mode === 'voice' && (
                <button
                  type="button"
                  onClick={() => {
                    const g: VoiceGender = voiceGender === 'male' ? 'female' : 'male';
                    setVoiceGender(g);
                    setVoiceGenderState(g);
                  }}
                  className="inline-flex min-h-11 items-center rounded-full bg-white/70 px-3.5 text-sm font-semibold"
                >
                  {f(t.echo.voicePick.switchTo, { g: voiceGender === 'male' ? t.echo.voicePick.maleShort : t.echo.voicePick.femaleShort })}
                </button>
              )}
              <button
                type="button"
                aria-pressed={fast}
                aria-label={t.echo.faster}
                title={t.echo.faster}
                onClick={() => setFast((v) => !v)}
                className="grid size-11 place-items-center rounded-full bg-white/70 aria-pressed:bg-charcoal aria-pressed:text-white"
              >
                <Icon name="fast" size={18} />
              </button>
            </div>

            {voiceOn && !naturalVoice && (
              <details className="mb-4 rounded-card bg-white/70 px-4 py-3 text-[0.9rem]">
                <summary className="cursor-pointer font-semibold">{t.echo.voiceTip.title}</summary>
                <p className="mt-2">{t.echo.voiceTip.body}</p>
              </details>
            )}

            <p className="mb-5 text-[0.9rem] lg:hidden">{t.echo.imaginedNote}</p>

            <ol ref={logRef} className="flex flex-col gap-3" role="log" aria-live="polite" aria-relevant="additions">
              {items.map((it) => {
                switch (it.type) {
                  case 'stage': {
                    const s = stages[it.index]!;
                    const age = ageLine(s);
                    return (
                      <li key={it.key} data-key={it.key} className="pp-enter mb-1 mt-7 first:mt-0">
                        <div className="flex items-center gap-3">
                          <span className="h-px flex-1 bg-charcoal/20" />
                          <p className="text-[0.875rem] font-semibold uppercase tracking-[0.14em]">{slotLabel(s)}</p>
                          <span className="h-px flex-1 bg-charcoal/20" />
                        </div>
                        <h2 className="mt-2 text-center text-2xl font-semibold sm:text-[1.75rem]">{tr(s.title, vars)}</h2>
                        {(s.imagined || age) && (
                          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                            {s.imagined && <SourceTag tone="imagined">{t.common.imagined}</SourceTag>}
                            {age && <span className="text-[0.9rem]">{age}</span>}
                          </div>
                        )}
                      </li>
                    );
                  }
                  case 'beat':
                    if (it.beat.kind === 'say')
                      return (
                        <li key={it.key} data-key={it.key} className="pp-bubble-in max-w-[92%]">
                          <p className={`rounded-[16px] rounded-tl-md px-4 py-3 font-heading text-[1.12rem] leading-relaxed shadow-[0_1px_2px_rgb(39_49_58/0.06)] ${it.beat.dynamic ? 'border-l-4 border-mustard bg-white' : 'bg-white'}`}>
                            {speakingKey === it.key && <SpeakingMark label={t.echo.speaking} />}
                            {tr(it.beat.text, vars)}
                          </p>
                        </li>
                      );
                    if (it.beat.kind === 'keepsake')
                      return (
                        <li key={it.key} data-key={it.key} className="w-full">
                          <MemoryDrop words={it.beat.words} year={it.beat.year} />
                        </li>
                      );
                    if (it.beat.kind === 'fact')
                      return (
                        <li key={it.key} data-key={it.key} className="pp-bubble-in max-w-[92%]">
                          <FactCard id={it.beat.id} compact />
                        </li>
                      );
                    return (
                      <li key={it.key} data-key={it.key} className="pp-bubble-in max-w-[92%]">
                        <div className="rounded-[16px] border-2 border-mustard bg-white p-3">
                          <SourceTag tone="profile">{t.common.fromProfile}</SourceTag>
                          <p className="mt-2">{tr(it.beat.text, vars)}</p>
                          {dog && (
                            <a href={dog.source.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[0.875rem] underline underline-offset-2">
                              hundstallet.se/hundar/{dog.id}
                              <span className="sr-only"> {t.a11y.opensNewTab}</span>
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  case 'ask':
                    return (
                      <li key={it.key} data-key={it.key} className="pp-bubble-in max-w-[92%]">
                        <p className="rounded-[16px] rounded-tl-md bg-white px-4 py-3 font-heading text-[1.2rem] font-medium leading-relaxed shadow-[0_1px_2px_rgb(39_49_58/0.06)]">
                          {speakingKey === it.key && <SpeakingMark label={t.echo.speaking} />}
                          {tr(it.ask.prompt, vars)}
                        </p>
                      </li>
                    );
                  case 'user':
                    return (
                      <li key={it.key} data-key={it.key} className="pp-bubble-in max-w-[85%] self-end">
                        <p className="rounded-[16px] rounded-tr-md bg-charcoal px-4 py-3 text-white">
                          <span className="sr-only">{t.echo.you}: </span>
                          {it.text}
                        </p>
                      </li>
                    );
                  case 'end': {
                    const keepsake = buildKeepsake(answersRef.current, wordsRef.current, dog);
                    return (
                      <li key={it.key} data-key={it.key} className="pp-enter mt-8">
                        {keepsake && (
                          <section aria-labelledby="keepsake-title" className="mb-6">
                            <h2 id="keepsake-title" className="text-center text-2xl font-semibold">{t.keepsake.yours}</h2>
                            <p className="mx-auto mt-1 mb-5 max-w-sm text-center text-[0.95rem]">{t.keepsake.intro}</p>
                            <KeepsakePanel data={keepsake} />
                          </section>
                        )}
                        {dog && (
                          <section aria-labelledby="questions-title" className="pp-note mb-6 rounded-[16px] bg-white p-5 sm:p-6">
                            <span aria-hidden="true" className="pp-tape" />
                            <h2 id="questions-title" className="text-xl font-semibold">{f(t.echo.questions.title, { name: dog.name })}</h2>
                            <p className="mt-1 text-[0.95rem]">{t.echo.questions.intro}</p>
                            <ol className="mt-4 list-decimal space-y-2 pl-5">
                              {hundstalletQuestions(dog, answersRef.current, generic).map((q, i) => (
                                <li key={i}>{tr(q)}</li>
                              ))}
                            </ol>
                          </section>
                        )}
                        <div className="rounded-[16px] bg-white p-5 text-center sm:p-6">
                        <ButtonLink to={paths.promise} variant="primary" className="w-full sm:w-auto sm:px-8">
                          {t.echo.seePromise}
                          <Icon name="arrowRight" />
                        </ButtonLink>
                        <button type="button" onClick={start} className="mt-3 inline-flex min-h-tap items-center gap-2 px-3 text-[0.95rem] font-semibold underline underline-offset-4">
                          <Icon name="restart" size={18} />
                          {t.echo.restart}
                        </button>
                        </div>
                      </li>
                    );
                  }
                }
              })}
            </ol>

            {typing && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-[16px] bg-white/70 px-4 py-3" aria-label={t.echo.typing}>
                <span className="pp-dot" />
                <span className="pp-dot" style={{ animationDelay: '150ms' }} />
                <span className="pp-dot" style={{ animationDelay: '300ms' }} />
              </p>
            )}

            {activeAsk && speakingKey === null && !typing && (
              <Composer
                mode={mode}
                ask={activeAsk.ask}
                vars={vars}
                listen={listener}
                showIdeas={showIdeas}
                setShowIdeas={setShowIdeas}
                onText={(text) => handleWords([text])}
                onIdea={(id, label) => answer(id, tr(label, vars), true)}
                onUseCloud={
                  aiServer && !aiConsent
                    ? () => {
                        primeAudio();
                        try {
                          sessionStorage.setItem('paw-promise-stt', 'cloud');
                        } catch {
                          /* ignore */
                        }
                        setAiConsent(true);
                        window.setTimeout(() => listenerRef.current && listener.start(), 60);
                      }
                    : undefined
                }
              />
            )}
            <div ref={endRef} className="h-4" />
            <div ref={spacerRef} aria-hidden="true" />
            {moreBelow && items.length > 0 && (
              <button
                type="button"
                onClick={() => window.scrollBy({ top: Math.round(window.innerHeight * 0.7), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })}
                style={{ bottom: dockH + 16 }}
                className="fixed left-1/2 z-40 inline-flex min-h-tap -translate-x-1/2 items-center gap-2 rounded-full bg-charcoal px-5 font-semibold text-white shadow-[0_8px_22px_-10px_rgb(39_49_58/0.8)]"
              >
                {t.echo.moreBelow}
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5v14M6 13l6 6 6-6" />
                </svg>
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function SpeakingMark({ label }: { label: string }) {
  return (
    <span className="pp-speaking mr-2 inline-flex h-4 items-end gap-[3px] align-[-2px]" role="img" aria-label={label}>
      <span />
      <span />
      <span />
    </span>
  );
}

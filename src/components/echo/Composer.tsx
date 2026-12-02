import { useState, type FormEvent, type ReactNode } from 'react';
import type { Ask } from '../../content/echo';
import { useLocale } from '../../i18n/LocaleProvider';
import type { L } from '../../i18n/l10n';
import type { ListenState } from '../../voice/useListener';

export type AnswerMode = 'voice' | 'type' | 'choose';

interface ComposerProps {
  /** Offer Gemini speech recognition when the browser's own can't be reached (asks consent by the click). */
  onUseCloud?: () => void;
  mode: AnswerMode;
  ask: Ask;
  vars: Record<string, string>;
  listen: { state: ListenState; interim: string; reason?: string; start: () => void; stop: () => void; supported: boolean };
  showIdeas: boolean;
  setShowIdeas: (v: boolean) => void;
  onText: (text: string) => void;
  onIdea: (optionId: string, label: L) => void;
}

/* ---------- Shared bits ---------- */

export const MicIcon = ({ size = 26 }: { size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
export const KeyboardIcon = ({ size = 26 }: { size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="6" width="18" height="12" rx="2.5" />
    <path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10" />
  </svg>
);
export const CardsIcon = ({ size = 26 }: { size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3.5" y="5" width="11" height="14" rx="2" transform="rotate(-6 9 12)" />
    <rect x="9.5" y="5" width="11" height="14" rx="2" transform="rotate(6 15 12)" />
  </svg>
);

/**
 * Answer cards for "choose" mode: handmade paper notes with a strip of mustard tape,
 * slightly tilted like notes on a table. No letters, no radio dots – just your words.
 */
export function ChoiceCards({ ask, vars, onPick }: { ask: Ask; vars: Record<string, string>; onPick: (id: string, label: L) => void }) {
  const { tr } = useLocale();
  const tilt = [-0.8, 0.6, -0.4, 0.9];
  // Short answers sit two by two, like notes on a table; long ones get a full row.
  const longest = Math.max(...ask.options.map((o) => tr(o.label, vars).length));
  const cols = longest <= 24 ? 'grid-cols-2' : longest <= 44 ? 'sm:grid-cols-2' : '';
  return (
    <ul className={`grid gap-x-3 gap-y-5 pt-3 ${cols}`}>
      {ask.options.map((o, i) => (
        <li key={o.id} className="pp-bubble-in h-full" style={{ animationDelay: `${i * 70}ms` }}>
          <button
            type="button"
            onClick={() => onPick(o.id, o.label)}
            className="pp-note group relative flex h-full min-h-[4.5rem] w-full items-center justify-between gap-2 rounded-[14px] bg-white px-4 pb-3.5 pt-5 text-left font-heading text-[1.08rem] leading-snug text-charcoal transition-[transform,box-shadow,background-color] duration-200 hover:-translate-y-1 active:translate-y-0"
            style={{ rotate: `${tilt[i % tilt.length]}deg` }}
          >
            <span aria-hidden="true" className="pp-tape" />
            <span>{tr(o.label, vars)}</span>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
              <path d="M4 12h15m-6-6 6 6-6 6" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}

function IdeaChips({ ask, vars, showIdeas, setShowIdeas, onIdea }: Pick<ComposerProps, 'ask' | 'vars' | 'showIdeas' | 'setShowIdeas' | 'onIdea'>) {
  const { t, tr } = useLocale();
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setShowIdeas(!showIdeas)} aria-expanded={showIdeas} className="min-h-11 text-[0.95rem] font-semibold underline underline-offset-4">
        {showIdeas ? t.echo.hideSuggestions : t.echo.suggestions}
      </button>
      {showIdeas && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {ask.options.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => onIdea(o.id, o.label)} className="min-h-11 rounded-full bg-white px-4 py-2 text-left text-[0.95rem] shadow-[0_1px_2px_rgb(39_49_58/0.12)] hover:bg-mustard">
                {tr(o.label, vars)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Dock({ children }: { children: ReactNode }) {
  return (
    <div className="pp-dock pp-enter sticky bottom-0 z-10 -mx-page mt-5 bg-gradient-to-t from-blue-grey from-70% to-blue-grey/0 px-page pb-4 pt-6 lg:static lg:mx-0 lg:bg-none lg:px-0 lg:pt-2">
      {children}
    </div>
  );
}

/* ---------- The composer ---------- */

export function Composer({ mode, ask, vars, listen, showIdeas, setShowIdeas, onText, onIdea, onUseCloud }: ComposerProps) {
  const { t, tr } = useLocale();
  const [text, setText] = useState('');
  const listening = listen.state === 'listening';

  if (mode === 'choose') {
    return (
      <div className="mt-4 pb-6">
        <p className="sr-only">{t.echo.chooseAnswer}</p>
        <ChoiceCards ask={ask} vars={vars} onPick={onIdea} />
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = text.trim();
    if (!v) return;
    setText('');
    onText(v);
  };

  if (mode === 'type' || !listen.supported) {
    return (
      <Dock>
        {mode === 'voice' && <p className="mb-2 text-[0.95rem]" role="status">{t.echo.unsupported}</p>}
        <form onSubmit={submit} className="flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-[0_2px_10px_-4px_rgb(39_49_58/0.35)]">
          <label htmlFor="echo-text" className="sr-only">
            {tr(ask.prompt, vars)}
          </label>
          <input
            id="echo-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.echo.typePlaceholder}
            autoComplete="off"
            autoFocus
            className="min-h-tap min-w-0 flex-1 bg-transparent font-heading text-[1.1rem] outline-none placeholder:text-charcoal/50"
          />
          <button type="submit" aria-label={t.echo.send} className="grid size-[3.25rem] shrink-0 place-items-center rounded-full bg-mustard transition-transform hover:brightness-95 active:scale-95">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14m-6-6 6 6-6 6" />
            </svg>
          </button>
        </form>
        <IdeaChips ask={ask} vars={vars} showIdeas={showIdeas} setShowIdeas={setShowIdeas} onIdea={onIdea} />
      </Dock>
    );
  }

  // Voice
  const status =
    listen.state === 'denied' ? t.echo.denied : listen.state === 'error' ? (listen.reason === 'network' ? t.echo.micNetwork : listen.reason === 'ios' ? t.echo.micIos : t.echo.micError) : listen.state === 'silent' ? t.echo.silent : null;
  const reason = listen.reason && listen.reason !== 'ios' ? ` (${listen.reason})` : '';
  return (
    <Dock>
      {listening && (
        <p className="mb-3 ml-auto max-w-[85%] rounded-[14px] rounded-tr-md border-2 border-dashed border-charcoal/35 bg-white/80 px-4 py-3 text-right font-heading" aria-live="polite">
          {listen.interim || '…'}
        </p>
      )}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={listening ? listen.stop : listen.start}
          aria-pressed={listening}
          aria-label={listening ? t.echo.micListening : t.echo.micStart}
          className={`grid size-[4.5rem] shrink-0 place-items-center rounded-full bg-mustard text-charcoal shadow-[0_6px_18px_-8px_rgb(39_49_58/0.6)] transition-transform active:scale-95 ${listening ? 'pp-mic-live' : ''}`}
        >
          {listening ? (
            <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24">
              <rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor" />
            </svg>
          ) : (
            <MicIcon size={30} />
          )}
        </button>
        <div className="min-w-0">
          <p className="font-semibold">{listening ? t.echo.micListening : t.echo.micStart}</p>
          <p className="text-[0.9rem]">{t.echo.micHint}</p>
        </div>
      </div>
      {status && (
        <p className="mt-3 text-[0.95rem]" role="status">
          {status}
          <span className="opacity-60">{reason}</span>
        </p>
      )}
      {(listen.reason === 'network' || listen.reason === 'ios') && onUseCloud && (
        <div className="mt-3 rounded-[14px] bg-white p-4">
          <p className="text-[0.95rem]">{listen.reason === 'ios' ? t.echo.cloudOfferIos : t.echo.cloudOffer}</p>
          <button type="button" onClick={onUseCloud} className="mt-3 inline-flex min-h-tap items-center rounded-full bg-mustard px-5 font-semibold">
            {t.echo.cloudButton}
          </button>
        </div>
      )}
      <IdeaChips ask={ask} vars={vars} showIdeas={showIdeas} setShowIdeas={setShowIdeas} onIdea={onIdea} />
      <p className="mt-2 text-[0.85rem] opacity-80">{t.echo.voiceNote}</p>
    </Dock>
  );
}

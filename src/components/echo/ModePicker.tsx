import { useState, type ReactNode } from 'react';
import { useLocale } from '../../i18n/LocaleProvider';
import { canListen, getVoiceGender, hasVoiceFor, previewVoice, setVoiceGender, type VoiceGender } from '../../voice/speech';
import { CardsIcon, KeyboardIcon, MicIcon, type AnswerMode } from './Composer';

/** "How would you like to talk?" — shown before Memory Echo begins. */
export function ModePicker({
  onPick,
  aiServer = false,
  aiConsent = false,
  onAiConsent,
}: {
  onPick: (m: AnswerMode) => void;
  aiServer?: boolean;
  aiConsent?: boolean;
  onAiConsent?: (on: boolean) => void;
}) {
  const { t, locale } = useLocale();
  const voiceOk = canListen();
  const [askVoice, setAskVoice] = useState(false);
  const [gender, setGender] = useState<VoiceGender | null>(getVoiceGender);

  // Speaking mode: first choose the future self's voice (more immersive), then start.
  if (askVoice)
    return (
      <section className="pp-enter py-4" aria-labelledby="voice-title">
        <p className="text-sm font-semibold uppercase tracking-[0.14em]">{t.echo.title}</p>
        <h1 id="voice-title" className="mt-2 text-[2rem] font-semibold leading-tight sm:text-[2.4rem]">
          {t.echo.voicePick.title}
        </h1>
        <p className="mt-3 max-w-md">{t.echo.voicePick.intro}</p>
        <ul className="mt-7 grid gap-4 sm:grid-cols-2">
          {(['female', 'male'] as const).map((g, i) => (
            <li key={g} className="pp-bubble-in" style={{ animationDelay: `${120 + i * 90}ms` }}>
              <div className="pp-note relative flex h-full flex-col gap-3 rounded-[16px] bg-white p-5" style={{ rotate: `${i ? 0.5 : -0.6}deg` }}>
                <span aria-hidden="true" className="pp-tape" />
                <p className="font-heading text-[1.35rem] font-semibold">{g === 'female' ? t.echo.voicePick.female : t.echo.voicePick.male}</p>
                {!hasVoiceFor(locale, g) && <p className="text-[0.9rem]">{t.echo.voicePick.missing}</p>}
                <div className="mt-auto flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => previewVoice(g, locale, t.echo.voicePick.sample)}
                    className="inline-flex min-h-tap items-center gap-2 rounded-full border-2 border-charcoal px-4 font-semibold"
                  >
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                    {t.echo.voicePick.listen}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.speechSynthesis?.cancel();
                      setVoiceGender(g);
                      setGender(g);
                      onPick('voice');
                    }}
                    aria-pressed={gender === g}
                    className="inline-flex min-h-tap items-center rounded-full bg-mustard px-5 font-semibold"
                  >
                    {t.echo.voicePick.choose}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setAskVoice(false)} className="mt-6 inline-flex min-h-tap items-center px-1 font-semibold underline underline-offset-4">
          {t.echo.voicePick.back}
        </button>
      </section>
    );
  const modes: { id: AnswerMode; icon: ReactNode; title: string; text: string; disabled?: boolean }[] = [
    { id: 'voice', icon: <MicIcon />, title: t.echo.modes.voice, text: voiceOk ? t.echo.modes.voiceText : t.echo.modes.voiceNo, disabled: !voiceOk },
    { id: 'type', icon: <KeyboardIcon />, title: t.echo.modes.type, text: t.echo.modes.typeText },
    { id: 'choose', icon: <CardsIcon />, title: t.echo.modes.choose, text: t.echo.modes.chooseText },
  ];
  const tilt = [-0.6, 0.5, -0.4];

  return (
    <section className="pp-enter py-4" aria-labelledby="mode-title">
      <p className="text-sm font-semibold uppercase tracking-[0.14em]">{t.echo.title}</p>
      <h1 id="mode-title" className="mt-2 text-[2rem] font-semibold leading-tight sm:text-[2.4rem]">
        {t.echo.modes.title}
      </h1>
      <p className="mt-3 max-w-md">{t.echo.modes.intro}</p>

      <ul className="mt-7 grid gap-4">
        {modes.map((m, i) => (
          <li key={m.id} className="pp-bubble-in" style={{ animationDelay: `${120 + i * 90}ms` }}>
            <button
              type="button"
              disabled={m.disabled}
              onClick={() => (m.id === 'voice' ? setAskVoice(true) : onPick(m.id))}
              className="pp-note group relative flex w-full items-center gap-4 rounded-[16px] bg-white p-5 text-left transition-[transform,box-shadow] duration-200 hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
              style={{ rotate: `${tilt[i]}deg` }}
            >
              <span aria-hidden="true" className="pp-tape" />
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-mustard">{m.icon}</span>
              <span className="min-w-0">
                <span className="block font-heading text-[1.35rem] font-semibold">{m.title}</span>
                <span className="block text-[0.95rem]">{m.text}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {aiServer && (
        <label className="mt-7 flex cursor-pointer items-start gap-3 rounded-card bg-white/70 p-4">
          <input
            type="checkbox"
            checked={aiConsent}
            onChange={(e) => onAiConsent?.(e.target.checked)}
            className="mt-1 size-5 shrink-0 accent-charcoal"
          />
          <span>
            <span className="block font-semibold">{t.echo.ai.consentTitle}</span>
            <span className="mt-1 block text-[0.92rem]">{t.echo.ai.consentText}</span>
          </span>
        </label>
      )}
      <p className="mt-6 text-[0.9rem]">{t.echo.modes.switchLater}</p>
    </section>
  );
}

/** Small segmented control to switch answer mode at any time. */
export function ModeSwitch({ mode, onChange }: { mode: AnswerMode; onChange: (m: AnswerMode) => void }) {
  const { t } = useLocale();
  const items: { id: AnswerMode; icon: ReactNode; label: string; disabled?: boolean }[] = [
    { id: 'voice', icon: <MicIcon size={18} />, label: t.echo.modes.voice, disabled: !canListen() },
    { id: 'type', icon: <KeyboardIcon size={18} />, label: t.echo.modes.type },
    { id: 'choose', icon: <CardsIcon size={18} />, label: t.echo.modes.choose },
  ];
  return (
    <div role="radiogroup" aria-label={t.echo.modes.switchLabel} className="inline-flex rounded-full bg-white/70 p-1">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="radio"
          aria-checked={mode === it.id}
          aria-label={it.label}
          title={it.label}
          disabled={it.disabled}
          onClick={() => onChange(it.id)}
          className="grid size-11 place-items-center rounded-full transition-colors aria-checked:bg-charcoal aria-checked:text-white disabled:opacity-40"
        >
          {it.icon}
        </button>
      ))}
    </div>
  );
}

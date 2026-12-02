import { DogAvatar } from '../components/dog/DogAvatar';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Icon } from '../components/ui/Icon';
import { sketchQuestions } from '../content/lifeSketch';
import { getDog } from '../data/dogs';
import { useLocale } from '../i18n/LocaleProvider';
import { paths } from '../routes/paths';
import { useJourney } from '../state/JourneyProvider';

export function AboutYouPage() {
  const { t, tr, f } = useLocale();
  const { profile, answer, dogId } = useJourney();
  const navigate = useNavigate();
  const dog = getDog(dogId);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const q = sketchQuestions[index]!;
  const total = sketchQuestions.length;
  const current = picked ?? (profile[q.key] as string | undefined);

  useEffect(() => {
    if (index > 0) headingRef.current?.focus();
  }, [index]);

  const choose = (id: string) => {
    if (picked) return;
    setPicked(id);
    answer(q.key, id);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(
      () => {
        setPicked(null);
        if (index + 1 < total) setIndex(index + 1);
        else navigate(paths.memoryEcho);
      },
      reduce ? 0 : 320,
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col px-page pb-14 pt-4 sm:pt-8">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold uppercase tracking-[0.14em]">{t.about.eyebrow}</p>
        <p className="shrink-0 whitespace-nowrap text-[0.875rem]" aria-live="polite">
          {f(t.about.progress, { n: index + 1, total })}
        </p>
      </div>

      {/* Progress: one paper strip per question */}
      <ol className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }} aria-hidden="true">
        {sketchQuestions.map((s, i) => (
          <li key={s.key} className={`h-1.5 rounded-full transition-colors duration-300 ${i <= index ? 'bg-charcoal' : 'bg-charcoal/15'}`} />
        ))}
      </ol>

      {index === 0 && (
        <p className="mt-6 max-w-xl">
          {dog && (
            <strong className="mb-2 flex items-center gap-3">
              <DogAvatar dog={dog} size={56} decorative />
              {f(t.about.withDog, { name: dog.name })}
            </strong>
          )}
          {t.about.intro}
        </p>
      )}

      <section key={q.key} className="pp-enter mt-6 rounded-card bg-white p-5 sm:p-8" aria-labelledby="q-title">
        <div className="flex items-start gap-4 sm:gap-6">
          <img src={`/assets/paw-promise/art/${q.art}.webp`} alt="" className="h-auto w-20 shrink-0 sm:w-28" />
          <div>
            <h1 id="q-title" ref={headingRef} tabIndex={-1} className="text-[1.65rem] font-semibold leading-tight outline-none sm:text-3xl">
              {tr(q.prompt)}
            </h1>
            <p className="mt-2 text-[0.95rem]">
              <span className="font-semibold">{t.about.why}: </span>
              {tr(q.why)}
            </p>
          </div>
        </div>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2" role="list">
          {q.options.map((o) => {
            const selected = current === o.id;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => choose(o.id)}
                  className={`flex min-h-[4.25rem] w-full items-center justify-between gap-3 rounded-button border-2 px-5 py-3 text-left transition-[background-color,border-color,transform] duration-150 active:translate-y-px ${
                    selected ? 'border-charcoal bg-mustard' : 'border-charcoal/20 bg-white hover:border-charcoal'
                  }`}
                >
                  <span>
                    <span className="block font-semibold">{tr(o.label)}</span>
                    {o.hint && <span className="block text-[0.9rem] opacity-80">{tr(o.hint)}</span>}
                  </span>
                  {selected && <Icon name="check" />}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {index > 0 && (
        <button
          type="button"
          onClick={() => setIndex(index - 1)}
          className="mt-4 inline-flex min-h-tap items-center gap-2 self-start rounded-button px-2 font-semibold hover:underline"
        >
          <Icon name="arrowLeft" />
          {t.about.back}
        </button>
      )}
    </div>
  );
}

import { DogAvatar } from '../components/dog/DogAvatar';
import { Link, useNavigate } from 'react-router';
import { KeepsakePanel } from '../components/keepsake/KeepsakeCards';
import { SeasonScene } from '../components/scene/SeasonScene';
import { Button, ButtonLink } from '../components/ui/ButtonLink';
import { FactCard } from '../components/ui/FactCard';
import { Icon } from '../components/ui/Icon';
import { SourceTag } from '../components/ui/SourceTag';
import { useWeather } from '../weather/useWeather';
import { genericScenes, hundstalletQuestions, seasonOf, shortQuote, wordLabels } from '../content/echo';
import { keepsakeFromEcho } from '../content/keepsake';
import { isProfileComplete } from '../content/lifeSketch';
import { buildReflection, originLabel, type Item, type Origin } from '../content/reflection';
import { getDog } from '../data/dogs';
import { useLocale } from '../i18n/LocaleProvider';
import { paths } from '../routes/paths';
import { useJourney, type PromiseChoice } from '../state/JourneyProvider';

const toneFor: Record<Origin, 'answers' | 'profile' | 'research' | 'rule' | 'idea'> = {
  answers: 'answers',
  profile: 'profile',
  research: 'research',
  rule: 'rule',
  idea: 'idea',
};

function ItemRow({ item }: { item: Item }) {
  const { t, tr } = useLocale();
  return (
    <li className="border-t border-charcoal/10 py-4 first:border-t-0 first:pt-0 last:pb-0">
      <SourceTag tone={toneFor[item.origin]}>{tr(originLabel[item.origin])}</SourceTag>
      <p className="mt-2">{tr(item.text)}</p>
      {item.link &&
        (item.link.external ? (
          <a href={item.link.href} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4">
            {tr(item.link.label)}
            <Icon name="external" size={16} />
            <span className="sr-only">{t.a11y.opensNewTab}</span>
          </a>
        ) : (
          <Link to={item.link.href} className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4">
            {tr(item.link.label)}
            <Icon name="arrowRight" size={16} />
          </Link>
        ))}
      {item.fact && (
        <details className="mt-2 text-[0.95rem]">
          <summary className="cursor-pointer text-[0.9rem] font-semibold underline underline-offset-2">{t.common.sources}</summary>
          <div className="mt-2">
            <FactCard id={item.fact} compact />
          </div>
        </details>
      )}
    </li>
  );
}

function Card({ title, art, items }: { title: string; art: string; items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <section className="pp-enter rounded-card bg-white p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <img src={`/assets/paw-promise/art/${art}.webp`} alt="" className="h-auto w-16 shrink-0 sm:w-20" />
        <h2 className="text-2xl font-semibold">{title}</h2>
      </div>
      <ul className="mt-5">
        {items.map((it, i) => (
          <ItemRow key={i} item={it} />
        ))}
      </ul>
    </section>
  );
}

export function PromisePage() {
  const { t, tr, f, formatDate, locale } = useLocale();
  const { weather } = useWeather();
  const { profile, echo, dogId, promise, setPromise, clearAll, setDog } = useJourney();
  const navigate = useNavigate();
  const dog = getDog(dogId);

  if (!isProfileComplete(profile)) {
    return (
      <div className="mx-auto max-w-content px-page py-16">
        <h1 className="text-3xl font-semibold">{t.promise.eyebrow}</h1>
        <p className="mt-3">{t.promise.missing}</p>
        <ButtonLink to={paths.aboutYou} className="mt-6">
          {t.promise.begin}
          <Icon name="arrowRight" />
        </ButtonLink>
      </div>
    );
  }

  const r = buildReflection(profile, echo, dog);
  const said = (id: string) => shortQuote(echo[`${id}.words`], 140);
  // The person's own words from the conversation (why + promise are on the keepsake above).
  const mirrorIds = Object.keys(echo).filter((k) => k.startsWith('mirror.') && !k.endsWith('.words'));
  const ownWords = [
    ...Object.keys(wordLabels)
      .filter((id) => id !== 'why' && id !== 'promise')
      .map((id) => ({ label: tr(wordLabels[id]!), text: said(id) })),
    ...mirrorIds.map((id) => ({ label: t.promise.mirrorLabel, text: said(id) })),
  ].filter((w) => w.text);
  const answers = Object.fromEntries(Object.entries(echo).filter(([k]) => !k.endsWith('.words')));
  const keepsake = keepsakeFromEcho(echo, dog);
  const options: PromiseChoice[] = ['ready', 'prepare', 'notNow'];

  return (
    <div className="mx-auto w-full max-w-6xl px-page pb-20 pt-4 sm:pt-8">
      <header className="grid items-center gap-6 md:grid-cols-[1fr_minmax(0,26rem)]">
        <div>
          {dog && <DogAvatar dog={dog} size={88} className="mb-4" />}
          <p className="text-sm font-semibold uppercase tracking-[0.14em]">{t.promise.eyebrow}</p>
          <h1 className="mt-2 text-[2.1rem] font-semibold leading-tight sm:text-5xl">
            {dog ? f(t.promise.titleDog, { name: dog.name }) : t.promise.title}
          </h1>
          <p className="mt-4 max-w-xl">{t.promise.intro}</p>
        </div>
        <div className="print:hidden">
          <SeasonScene season={seasonOf()} pose="rest" weather={weather} />
        </div>
      </header>

      {keepsake && (
        <section className="pp-enter mt-10 grid items-center gap-8 rounded-[20px] bg-white/50 p-5 sm:p-8 md:grid-cols-[1fr_minmax(0,24rem)]" aria-labelledby="keepsake-title">
          <div>
            <h2 id="keepsake-title" className="text-3xl font-semibold">{t.keepsake.yours}</h2>
            <p className="mt-2 max-w-md">{t.keepsake.intro}</p>
          </div>
          <KeepsakePanel data={keepsake} />
        </section>
      )}

      {dog && Object.keys(echo).length > 0 && (
        <section className="pp-enter mt-10" aria-labelledby="hs-questions">
          <h2 id="hs-questions" className="text-2xl font-semibold">{f(t.echo.questions.title, { name: dog.name })}</h2>
          <p className="mt-1">{t.echo.questions.intro}</p>
          <ol className="mt-4 list-decimal space-y-2 rounded-[16px] bg-white p-5 pl-10 sm:p-6 sm:pl-11">
            {hundstalletQuestions(dog, answers, genericScenes()).map((q, i) => (
              <li key={i}>{tr(q)}</li>
            ))}
          </ol>
        </section>
      )}

      {ownWords.length > 0 && (
        <section className="pp-enter mt-10" aria-labelledby="own-words">
          <h2 id="own-words" className="text-2xl font-semibold">{t.promise.ownWords}</h2>
          <p className="mt-1">{t.promise.ownWordsIntro}</p>
          <ul className="mt-5 grid gap-x-4 gap-y-6 sm:grid-cols-2">
            {ownWords.map((w, i) => (
              <li key={`${w.label}-${i}`}>
                <figure className="pp-note relative h-full rounded-[14px] bg-white px-5 pb-4 pt-6" style={{ rotate: `${[-0.6, 0.5, -0.4, 0.6][i % 4]}deg` }}>
                  <span aria-hidden="true" className="pp-tape" />
                  <blockquote className="font-heading text-[1.15rem] leading-snug">{locale === 'sv' ? `”${w.text}”` : `“${w.text}”`}</blockquote>
                  <figcaption className="mt-2 text-[0.875rem] font-semibold uppercase tracking-[0.1em] opacity-80">{w.label}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 gap-5 lg:columns-2 [&>section]:mb-5 [&>section]:break-inside-avoid">
        <Card title={t.promise.promising} art="life-fit" items={r.promising} />
        <Card title={t.promise.consider} art="daily-routine" items={r.consider} />
        <Card title={t.promise.prepare} art="cost-care" items={r.prepare} />
        <Card title={t.promise.next} art="memory-echo" items={r.next} />
      </div>

      {/* The promise itself: the user's own choice, never a verdict */}
      <section className="mt-7 rounded-card bg-charcoal p-6 text-white sm:p-10" aria-labelledby="promise-title">
        <h2 id="promise-title" className="text-3xl font-semibold">
          {t.promise.chooseTitle}
        </h2>
        <p className="mt-2 opacity-90">{t.promise.chooseIntro}</p>
        <div className="mt-6 grid gap-3 md:grid-cols-3" role="radiogroup" aria-labelledby="promise-title">
          {options.map((o) => (
            <button
              key={o}
              type="button"
              role="radio"
              aria-checked={promise === o}
              onClick={() => setPromise(o)}
              className={`min-h-[4.5rem] rounded-button border-2 px-5 py-4 text-left font-semibold transition-colors ${
                promise === o ? 'border-mustard bg-mustard text-charcoal' : 'border-white/40 bg-transparent text-white hover:border-white'
              }`}
            >
              {t.promise.options[o]}
            </button>
          ))}
        </div>
        {promise && (
          <figure className="pp-enter mt-8 rounded-card bg-white p-6 text-charcoal sm:p-8" aria-live="polite">
            <img src="/assets/paw-promise/brand/logo-original.svg" alt="" className="h-auto w-20" />
            <blockquote className="mt-3 font-heading text-[1.5rem] leading-snug sm:text-[1.8rem]">“{t.promise.statements[promise]}”</blockquote>
            <figcaption className="mt-4 text-[0.95rem]">
              {f(t.promise.signed, { date: formatDate(new Date()) })}
              {dog ? ` · ${dog.name}` : ''}
            </figcaption>
          </figure>
        )}
      </section>

      <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row print:hidden">
        <Button variant="secondary" onClick={() => window.print()}>
          <Icon name="print" />
          {t.promise.print}
        </Button>
        <ButtonLink to={paths.aboutYou} variant="secondary">
          {t.promise.change}
        </ButtonLink>
        <ButtonLink to={paths.memoryEcho} variant="secondary">
          {t.promise.walkAgain}
        </ButtonLink>
        <ButtonLink to={paths.dogs} variant="secondary">
          {dog ? t.promise.otherDog : t.promise.meetDog}
        </ButtonLink>
      </div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center print:hidden">
        <Button
          variant="quiet"
          onClick={() => {
            clearAll();
            setDog(null);
            navigate(paths.welcome);
          }}
        >
          <Icon name="restart" size={18} />
          {t.common.startOver}
        </Button>
        <span className="text-[0.9rem]">{t.promise.startOverNote}</span>
        <Link to={paths.sources} className="text-[0.95rem] font-semibold underline underline-offset-4 sm:ml-auto">
          {t.common.allSources}
        </Link>
      </div>
    </div>
  );
}

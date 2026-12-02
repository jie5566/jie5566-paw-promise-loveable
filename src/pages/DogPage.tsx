import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button, ButtonLink } from '../components/ui/ButtonLink';
import { DogAvatar } from '../components/dog/DogAvatar';
import { Icon } from '../components/ui/Icon';
import { SourceTag } from '../components/ui/SourceTag';
import { isProfileComplete } from '../content/lifeSketch';
import { compatLabel, conditionsOf, dogFacts, getDog, textOf, unknownLabel, type CompatStatus } from '../data/dogs';
import { useLocale } from '../i18n/LocaleProvider';
import { paths } from '../routes/paths';
import { useJourney } from '../state/JourneyProvider';

const statusStyle: Record<CompatStatus, string> = {
  no: 'bg-charcoal text-white',
  conditional: 'bg-mustard text-charcoal',
  possible: 'bg-white text-charcoal border border-charcoal/30',
  not_tested: 'bg-white text-charcoal border border-dashed border-charcoal/40',
  unknown: 'bg-white text-charcoal border border-dashed border-charcoal/40',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-card bg-white p-5 sm:p-6">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function DogPage() {
  const { id } = useParams();
  const dog = getDog(id);
  const { t, tr, f, locale, formatDate } = useLocale();
  const { setDog, profile } = useJourney();
  const navigate = useNavigate();

  if (!dog) {
    return (
      <div className="mx-auto max-w-content px-page py-16">
        <h1 className="text-3xl font-semibold">{t.dogs.notFound}</h1>
        <ButtonLink to={paths.dogs} variant="secondary" className="mt-6">
          {t.dogs.allDogs}
        </ButtonLink>
      </div>
    );
  }

  const text = textOf(dog);
  const facts = dogFacts(dog, locale);
  const cond = conditionsOf(dog);

  const imagine = () => {
    setDog(dog.id);
    navigate(isProfileComplete(profile) ? paths.memoryEcho : paths.aboutYou);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-page pb-16 pt-6 sm:pt-8">
      <Link to={paths.dogs} className="inline-flex min-h-tap items-center gap-2 font-semibold no-underline hover:underline">
        <Icon name="arrowLeft" />
        {t.dogs.allDogs}
      </Link>

      <header className="mt-4 grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-end">
        <div>
          <div className="flex items-center gap-5 sm:gap-7">
            <DogAvatar dog={dog} size={148} className="pp-enter sm:hidden" />
            <DogAvatar dog={dog} size={196} className="pp-enter hidden sm:block" />
            <div>
              <SourceTag tone="profile">{t.common.fromProfile}</SourceTag>
              <h1 className="mt-3 text-5xl font-semibold sm:text-6xl">{dog.name}</h1>
            </div>
          </div>
          <p className="mt-4 text-lg">{tr(text.summary)}</p>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-card bg-white p-5 text-[0.95rem]">
          {[
            [t.dogs.breed, tr(text.breed)],
            [t.dogs.sex, facts.sex],
            [t.dogs.age, `${facts.age}${dog.profile.age.exact_age_confirmed ? '' : ' *'}`],
            [t.dogs.weight, facts.weight],
            [t.dogs.height, facts.height],
            [t.dogs.location, facts.location],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[0.875rem] opacity-75">{k}</dt>
              <dd className="font-semibold">{v}</dd>
            </div>
          ))}
          {!dog.profile.age.exact_age_confirmed && <p className="col-span-2 text-[0.875rem] opacity-75">* {t.dogs.approxAge}</p>}
        </dl>
      </header>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Section title={t.dogs.care}>
          <ul className="list-disc space-y-2 pl-5">
            {text.care.map((c, i) => (
              <li key={i}>{tr(c)}</li>
            ))}
          </ul>
        </Section>

        <Section title={t.dogs.preferredHome}>
          <p>{tr(text.preferredHome)}</p>
        </Section>

        <Section title={t.dogs.livesWith}>
          <ul className="space-y-3">
            {(
              [
                ['children', t.dogs.children],
                ['dogs', t.dogs.otherDogs],
                ['cats', t.dogs.cats],
              ] as const
            ).map(([key, label]) => {
              const c = dog.compatibility[key];
              return (
                <li key={key} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="w-28 font-semibold">{label}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[0.875rem] font-semibold ${statusStyle[c.status]}`}>{tr(compatLabel[c.status])}</span>
                  {cond[key] && <span className="basis-full text-[0.95rem] sm:basis-auto">{tr(cond[key]!)}</span>}
                </li>
              );
            })}
          </ul>
        </Section>

        <Section title={t.dogs.notDocumented}>
          <p className="text-[0.95rem]">{t.dogs.notDocumentedIntro}</p>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {Object.keys(dog.unknowns).map((k) => (
              <li key={k} className="rounded-full border border-dashed border-charcoal/40 px-2.5 py-0.5 text-[0.875rem]">
                {unknownLabel[k] ? tr(unknownLabel[k]) : k}
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button variant="primary" onClick={imagine} className="sm:px-8">
          {f(t.dogs.imagine, { name: dog.name })}
          <Icon name="arrowRight" />
        </Button>
        <a
          href={dog.source.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-tap items-center gap-2 px-2 font-semibold underline underline-offset-4"
        >
          {t.dogs.viewOnHundstallet}
          <Icon name="external" size={18} />
          <span className="sr-only">{t.a11y.opensNewTab}</span>
        </a>
      </div>

      <details className="mt-8 rounded-card border border-charcoal/15 p-4 text-[0.95rem]">
        <summary className="cursor-pointer font-semibold">{t.dogs.dataQuality}</summary>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          {text.qualityNotes.map((n, i) => (
            <li key={i}>{tr(n)}</li>
          ))}
          <li>{t.dogs.availability}</li>
          <li>{f(t.dogs.dataNote, { date: formatDate(dog.source.reviewed_on) })}</li>
        </ul>
      </details>
    </div>
  );
}

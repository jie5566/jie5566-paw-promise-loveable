import { Link } from 'react-router';
import { DogAvatar } from '../components/dog/DogAvatar';
import { Icon } from '../components/ui/Icon';
import { SourceTag } from '../components/ui/SourceTag';
import { dataset, dogFacts, dogs, textOf, traitLabel } from '../data/dogs';
import { useLocale } from '../i18n/LocaleProvider';
import { paths } from '../routes/paths';

export function DogsPage() {
  const { t, tr, f, locale, formatDate } = useLocale();

  return (
    <div className="mx-auto w-full max-w-6xl px-page pb-16 pt-6 sm:pt-10">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.14em]">{t.dogs.eyebrow}</p>
        <h1 className="mt-2 text-[2.1rem] font-semibold sm:text-5xl">{t.dogs.title}</h1>
        <p className="mt-4">{t.dogs.intro}</p>
      </header>

      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {dogs.map((dog, i) => {
          const facts = dogFacts(dog, locale);
          return (
            <li key={dog.id} className="pp-enter" style={{ animationDelay: `${i * 90}ms` }}>
              <Link
                to={paths.dog(dog.id)}
                className="group flex h-full flex-col rounded-card bg-white p-6 text-charcoal no-underline shadow-[0_1px_2px_rgb(39_49_58/0.08),0_8px_24px_-12px_rgb(39_49_58/0.25)] transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <SourceTag tone="profile">Hundstallet</SourceTag>
                  <DogAvatar dog={dog} size={112} decorative className="-mr-1 -mt-1 transition-transform duration-300 group-hover:scale-[1.04] motion-reduce:transition-none" />
                </div>
                <h2 className="-mt-4 text-4xl font-semibold">{dog.name}</h2>
                <p className="mt-1 text-[0.95rem]">
                  {tr(textOf(dog).breed)} · {facts.sex} · {facts.age} · {facts.weight}
                </p>
                <p className="mt-1 text-[0.875rem] opacity-80">{facts.location}</p>
                <p className="mt-4 flex-1">{tr(textOf(dog).summary)}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Traits">
                  {dog.traits.map((tr_) => (
                    <li key={tr_} className="rounded-full bg-blue-grey px-2.5 py-0.5 text-[0.875rem]">
                      {traitLabel[tr_] ? tr(traitLabel[tr_]) : tr_}
                    </li>
                  ))}
                </ul>
                <span className="mt-6 inline-flex items-center gap-2 font-semibold underline-offset-4 group-hover:underline">
                  {f(t.dogs.open, { name: dog.name })}
                  <Icon name="arrowRight" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 space-y-1 text-[0.9rem] opacity-90">
        <p>{f(t.dogs.dataNote, { date: formatDate(dataset.dataset_version) })}</p>
        <p>{t.dogs.availability}</p>
        <p>{t.dogs.noPhotos}</p>
      </div>
    </div>
  );
}

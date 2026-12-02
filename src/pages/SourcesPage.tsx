import { Icon } from '../components/ui/Icon';
import { facts } from '../content/facts';
import { sources } from '../content/sources';
import { dataset } from '../data/dogs';
import { useLocale } from '../i18n/LocaleProvider';

export function SourcesPage() {
  const { t, tr, f, formatDate } = useLocale();
  return (
    <div className="mx-auto w-full max-w-3xl px-page pb-16 pt-6 sm:pt-10">
      <h1 className="text-[2.1rem] font-semibold sm:text-5xl">{t.sourcesPage.title}</h1>
      <p className="mt-4">{t.sourcesPage.intro}</p>

      <ul className="mt-8 flex flex-col gap-4">
        {Object.values(sources).map((s) => {
          const used = Object.values(facts).filter((x) => x.source === s.id);
          return (
            <li key={s.id} className="rounded-card bg-white p-5">
              <p className="text-[0.875rem] font-semibold uppercase tracking-[0.12em]">{s.publisher}</p>
              <h2 className="mt-1 text-xl font-semibold">{s.title}</h2>
              <p className="mt-2 text-[0.95rem]">{tr(s.detail)}</p>
              {used.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-[0.95rem]">
                  {used.map((u) => (
                    <li key={u.id}>{tr(u.text)}</li>
                  ))}
                </ul>
              )}
              {s.url && (
                <a href={s.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4">
                  {t.sourcesPage.open}
                  <Icon name="external" size={16} />
                  <span className="sr-only">{t.a11y.opensNewTab}</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold">{t.sourcesPage.dogData}</h2>
        <p className="mt-2">{f(t.sourcesPage.dogDataText, { date: formatDate(dataset.dataset_version) })}</p>
      </section>
      <section className="mt-8">
        <h2 className="text-2xl font-semibold">{t.sourcesPage.privacy}</h2>
        <p className="mt-2">{t.sourcesPage.privacyText}</p>
      </section>
    </div>
  );
}

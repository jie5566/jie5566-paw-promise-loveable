import { Link, useLocation } from 'react-router';
import { useLocale } from '../../i18n/LocaleProvider';
import { locales } from '../../i18n/strings';
import { paths } from '../../routes/paths';
import { Logo } from '../brand/Logo';

export function SiteHeader() {
  const { t, locale, setLocale } = useLocale();
  const isWelcome = useLocation().pathname === paths.welcome;

  return (
    // On the start screen the header floats over the full-screen artwork.
    <header className={`print:hidden ${isWelcome ? 'absolute inset-x-0 top-0 z-30' : 'relative z-30'}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-page py-2">
        {isWelcome ? (
          <span aria-hidden="true" />
        ) : (
          <Link
            to={paths.welcome}
            aria-label={t.a11y.homeLink}
            className="-ml-2 inline-flex min-h-tap items-center gap-3 rounded-button px-2 font-heading text-lg font-semibold text-charcoal no-underline"
          >
            <Logo width={64} alt="" />
            <span>{t.meta.appName}</span>
          </Link>
        )}

        <div role="group" aria-label={t.a11y.languageSwitch} className="flex gap-1">
          {locales.map((code) => (
            <button
              key={code}
              type="button"
              lang={code}
              onClick={() => setLocale(code)}
              aria-pressed={locale === code}
              className="min-h-11 min-w-11 rounded-full px-3 text-sm font-semibold uppercase tracking-wide text-charcoal hover:bg-white/60 aria-pressed:bg-charcoal aria-pressed:text-blue-grey"
            >
              <span className="sr-only">{t.a11y.languageNames[code]}</span>
              <span aria-hidden="true">{code}</span>
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

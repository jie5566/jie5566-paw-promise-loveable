import { ButtonLink } from '../components/ui/ButtonLink';
import { useLocale } from '../i18n/LocaleProvider';
import { paths } from '../routes/paths';

export function NotFoundPage() {
  const { t } = useLocale();
  return (
    <div className="mx-auto max-w-content px-page py-16">
      <h1 className="text-3xl font-semibold sm:text-4xl">{t.notFound.title}</h1>
      <p className="mt-4">{t.notFound.intro}</p>
      <ButtonLink to={paths.welcome} variant="secondary" className="mt-8">
        {t.notFound.home}
      </ButtonLink>
    </div>
  );
}

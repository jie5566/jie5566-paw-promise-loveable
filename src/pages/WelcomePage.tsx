import { useNavigate } from 'react-router';
import { DogAvatar } from '../components/dog/DogAvatar';
import { Button, ButtonLink } from '../components/ui/ButtonLink';
import { Icon } from '../components/ui/Icon';
import { dogs } from '../data/dogs';
import { useLocale } from '../i18n/LocaleProvider';
import { paths } from '../routes/paths';
import { useJourney } from '../state/JourneyProvider';
import { seasonOf } from '../content/echo';

/**
 * Start screen.
 * Phones / portrait: the founder's artwork full screen at 941:1672 (cleaned copy without the
 *   painted buttons) with the two real entry buttons over it.
 * Wide screens (`wide:` = ≥900px and landscape): the same artwork, whole and uncropped, as a
 *   full-height poster on the left, and a real-text welcome panel with the two entry points
 *   on the right.
 */
const START = { src: '/assets/paw-promise/start-screen.webp', width: 941, height: 1672 };
const LOGO_SRC = '/assets/paw-promise/brand/logo-original.svg';

export function WelcomePage() {
  const season = seasonOf(new Date());
  const { t } = useLocale();
  const { setDog } = useJourney();
  const navigate = useNavigate();

  const exploreFuture = () => {
    setDog(null);
    navigate(paths.aboutYou);
  };

  return (
    <div className="flex h-svh w-full justify-center overflow-hidden wide:justify-center wide:bg-[radial-gradient(ellipse_at_70%_40%,#ffffff8c,transparent_60%)]">
      <div className="relative h-full shrink-0 overflow-hidden [container-type:inline-size]" style={{ aspectRatio: `${START.width} / ${START.height}` }}>
        {/* The artwork moves as one piece: the painting and the original logo laid on top of it. */}
        <div className="pp-breathe-soft absolute inset-0">
          <img
            src={START.src}
            width={START.width}
            height={START.height}
            alt={t.welcome.sceneAlt}
            className="absolute inset-0 h-full w-full"
            style={{ objectFit: 'contain' }}
            fetchPriority="high"
          />
          {/* The original SVG logo (logo/Paw_Promise_Logo.svg), unmodified, where the artwork's painted copy was. */}
          <img
            src={LOGO_SRC}
            alt=""
            width={610}
            height={400}
            className="pp-logo-reveal absolute h-auto"
            style={{ left: '26.14%', top: '11.6%', width: '45.7%' }}
          />
          {/* Name and tagline as real text (they were painted into the artwork before): brand fonts, translatable. */}
          <div aria-hidden="true" className="absolute inset-x-0 text-center text-charcoal" style={{ top: '29.2%' }}>
            <p className="pp-rise font-heading font-medium leading-none" style={{ fontSize: '11cqw', letterSpacing: '-0.005em', animationDelay: '1.1s' }}>
              {t.meta.appName}
            </p>
            <p className="pp-rise mx-auto max-w-[92%] font-body" style={{ marginTop: '3.2cqw', fontSize: '3.35cqw', letterSpacing: '0.03em', lineHeight: 1.3, animationDelay: '1.45s' }}>
              {t.meta.tagline}
            </p>
          </div>
        </div>
        {/* The season outside, quietly: snow in winter, a few leaves in autumn. Decorative only. */}
        {season === 'winter' && (
          <>
            <div aria-hidden="true" className="pp-snow pp-welcome-snow pointer-events-none absolute inset-0" />
            <div aria-hidden="true" className="pp-snow pp-snow-near pp-welcome-snow pointer-events-none absolute inset-0" style={{ animationDuration: '2s, 12s' }} />
          </>
        )}
        {season === 'autumn' && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <img
                key={i}
                src="/assets/paw-promise/art/autumn-leaf.webp"
                alt=""
                className="pp-leaf absolute h-auto"
                style={{ left: `${10 + ((i * 41) % 80)}%`, width: `${3 + (i % 3)}%`, animationDelay: `${i * -1.7}s`, animationDuration: `${9 + (i % 3) * 1.5}s` }}
              />
            ))}
          </div>
        )}
        <div className="wide:hidden">
          <h1 className="sr-only">{t.meta.appName}</h1>
          <p className="sr-only">{t.meta.tagline}</p>
        </div>

        <nav
          aria-label={t.welcome.chooseStart}
          className="pp-enter absolute inset-x-0 flex justify-center wide:hidden"
          style={{ bottom: 'max(1rem, 3.5%)', animationDelay: '1.7s' }}
        >
          <ul className="flex w-[min(max(65%,16.5rem),100vw_-_2rem)] flex-col gap-2.5">
            <li>
              <Button variant="pill" className="w-full text-lg" onClick={exploreFuture}>
                {t.nav.exploreFuture}
                <Icon name="arrowRight" size={22} />
              </Button>
            </li>
            <li>
              <ButtonLink to={paths.dogs} variant="secondary" className="w-full rounded-full!">
                {t.nav.meetDog}
              </ButtonLink>
            </li>
          </ul>
        </nav>
      </div>

      {/* Wide screens: welcome panel */}
      <section className="hidden min-w-0 max-w-[50rem] flex-1 items-center overflow-y-auto px-[clamp(2rem,5vw,6rem)] py-20 wide:flex" aria-labelledby="welcome-title">
        <div className="pp-enter max-w-[34rem]" style={{ animationDelay: '200ms' }}>
          <p className="text-sm font-semibold uppercase tracking-[0.14em]">{t.welcome.eyebrow}</p>
          <h1 id="welcome-title" className="mt-3 text-[clamp(2.4rem,3.6vw,3.6rem)] font-semibold leading-[1.1]">
            {t.welcome.title}
          </h1>
          <p className="mt-5 text-lg">{t.welcome.intro}</p>

          <p className="mt-10 text-sm font-semibold uppercase tracking-[0.14em]">{t.welcome.chooseStart}</p>
          <ul className="mt-3 grid gap-3">
            <li>
              <button
                type="button"
                onClick={exploreFuture}
                className="group flex w-full items-center gap-4 rounded-card bg-mustard px-6 py-5 text-left text-charcoal transition-[filter,transform] duration-150 hover:brightness-[0.95] active:translate-y-px"
              >
                <span className="flex-1">
                  <span className="block font-heading text-2xl font-semibold">{t.nav.exploreFuture}</span>
                  <span className="mt-1 block text-[0.98rem]">{t.welcome.exploreHint}</span>
                </span>
                <Icon name="arrowRight" size={26} />
              </button>
            </li>
            <li>
              <ButtonLink
                to={paths.dogs}
                variant="secondary"
                className="group w-full justify-start! gap-4! rounded-card! border-transparent! px-6! py-5! text-left shadow-[0_1px_2px_rgb(39_49_58/0.08),0_8px_24px_-14px_rgb(39_49_58/0.3)]"
              >
                <span className="flex-1">
                  <span className="block font-heading text-2xl font-semibold">{t.nav.meetDog}</span>
                  <span className="mt-1 block text-[0.98rem] font-normal">{t.welcome.meetHint}</span>
                </span>
                <span className="flex -space-x-3" aria-hidden="true">
                  {dogs.map((d) => (
                    <DogAvatar key={d.id} dog={d} size={52} decorative className="ring-2! shadow-none!" />
                  ))}
                </span>
                <Icon name="arrowRight" size={26} />
              </ButtonLink>
            </li>
          </ul>
          <p className="mt-6 text-[0.95rem] opacity-85">{t.welcome.privacy}</p>
        </div>
      </section>
    </div>
  );
}

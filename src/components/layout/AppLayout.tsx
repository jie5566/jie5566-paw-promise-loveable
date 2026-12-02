import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useLocale } from '../../i18n/LocaleProvider';
import { SiteHeader } from './SiteHeader';

export function AppLayout() {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);

  // Move focus to the main region on route change so screen-reader and keyboard
  // users land on the new content instead of staying in the header.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10 focus:rounded-button focus:bg-white focus:px-4 focus:py-3"
      >
        {t.a11y.skipToContent}
      </a>
      <SiteHeader />
      <main id="main" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
    </div>
  );
}

import { useState } from 'react';
import type { Keepsake } from '../../content/keepsake';
import { useLocale } from '../../i18n/LocaleProvider';
import { renderKeepsakePng } from './renderKeepsake';

const LOGO = '/assets/paw-promise/brand/logo-original.svg';
const ART = '/assets/paw-promise/art/companionship-step.webp';

/** Swedish uses ”…”, English “…”. */
export const quoteMarks = (text: string, locale: 'sv' | 'en') => (locale === 'sv' ? `”${text}”` : `“${text}”`);

/**
 * The 2036 moment: words from ten years earlier drop into the conversation
 * as a small paper card with a date stamp.
 */
export function MemoryDrop({ words, year }: { words: string; year: number }) {
  const { t, locale, formatDate } = useLocale();
  const d = new Date();
  d.setFullYear(year);
  return (
    <figure className="pp-keepsake-drop pp-note relative mx-auto my-3 w-[min(100%,23rem)] rounded-[8px] bg-white px-6 pb-5 pt-7" style={{ rotate: '-2deg' }}>
      <span aria-hidden="true" className="pp-tape" />
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.85rem] font-semibold uppercase tracking-[0.16em]">{t.keepsake.title}</p>
        <p className="shrink-0 rotate-[4deg] rounded-[6px] border-2 border-charcoal/70 px-2 py-0.5 text-[0.85rem] font-semibold uppercase tracking-[0.08em]">
          {formatDate(d)}
        </p>
      </div>
      <p className="mt-4 text-[0.9rem] font-semibold">{t.keepsake.youSaid}</p>
      <blockquote className="mt-1 font-heading text-[1.4rem] leading-snug">{quoteMarks(words, locale)}</blockquote>
    </figure>
  );
}

/**
 * The Memory Keepsake itself — 4:5, sized with container units so it scales to any width
 * and matches the downloadable image (renderKeepsake.ts draws the same layout).
 */
export function KeepsakeCard({ data }: { data: Keepsake }) {
  const { t, tr, f, locale, formatDate } = useLocale();
  const long = data.why.length > 70;
  return (
    // 4:5 like the saved image, but allowed to grow on very narrow screens so nothing spills out.
    <div className="w-full [container-type:inline-size]">
    <div className="pp-keepsake-bg relative flex w-full rounded-[18px] p-[6.5cqw]" style={{ minHeight: '125cqw' }}>
      <div className="pp-note relative flex flex-1 flex-col rounded-[2.2cqw] bg-white px-[8%] pb-[6%] pt-[8%]" style={{ rotate: '-1.2deg' }}>
        <span aria-hidden="true" className="pp-tape" style={{ width: '18cqw', height: '5.5cqw', top: '-2.6cqw' }} />
        <div className="flex items-start justify-between">
          <img src={LOGO} alt="Paw Promise" className="h-auto" style={{ width: '13cqw' }} />
          <div className="text-right">
            <p className="font-semibold uppercase" style={{ fontSize: 'max(14px, 3.2cqw)', letterSpacing: '0.16em' }}>
              {t.keepsake.title}
            </p>
            <p style={{ fontSize: 'max(14px, 3.2cqw)' }}>{formatDate(data.date)}</p>
          </div>
        </div>

        <p className="font-semibold uppercase" style={{ fontSize: 'max(14px, 3.2cqw)', letterSpacing: '0.14em', marginTop: '7cqw' }}>
          {t.keepsake.todaySaid}
        </p>
        <blockquote className="font-heading font-medium" style={{ fontSize: long ? 'max(18px, 5.2cqw)' : 'max(20px, 6.1cqw)', lineHeight: 1.22, marginTop: '1.6cqw' }}>
          {quoteMarks(data.why, locale)}
        </blockquote>

        <span aria-hidden="true" className="block rounded-full bg-mustard" style={{ width: '12cqw', height: '0.8cqw', marginTop: '5cqw' }} />

        <p className="font-semibold uppercase" style={{ fontSize: 'max(14px, 3.2cqw)', letterSpacing: '0.14em', marginTop: '5cqw' }}>
          {data.messageKind === 'promise' ? t.keepsake.myPromise : t.keepsake.fromFuture}
        </p>
        <p className="font-heading" style={{ fontSize: 'max(16px, 4.4cqw)', lineHeight: 1.3, marginTop: '1.6cqw' }}>
          {tr(data.message)}
        </p>

        <div className="mt-auto flex items-end justify-between gap-[3%] pt-[6cqw]">
          <div style={{ fontSize: 'max(14px, 3cqw)', lineHeight: 1.45 }}>
            {data.dogName && (
              <p className="flex items-center gap-[2cqw] font-semibold">
                {data.dogPhoto && (
                  <img
                    src={data.dogPhoto}
                    alt=""
                    className="shrink-0 rounded-full ring-[0.6cqw] ring-white shadow-[0_3px_10px_-5px_rgb(39_49_58/0.5)]"
                    style={{ width: 'max(30px, 8cqw)', height: 'max(30px, 8cqw)' }}
                  />
                )}
                {f(t.keepsake.withDog, { name: data.dogName })}
              </p>
            )}
            <p className="opacity-80">{t.meta.tagline}</p>
          </div>
          <img src={ART} alt="" className="h-auto shrink-0" style={{ width: '24cqw' }} />
        </div>
      </div>
    </div>
    </div>
  );
}

/** Card + save/share. Rendered entirely in the browser; nothing is uploaded. */
export function KeepsakePanel({ data }: { data: Keepsake }) {
  const { t, locale } = useLocale();
  const [busy, setBusy] = useState<'save' | 'share' | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const fileName = `paw-promise-keepsake-${data.date.toISOString().slice(0, 10)}.png`;

  const make = () => renderKeepsakePng(data, locale);

  const save = async () => {
    setBusy('save');
    try {
      const blob = await make();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setDone(t.keepsake.saved);
    } finally {
      setBusy(null);
    }
  };

  const canShareFiles = typeof navigator !== 'undefined' && 'canShare' in navigator;
  const share = async () => {
    setBusy('share');
    try {
      const blob = await make();
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Paw Promise', text: t.meta.tagline });
      } else {
        await save();
        return;
      }
    } catch {
      /* share sheet closed */
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="mx-auto w-full max-w-[26rem]">
        <KeepsakeCard data={data} />
      </div>
      <div className="mx-auto mt-5 flex max-w-[26rem] flex-col gap-2.5 sm:flex-row">
        <button type="button" onClick={save} disabled={busy !== null} className="inline-flex min-h-tap flex-1 items-center justify-center gap-2 rounded-full bg-mustard px-5 font-semibold disabled:opacity-60">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />
          </svg>
          {t.keepsake.save}
        </button>
        {canShareFiles && (
          <button type="button" onClick={share} disabled={busy !== null} className="inline-flex min-h-tap flex-1 items-center justify-center gap-2 rounded-full border-2 border-charcoal bg-white px-5 font-semibold disabled:opacity-60">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 15V4m-4 4 4-4 4 4M6 12v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-7" />
            </svg>
            {t.keepsake.share}
          </button>
        )}
      </div>
      <p className="mx-auto mt-2 max-w-[26rem] text-center text-[0.875rem]" aria-live="polite">
        {done ?? t.keepsake.note}
      </p>
    </div>
  );
}

import type { Locale } from './strings';

/** A piece of user-facing text in every supported language. */
export type L = Record<Locale, string>;

export const l = (sv: string, en: string): L => ({ sv, en });

/** Replace {name}-style placeholders. */
export function fill(text: string, vars: Record<string, string | number | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

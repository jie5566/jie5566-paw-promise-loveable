/**
 * Paw Promise — design tokens for use in TypeScript.
 *
 * Source of truth: design system/Paw_Promise_Brand_Update/brand/design-tokens.css
 * (copied unchanged to ./brand/design-tokens.css and imported in ./index.css).
 * Keep these values in sync with that file and the @theme block in ./index.css.
 *
 * Do not add new UI colours. Illustration colours (olive, cream, brown, slate)
 * stay inside the artwork and must NOT be sampled as UI colours.
 */

export const colors = {
  /** Page background */
  blueGrey: '#DCE3E7',
  /** Text, labels, controls, button text */
  charcoal: '#27313A',
  /** Primary actions and restrained emphasis. Never body text. */
  mustard: '#D8B65C',
  /** Optional neutral card surface — not a brand accent */
  white: '#FFFFFF',
} as const;

export const typography = {
  /** Provisional pairing — not final brand approval. */
  heading: "'Lora', Georgia, serif",
  body: "'DM Sans', system-ui, sans-serif",
  bodySize: '1.0625rem',
  bodyLineHeight: 1.6,
  labelMinSize: '14px',
} as const;

export const layout = {
  minViewport: '320px',
  buttonHeight: '52px',
  pagePadding: '24px',
  radiusCard: '16px',
  radiusButton: '14px',
} as const;

export type BrandColor = keyof typeof colors;

import type { Ask } from '../content/echo';
import { intents } from './intents';

/**
 * Turns what someone said (or typed) into one of the story's branches.
 *
 * This is the seam for a future AI version: an `Interpreter` backed by Claude (via a small
 * server endpoint holding the API key) can replace `localInterpreter` without touching the
 * narrative, the facts or the UI. The local version is free and works offline.
 */
export interface Interpretation {
  optionId: string | null;
  /** 0–1, how sure we are. */
  confidence: number;
}

export type Interpreter = (ask: Ask, utterances: string[]) => Promise<Interpretation>;

const normalise = (s: string) =>
  ` ${s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    // Swedish intensifier compounds: "jättejobbigt" → "jätte jobbigt"
    .replace(/(^|\s)(jätte|super|skit|mega)(?=\p{L}{3})/gu, '$1$2 ')
    .replace(/\s+/g, ' ')
    .trim()} `;

/* ---------- Numbers, for "what would a month cost?" ---------- */

const numberWords: Record<string, number> = {
  hundra: 100, hundred: 100, tusen: 1000, thousand: 1000,
  en: 1, ett: 1, one: 1, a: 1, två: 2, two: 2, tre: 3, three: 3, fyra: 4, four: 4, fem: 5, five: 5,
  sex: 6, six: 6, sju: 7, seven: 7, åtta: 8, eight: 8, nio: 9, nine: 9, tio: 10, ten: 10,
  femton: 15, fifteen: 15, tjugo: 20, twenty: 20, femhundra: 500, sexhundra: 600, sjuhundra: 700,
  åttahundra: 800, niohundra: 900, tvåtusen: 2000, tretusen: 3000, fyratusen: 4000, femtusen: 5000,
  tusenfemhundra: 1500,
};

/** Best-effort: "ungefär 800 kronor", "1 500", "två tusen", "fifteen hundred" → a number in kr. */
export function extractAmount(text: string): number | null {
  const t = normalise(text);
  const digits = t.replace(/(\d)\s(?=\d{3}\b)/g, '$1').match(/\d+(?:[.,]\d+)?/g);
  if (digits) {
    const values = digits.map((d) => parseFloat(d.replace(',', '.'))).filter((n) => n >= 50);
    if (values.length) return values.reduce((a, b) => a + b, 0) / values.length;
  }
  const words = t.trim().split(' ');
  let total = 0;
  let current = 0;
  let found = false;
  for (const w of words) {
    const v = numberWords[w];
    if (v === undefined) continue;
    found = true;
    if (v === 100 || v === 1000) {
      current = (current || 1) * v;
      if (v === 1000) {
        total += current;
        current = 0;
      }
    } else current += v;
  }
  total += current;
  return found && total >= 50 ? total : null;
}

/* ---------- Keyword scoring ---------- */

function score(text: string, key: string): number {
  const intent = intents[key];
  if (!intent) return 0;
  let s = 0;
  for (const stem of intent.stems) if (text.includes(` ${stem}`)) s += 1;
  for (const phrase of intent.phrases ?? []) if (text.includes(phrase)) s += 2;
  return s;
}

/** Also accept the option's own wording, e.g. someone reading a suggestion aloud. */
function labelScore(text: string, label: string): number {
  const words = normalise(label).trim().split(' ').filter((w) => w.length > 3);
  if (!words.length) return 0;
  const hits = words.filter((w) => text.includes(` ${w}`)).length;
  return hits / words.length >= 0.6 ? 3 : 0;
}

export function interpretLocally(ask: Ask, utterances: string[], labels: Record<string, string>): Interpretation {
  const set = ask.intents ?? ask.id;
  const keyFor = (optionId: string) => (optionId === 'vague' || optionId === 'unsure' ? `any.${optionId}` : `${set}.${optionId}`);
  const concrete = ask.options.filter((o) => o.id !== 'vague' && o.id !== 'unsure');
  const soft = ask.options.filter((o) => o.id === 'vague' || o.id === 'unsure');

  let best: { id: string | null; s: number; second: number } = { id: null, s: 0, second: 0 };
  let bestSoft: { id: string | null; s: number } = { id: null, s: 0 };
  for (const u of utterances) {
    const text = normalise(u);
    const scores = concrete
      .map((o) => ({ id: o.id, s: score(text, keyFor(o.id)) + labelScore(text, labels[o.id] ?? '') }))
      .sort((a, b) => b.s - a.s);
    const [top, next] = scores;
    if (top && top.s > best.s) best = { id: top.id, s: top.s, second: next?.s ?? 0 };
    for (const o of soft) {
      const s2 = score(text, keyFor(o.id)) + labelScore(text, labels[o.id] ?? '');
      if (s2 > bestSoft.s) bestSoft = { id: o.id, s: s2 };
    }
  }
  // Concrete answers win ("I'll sort it out with a dog walker" → dog walker).
  if (best.id && best.s > 0 && best.s > best.second) return { optionId: best.id, confidence: Math.min(1, 0.5 + (best.s - best.second) * 0.2) };
  if (bestSoft.id) return { optionId: bestSoft.id, confidence: 0.6 };
  if (best.id && best.s > 0) return { optionId: null, confidence: 0.3 }; // tie between concrete answers
  return { optionId: null, confidence: 0 };
}

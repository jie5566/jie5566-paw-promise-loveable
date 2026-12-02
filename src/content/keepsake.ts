import { photoOf, type Dog } from '../data/dogs';
import { l, type L } from '../i18n/l10n';
import { shortQuote } from './echo';

/**
 * Memory Keepsake — the card the person takes home after Memory Echo.
 *
 * It holds two things, in the person's own terms:
 *   1. Why they wanted a dog, in their own words, on the day they said it (2026).
 *   2. The promise they wrote or said at the end of Memory Echo, in their own words.
 *      (Without one, a short scripted message from their future self — never a verdict.)
 */

export interface Keepsake {
  why: string;
  message: L;
  /** 'promise' = the message is the person's own promise; 'future' = a scripted line. */
  messageKind: 'promise' | 'future';
  /** The thing they said they'd want in place, in their own words (optional line). */
  wish?: string;
  dogName?: string;
  dogId?: Dog['id'];
  dogPhoto?: string;
  date: Date;
}

const messages: Record<string, L> = {
  buffer: l(
    'Lägg undan lite varje månad. En dag kommer du att vara glad att du gjorde det.',
    'Put a little aside each month. One day you’ll be glad you did.',
  ),
  people: l(
    'Fråga om hjälp innan du behöver den. Ingen ska behöva bära allt ensam.',
    'Ask for help before you need it. No one should have to carry it all alone.',
  ),
  plan: l(
    'Gör en plan för de vanliga tisdagarna. Det är där livet med en hund händer.',
    'Make a plan for the ordinary Tuesdays. That’s where life with a dog happens.',
  ),
  wait: l('Det är okej att vänta. Rätt tid är också en del av löftet.', 'It’s okay to wait. The right time is part of the promise too.'),
  default: l(
    'Du behöver inte veta allt i dag. Fortsätt ställa frågorna – det är så löften håller.',
    'You don’t need to know everything today. Keep asking the questions – that’s how promises last.',
  ),
};

export function buildKeepsake(answers: Record<string, string>, words: Record<string, string>, dog?: Dog): Keepsake | null {
  const why = shortQuote(words.why, 120);
  if (!why) return null;
  const promise = shortQuote(words.promise, 140);
  const byChoice: Record<string, string> = { prepare: 'plan', talk: 'people', wait: 'wait' };
  return {
    why,
    message: promise ? { sv: `”${promise}”`, en: `“${promise}”` } : (messages[byChoice[answers.promise ?? ''] ?? answers.wish ?? ''] ?? messages.default!),
    messageKind: promise ? 'promise' : 'future',
    wish: shortQuote(words.wish, 90) || undefined,
    dogName: dog?.name,
    dogId: dog?.id,
    dogPhoto: dog ? (photoOf(dog) ?? undefined) : undefined,
    date: new Date(),
  };
}

/** Same data, read back from the journey store (keys `<id>` and `<id>.words`). */
export function keepsakeFromEcho(echo: Record<string, string>, dog?: Dog) {
  const answers: Record<string, string> = {};
  const words: Record<string, string> = {};
  for (const [k, v] of Object.entries(echo)) {
    if (k.endsWith('.words')) words[k.slice(0, -6)] = v;
    else answers[k] = v;
  }
  return buildKeepsake(answers, words, dog);
}

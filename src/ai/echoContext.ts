import { sketchQuestions, type Profile } from '../content/lifeSketch';
import { conditionsOf, dogFacts, textOf, traitLabel, type Dog } from '../data/dogs';
import type { Locale } from '../i18n/strings';

/** Documented facts about the dog (Hundstallet profile) — the only dog facts the AI may use. */
export function dogFactLines(dog: Dog, locale: Locale): string[] {
  const t = textOf(dog);
  const f = dogFacts(dog, locale);
  const tr = (x: { sv: string; en: string }) => x[locale];
  const cond = conditionsOf(dog);
  return [
    `${tr(t.breed)}, ${f.sex}, ${f.age}, ${f.weight}`,
    tr(t.summary),
    ...t.care.map(tr),
    tr(t.preferredHome),
    dog.traits.map((x) => (traitLabel[x] ? tr(traitLabel[x]) : x)).join(', '),
    ...(['children', 'dogs', 'cats'] as const).flatMap((k) => (cond[k] ? [`${k}: ${tr(cond[k]!)}`] : [])),
  ];
}

/** The person's About-you answers as readable lines (question → chosen answer). */
export function profileLines(profile: Profile, locale: Locale): string[] {
  return sketchQuestions.flatMap((q) => {
    const id = profile[q.key];
    const o = q.options.find((x) => x.id === id);
    return o ? [`${q.prompt[locale]} → ${o.label[locale]}`] : [];
  });
}

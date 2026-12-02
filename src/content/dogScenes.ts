import { compatLabel, conditionsOf, curatedText, activityText, pronoun, textOf, type CompatKey, type Dog } from '../data/dogs';
import { l, type L } from '../i18n/l10n';
import type { Beat } from './echo';

/**
 * Memory Echo scenes for ANY dog, built from the dog's documented profile fields:
 *
 *   care_and_behavior  → what might make you hesitate · the first week
 *   activities + preferred_home → an ordinary year
 *   compatibility (children / dogs / cats) → when life changes
 *   age + weight       → the older years, on the dog's own timeline
 *
 * Every scene = one imagined line (a "draft" that AI may rewrite, within strict rules)
 * + the profile fact it comes from, shown as a "From Hundstallet's profile" card.
 * The three demo dogs (Greger, Rut, Silver) have hand-written scenes that take priority
 * unless `generic` is asked for.
 */

export type DogStation = 'firstWeek' | 'yearDaily' | 'lifeChange' | 'older';

/** What AI receives to write a scene: the draft, and the only facts it may use. */
export interface SceneSpec {
  station: DogStation;
  facts: L[];
  draft: L;
}

export interface Scene {
  beats: Beat[];
  /** Present for generated scenes: AI may rewrite the first line (the draft). */
  spec?: SceneSpec;
}

export interface Hesitation {
  id: string;
  label: L;
  /** Which station this hesitation belongs to (it goes deep if chosen). */
  station: DogStation;
}

const say = (text: L): Beat => ({ kind: 'say', text });
const fromProfile = (text: L): Beat => ({ kind: 'dog', text });
const firstSentence = (s: string, max = 90) => {
  const one = s.split(/(?<=[.;])\s/)[0]!.replace(/[.;]$/, '');
  return one.length > max ? `${one.slice(0, max - 1).trimEnd()}…` : one;
};
const short = (x: L, max = 90): L => l(firstSentence(x.sv, max), firstSentence(x.en, max));
const Cap = (x: L): L => l(x.sv.charAt(0).toUpperCase() + x.sv.slice(1), x.en.charAt(0).toUpperCase() + x.en.slice(1));

/** Which station a profile line belongs to (read from the English text, which every dataset has). */
function stationOf(en: string): DogStation {
  const t = en.toLowerCase();
  if (/(child|kid|teen|other dog|cat|guard|food|toy|resource|visitor|guest)/.test(t)) return 'lifeChange';
  if (/(grow|age|old|senior|joint|health|medic|weight)/.test(t)) return 'older';
  if (/(coat|groom|brush|bath|clip|nail|cost|exercise|walk|activ|run|swim|train)/.test(t)) return 'yearDaily';
  return 'firstWeek';
}

/* ================= Hand-written scenes for the three demo dogs ================= */

const g = curatedText.greger!;
const r = curatedText.rut!;
const s = curatedText.silver!;
const cc = { greger: conditionsOf({ id: 'greger' } as Dog), rut: conditionsOf({ id: 'rut' } as Dog) };

const curated: Record<string, { hesitations: Hesitation[]; firstWeek: Beat[]; yearDaily: Beat[]; lifeChange: (y: number) => Beat[]; older: (age: number, y: number) => Beat[] }> = {
  greger: {
    hesitations: [
      { id: 'manners', station: 'firstWeek', label: l('Han hoppar, drar i kopplet och är inte rumsren', 'He jumps up, pulls on the lead and isn’t house-trained') },
      { id: 'care', station: 'yearDaily', label: l('Han ogillar kloklippning, bad och borstning', 'He dislikes nail care, baths and brushing') },
      { id: 'home', station: 'yearDaily', label: l('Han ska helst bo på landet med inhägnad trädgård', 'He should ideally live in the country with an enclosed garden') },
    ],
    firstWeek: [
      say(l('Tänk dig Gregers första vecka hos dig. Han hoppar upp på alla som kommer in, drar i kopplet – och har inte lärt sig att vara rumsren än.', 'Imagine Greger’s first week with you. He jumps up at everyone who comes in, pulls on the lead – and hasn’t learnt to be house-trained yet.')),
      fromProfile(g.care[0]!),
    ],
    yearDaily: [
      say(l('Tänk dig ett vanligt år med Greger. Han vill ut och göra saker varje dag – men han växer fortfarande, så det får inte bli för mycket.', 'Imagine an ordinary year with Greger. He wants to get out and do things every day – but he’s still growing, so it mustn’t be too much.')),
      fromProfile(g.preferredHome),
    ],
    lifeChange: (y) => [say(l(`Tänk dig att det är ${y}. En släkting flyttar in hos dig en period – med två små barn.`, `Imagine it’s ${y}. A relative moves in with you for a while – with two small children.`)), fromProfile(cc.greger.children!)],
    older: (age, y) => [
      say(l(`Tänk dig att det är ${y}. Greger är ungefär ${age} år. Valpen som hoppade på alla är en lugn, äldre hund nu – lite stel efter promenaderna. Veterinären uppskattar en behandling till 10 000 kronor.`, `Imagine it’s ${y}. Greger is about ${age}. The youngster who jumped up at everyone is a calm, older dog now – a little stiff after walks. The vet estimates a treatment at 10,000 kronor.`)),
    ],
  },
  rut: {
    hesitations: [
      { id: 'pace', station: 'firstWeek', label: l('Hon vill närma sig människor i sin egen takt', 'She wants to approach people at her own pace') },
      { id: 'size', station: 'older', label: l('Hon är stor och stark', 'She’s big and strong') },
      { id: 'home', station: 'yearDaily', label: l('Hon behöver ett lugnt hem på landet och en van ägare', 'She needs a quiet countryside home and an experienced owner') },
    ],
    firstWeek: [
      say(l('Tänk dig Ruts andra dag hos dig. Du sträcker fram handen för att klappa henne – och hon backar ett steg.', 'Imagine Rut’s second day with you. You reach out to stroke her – and she takes a step back.')),
      fromProfile(r.care[1]!),
    ],
    yearDaily: [
      say(l('Tänk dig ett vanligt år med Rut. Hon vill ha långa skogspromenader, och hon trivs bäst där det är lugnt.', 'Imagine an ordinary year with Rut. She wants long walks in the woods, and she’s happiest where it’s quiet.')),
      fromProfile(r.preferredHome),
    ],
    lifeChange: (y) => [say(l(`Tänk dig att det är ${y}. Du träffar någon ny – och hen har en egen hund.`, `Imagine it’s ${y}. You meet someone new – and they have a dog of their own.`)), fromProfile(cc.rut.dogs!)],
    older: (age, y) => [
      say(l(`Tänk dig att det är ${y}. Rut är ungefär ${age} år. Hon är fortfarande stor och tung, men orkar inte hoppa in i bilen själv längre. Veterinären uppskattar en behandling till 10 000 kronor.`, `Imagine it’s ${y}. Rut is about ${age}. She’s still big and heavy, but can no longer jump into the car by herself. The vet estimates a treatment at 10,000 kronor.`)),
      fromProfile(r.care[0]!),
    ],
  },
  silver: {
    hesitations: [
      { id: 'react', station: 'firstWeek', label: l('Han kan reagera på cyklister och vissa hundar', 'He can react to cyclists and some dogs') },
      { id: 'guard', station: 'lifeChange', label: l('Han kan vakta mat och leksaker', 'He can guard food and toys') },
      { id: 'home', station: 'yearDaily', label: l('Han behöver en trygg, van person', 'He needs a calm, experienced person') },
    ],
    firstWeek: [
      say(l('Tänk dig din första promenad med Silver. En cyklist susar förbi, och Silver kastar sig mot den och skäller.', 'Imagine your first walk with Silver. A cyclist rushes past, and Silver lunges and barks.')),
      fromProfile(s.care[1]!),
    ],
    yearDaily: [
      say(l('Tänk dig ett vanligt år med Silver. Han vill springa, simma och träna nosarbete med dig – och sedan ligga nära dig under en filt.', 'Imagine an ordinary year with Silver. He wants to run, swim and do nosework with you – and then lie close to you under a blanket.')),
      fromProfile(s.preferredHome),
    ],
    lifeChange: (y) => [say(l(`Tänk dig att det är ${y}. En ny partner flyttar in, med en tonåring och en hel del nya saker hemma.`, `Imagine it’s ${y}. A new partner moves in, with a teenager and a lot of new things at home.`)), fromProfile(s.care[2]!)],
    older: (age, y) => [
      say(l(`Tänk dig att det är ${y}. Silver är ungefär ${age} år. Skogen blir kortare promenader och filten i soffan blir viktigare. Veterinären uppskattar en behandling till 10 000 kronor.`, `Imagine it’s ${y}. Silver is about ${age}. The forest becomes shorter walks, and the blanket on the sofa matters more. The vet estimates a treatment at 10,000 kronor.`)),
    ],
  },
};

const useCurated = (dog: Dog, generic?: boolean) => (!generic ? curated[dog.id] : undefined);

/* ================= Generated scenes (any dog) ================= */

export function hesitationsFor(dog: Dog, generic?: boolean): Hesitation[] {
  const c = useCurated(dog, generic);
  if (c) return c.hesitations;
  const t = textOf(dog);
  const fromCare = t.care.slice(0, 3).map((line, i) => ({ id: `care${i}`, label: short(line), station: stationOf(dog.narrative.care_and_behavior[i] ?? '') }));
  return [...fromCare, { id: 'home', label: short(t.preferredHome), station: 'yearDaily' as DogStation }];
}

/** The profile line behind a hesitation (shown in the first-week scene when it belongs there). */
function careLineFor(dog: Dog, station: DogStation, hesitate?: string): L | undefined {
  const t = textOf(dog);
  const idx = hesitate?.startsWith('care') ? Number(hesitate.slice(4)) : -1;
  if (idx >= 0 && stationOf(dog.narrative.care_and_behavior[idx] ?? '') === station) return t.care[idx];
  const i = dog.narrative.care_and_behavior.findIndex((x) => stationOf(x) === station);
  return i >= 0 ? t.care[i] : undefined;
}

export function firstWeekScene(dog: Dog, hesitate?: string, generic?: boolean): Scene {
  const c = useCurated(dog, generic);
  if (c) return { beats: c.firstWeek };
  const n = dog.name;
  const fact = careLineFor(dog, 'firstWeek', hesitate) ?? textOf(dog).care[0] ?? textOf(dog).summary;
  const draft = l(
    `Tänk dig ${n}s första vecka hos dig. Det Hundstallet beskriver nedan händer en helt vanlig morgon – och det är du som står där.`,
    `Imagine ${n}’s first week with you. What Hundstallet describes below happens on a completely ordinary morning – and you’re the one standing there.`,
  );
  return { beats: [say(draft), fromProfile(fact)], spec: { station: 'firstWeek', facts: [fact], draft } };
}

export function yearScene(dog: Dog, generic?: boolean): Scene {
  const c = useCurated(dog, generic);
  if (c) return { beats: c.yearDaily };
  const n = dog.name;
  const acts = (dog.activities ?? []).map(activityText);
  const p = Cap(pronoun(dog));
  const wants = acts.length
    ? l(` ${p.sv} vill ha ${acts.map((a) => a.sv).join(' och ')}.`, ` ${p.en} wants ${acts.map((a) => a.en).join(' and ')}.`)
    : l('', '');
  const draft = l(`Tänk dig ett vanligt år med ${n}.${wants.sv}`, `Imagine an ordinary year with ${n}.${wants.en}`);
  const home = textOf(dog).preferredHome;
  const extra = careLineFor(dog, 'yearDaily');
  return { beats: [say(draft), fromProfile(home)], spec: { station: 'yearDaily', facts: [home, ...acts, ...(extra ? [extra] : [])], draft } };
}

const keyLabel: Record<CompatKey, L> = { children: l('Barn', 'Children'), dogs: l('Andra hundar', 'Other dogs'), cats: l('Katter', 'Cats') };

export function lifeScene(dog: Dog, year: number, generic?: boolean): Scene {
  const c = useCurated(dog, generic);
  if (c) return { beats: c.lifeChange(year) };
  const comp = dog.compatibility;
  const limited = (k: CompatKey) => comp[k].status === 'no' || comp[k].status === 'conditional';
  const key: CompatKey | null = limited('children') ? 'children' : limited('dogs') ? 'dogs' : comp.cats.status !== 'possible' ? 'cats' : null;
  const situations: Record<CompatKey | 'move', L> = {
    children: l(`Tänk dig att det är ${year}. En släkting flyttar in hos dig en period – med två små barn.`, `Imagine it’s ${year}. A relative moves in with you for a while – with two small children.`),
    dogs: l(`Tänk dig att det är ${year}. Du träffar någon ny – och hen har en egen hund.`, `Imagine it’s ${year}. You meet someone new – and they have a dog of their own.`),
    cats: l(`Tänk dig att det är ${year}. Du träffar någon ny – och hen har en katt.`, `Imagine it’s ${year}. You meet someone new – and they have a cat.`),
    move: l(`Tänk dig att det är ${year}. Du får ett nytt jobb och flyttar till en annan stad.`, `Imagine it’s ${year}. You get a new job and move to another city.`),
  };
  const draft = situations[key ?? 'move'];
  const cond = key ? conditionsOf(dog)[key] : undefined;
  const fact = key ? l(`${keyLabel[key].sv}: ${cond?.sv ?? compatLabel[comp[key].status].sv}`, `${keyLabel[key].en}: ${cond?.en ?? compatLabel[comp[key].status].en}`) : textOf(dog).preferredHome;
  return { beats: [say(draft), fromProfile(fact)], spec: { station: 'lifeChange', facts: [fact], draft } };
}

/** The older years, on the dog's own timeline: a dog who is already older gets there sooner. */
export function olderYear(dog: Dog, today: number) {
  return dog.profile.age.listed_years >= 6 ? today + 5 : today + 10;
}

export function olderScene(dog: Dog, age: number, year: number, generic?: boolean): Scene {
  const c = useCurated(dog, generic);
  if (c) return { beats: c.older(age, year) };
  const n = dog.name;
  const p = pronoun(dog);
  const big = dog.profile.weight.kg >= 30;
  const body = big
    ? l(`${Cap(p).sv} är fortfarande stor och tung, men orkar inte hoppa in i bilen själv längre.`, `${Cap(p).en}’s still big and heavy, but can no longer jump into the car alone.`)
    : l('Promenaderna blir kortare och vilan längre.', 'The walks get shorter and the rests longer.');
  const draft = l(`Tänk dig att det är ${year}. ${n} är ungefär ${age} år. ${body.sv}`, `Imagine it’s ${year}. ${n} is about ${age}. ${body.en}`);
  const vet = l('Veterinären uppskattar en behandling till 10 000 kronor.', 'The vet estimates a treatment at 10,000 kronor.');
  const extra = careLineFor(dog, 'older');
  return {
    beats: [say(draft), say(vet), ...(extra ? [fromProfile(extra)] : [])],
    spec: { station: 'older', facts: [l(`${dog.profile.weight.kg} kg`, `${dog.profile.weight.kg} kg`), ...(extra ? [extra] : [])], draft },
  };
}

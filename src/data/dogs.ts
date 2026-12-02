import raw from './dogs.json';
import { l, type L } from '../i18n/l10n';

/**
 * Hundstallet dog profiles (local snapshot, dogs.json from "dog information api/").
 * Not a live API. Facts only come from this file; nothing about a dog is invented.
 * Swedish texts below are translations of the dataset's English editorial paraphrase.
 */

export type CompatStatus = 'no' | 'possible' | 'conditional' | 'not_tested' | 'unknown';

export type CompatKey = 'children' | 'dogs' | 'cats';

interface Compat {
  status: CompatStatus;
  condition: string | null;
}

/**
 * Any dog from a Hundstallet-style dataset works: the app builds every screen and every Memory Echo
 * scene from these fields. Three demo dogs also have hand-polished Swedish text, scenes and photos.
 * Optional for new dogs: `narrative.sv` (Swedish text) and `media.images` (a photo URL).
 */
export interface Dog {
  id: string;
  name: string;
  source: { url: string; reviewed_on: string };
  profile: {
    breed: string[];
    sex: 'male' | 'female';
    age: { listed_years: number; exact_age_confirmed: boolean };
    weight: { kg: number; approximate: boolean };
    height_at_withers_cm: number;
    neutered: boolean;
    location: string;
  };
  compatibility: Record<CompatKey, Compat>;
  traits: string[];
  activities: string[];
  housing_environments: string[];
  owner_experience_tags: string[];
  narrative: {
    summary: string;
    care_and_behavior: string[];
    preferred_home: string;
    /** Swedish version, if the dataset has one (otherwise the English text is shown in both languages). */
    sv?: { summary?: string; care_and_behavior?: string[]; preferred_home?: string; compatibility?: Partial<Record<CompatKey, string>> };
  };
  media?: { images?: { url: string; alt?: string }[] };
  unknowns: Record<string, null>;
  data_quality: { issues: { code: string; detail: string }[] };
}

export const dataset = raw as unknown as { dataset_version: string; attribution: string; dogs: Dog[] };
export const dogs: Dog[] = dataset.dogs;
export const getDog = (id: string | undefined | null) => dogs.find((d) => d.id === id);

/** Translations of the dataset's editorial paraphrase (same meaning, nothing added). */
export interface DogText {
  summary: L;
  care: L[];
  preferredHome: L;
  breed: L;
  qualityNotes: L[];
}

/** Hand-checked Swedish for the three demo dogs. Other dogs: see textOf(). */
export const curatedText: Partial<Record<string, DogText>> = {
  greger: {
    breed: l('Blandras', 'Mixed breed'),
    summary: l(
      'Social, utåtriktad och entusiastisk när det gäller sällskap, godis och aktivitet utomhus.',
      'Social, outgoing and enthusiastic about company, treats and outdoor activity.',
    ),
    care: [
      l(
        'Behöver träna koppelvana, rumsrenhet och att hälsa utan att hoppa.',
        'Needs lead manners, house-training and practice greeting without jumping.',
      ),
      l(
        'Tycker inte om kloklippning, bad och borstning – mat och uppmuntran hjälper.',
        'Dislikes nail care, bathing and brushing; food and encouragement help.',
      ),
      l(
        'Växer fortfarande; aktiviteten ska passa hans utveckling utan att bli för mycket.',
        'Still growing; activity should suit his development without overexertion.',
      ),
    ],
    preferredHome: l(
      'Gärna på landet, helst med inhägnad trädgård. Ett friluftsinriktat hushåll med erfarenhet av aktiva hundar föredras.',
      'Countryside preferred, ideally an enclosed garden; outdoors-oriented household with active-dog experience preferred.',
    ),
    qualityNotes: [
      l('Åldern anges både som 1 år och 10 månader.', 'Age is listed both as 1 year and 10 months.'),
      l('Katter: inte testat.', 'Cats: not tested.'),
    ],
  },
  rut: {
    breed: l('Blandras', 'Mixed breed'),
    summary: l(
      'Tillgiven och social, men vill närma sig människor i sin egen takt. Kan vara försiktig på okända platser och fysiskt yvig när hon söker närhet.',
      'Affectionate and sociable, but wants to approach people at her own pace. May be cautious in unfamiliar places and physically boisterous when seeking closeness.',
    ),
    care: [
      l('Stor, stark hund med vallande/vaktande egenskaper.', 'Large, strong dog with herding/guardian characteristics.'),
      l('Hantering kräver tålamod och respekt för hennes gränser.', 'Handling needs patience and respect for her boundaries.'),
      l(
        'Nyklippt just nu; framöver behöver pälsen borstas, badas och klippas.',
        'Currently clipped short; future coat care includes brushing, bathing and clipping.',
      ),
    ],
    preferredHome: l(
      'Ett lugnt, stabilt hem på landet, gärna en gård, med utrymme och skogspromenader. Erfarenhet av vallande eller vaktande hundar efterfrågas.',
      'Quiet, stable countryside home, ideally a farm, with space and woodland walks. Experience with herding or guardian dogs requested.',
    ),
    qualityNotes: [
      l('Barn: skolålder och äldre; äldre barn föredras.', 'Children: school age and older; older children preferred.'),
      l('Katter: inte testat.', 'Cats: not tested.'),
    ],
  },
  silver: {
    breed: l('Pinscher', 'Pinscher'),
    summary: l(
      'Gillar skogspromenader, löpning, simning och att vila nära människor under en filt.',
      'Enjoys forest walks, running, swimming and resting close to people under a blanket.',
    ),
    care: [
      l('Har tränat lydnad, kommunikation och nosework.', 'Has practised obedience, communication and nosework.'),
      l(
        'Kan reagera på cyklister och skälla på vissa hundar. Uppmärksamhet och godis i god tid kan hjälpa vid möten.',
        'May react to passing cyclists and bark at some dogs. Early attention and treats can help with encounters.',
      ),
      l(
        'Kan vakta mat och leksaker mot människor och hundar; respektera hans utrymme.',
        'Can guard food and toys from people and dogs; respect his space.',
      ),
    ],
    preferredHome: l(
      'Ett aktivt men lugnt och förutsägbart hem med en tålmodig, trygg person som förutser svåra möten och gillar att träna tillsammans.',
      'An active but calm, predictable home with a patient, confident person who anticipates difficult encounters and enjoys joint training.',
    ),
    qualityNotes: [
      l(
        'Profilen kunde inte hämtas direkt utan granskades via ett indexerat resultat – kontrollera mot Hundstallet.',
        'The profile could not be fetched directly and was reviewed via an indexed result – check with Hundstallet.',
      ),
      l('Katter: okänt.', 'Cats: unknown.'),
    ],
  },
};

export const compatLabel: Record<CompatStatus, L> = {
  no: l('Nej', 'No'),
  possible: l('Kanske', 'Possibly'),
  conditional: l('Med villkor', 'With conditions'),
  not_tested: l('Inte testat', 'Not tested'),
  unknown: l('Okänt', 'Unknown'),
};

const curatedConditions: Partial<Record<string, Partial<Record<CompatKey, L>>>> = {
  greger: {
    children: l('Tonåringar, inte små barn.', 'Teenagers; not young children.'),
    dogs: l('En stabil hund av liknande storlek kan övervägas.', 'A stable dog of similar size may be considered.'),
  },
  rut: {
    children: l('Skolbarn och äldre; äldre barn föredras.', 'School-age children and older; older children preferred.'),
    dogs: l('Nej – ett hem utan andra hundar föredras.', 'No – a home without other dogs is preferred.'),
  },
  silver: {
    children: l('Hundvana tonåringar.', 'Dog-experienced teenagers.'),
    dogs: l(
      'Gemensamma promenader har fungerat på Hundstallet; att bo ihop är inte bekräftat.',
      'Shared walks have worked at the shelter; living together is not confirmed.',
    ),
  },
};

export const traitLabel: Record<string, L> = {
  active: l('aktiv', 'active'),
  playful: l('lekfull', 'playful'),
  food_motivated: l('matglad', 'food-motivated'),
  fun: l('rolig', 'fun'),
  calm: l('lugn', 'calm'),
  affectionate: l('tillgiven', 'affectionate'),
  loyal: l('lojal', 'loyal'),
  cuddly: l('kelig', 'cuddly'),
  sporty: l('sportig', 'sporty'),
};

export const unknownLabel: Record<string, L> = {
  alone_time_hours: l('Hur länge hunden kan vara ensam', 'How long the dog can be alone'),
  medical_history: l('Sjukdomshistorik', 'Medical history'),
  medications: l('Mediciner', 'Medications'),
  diet: l('Foder', 'Diet'),
  monthly_cost_sek: l('Kostnad per månad', 'Monthly cost'),
  exercise_minutes_per_day: l('Motionsbehov per dag', 'Daily exercise needs'),
  adoption_fee_sek: l('Adoptionsavgift', 'Adoption fee'),
  date_of_birth: l('Födelsedatum', 'Date of birth'),
};

/** Shown in the profile header: "3 år · Tik · ca 58 kg". */
export function dogFacts(dog: Dog, lang: 'sv' | 'en') {
  const p = dog.profile;
  const age = lang === 'sv' ? `${p.age.listed_years} år` : `${p.age.listed_years} ${p.age.listed_years === 1 ? 'year' : 'years'}`;
  const sex = p.sex === 'female' ? (lang === 'sv' ? 'Tik' : 'Female') : lang === 'sv' ? 'Hane' : 'Male';
  const weight = `${p.weight.approximate ? (lang === 'sv' ? 'ca ' : '~') : ''}${p.weight.kg} kg`;
  return { age, sex, weight, height: `${p.height_at_withers_cm} cm`, location: p.location };
}

/* ---------- Generic access: works for any dog in the dataset ---------- */

const breedSv: Record<string, string> = { 'mixed breed': 'Blandras' };
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** The dog's texts in both languages: hand-checked if we have them, else the dataset's own (sv if provided). */
export function textOf(dog: Dog): DogText {
  const curated = curatedText[dog.id];
  if (curated) return curated;
  const n = dog.narrative;
  const sv = n.sv ?? {};
  const breedEn = dog.profile.breed.map(cap).join(' / ');
  return {
    breed: l(dog.profile.breed.map((b) => breedSv[b.toLowerCase()] ?? cap(b)).join(' / '), breedEn),
    summary: l(sv.summary ?? n.summary, n.summary),
    care: n.care_and_behavior.map((c, i) => l(sv.care_and_behavior?.[i] ?? c, c)),
    preferredHome: l(sv.preferred_home ?? n.preferred_home, n.preferred_home),
    qualityNotes: dog.data_quality.issues.map((x) => l(x.detail, x.detail)),
  };
}

/** Conditions for living with children, dogs and cats, as written in the profile. */
export function conditionsOf(dog: Dog): Partial<Record<CompatKey, L>> {
  const curated = curatedConditions[dog.id];
  if (curated) return curated;
  const out: Partial<Record<CompatKey, L>> = {};
  for (const k of ['children', 'dogs', 'cats'] as const) {
    const c = dog.compatibility[k];
    if (c.condition) out[k] = l(dog.narrative.sv?.compatibility?.[k] ?? c.condition, c.condition);
  }
  return out;
}

/** Back-compat for the demo dogs' own scenes. */
export const compatCondition = curatedConditions as Record<'greger' | 'rut' | 'silver', Partial<Record<CompatKey, L>>>;
export const dogText = curatedText as Record<'greger' | 'rut' | 'silver', DogText>;

const cutOuts = new Set(['greger', 'rut', 'silver']);
/** A photo: the dataset's own image if it has one, our round cut-out for the demo dogs, else none. */
export function photoOf(dog: Pick<Dog, 'id'> & { media?: Dog['media'] }): string | null {
  return dog.media?.images?.[0]?.url ?? (cutOuts.has(dog.id) ? `/assets/dogs/${dog.id}.webp` : null);
}

/** "she" / "he", for scene text. */
export const pronoun = (dog: Dog) => (dog.profile.sex === 'female' ? l('hon', 'she') : l('han', 'he'));
export const possessive = (dog: Dog) => (dog.profile.sex === 'female' ? l('henne', 'her') : l('honom', 'him'));

/** Activity tags → words. Unknown tags are shown as written. */
export const activityLabel: Record<string, L> = {
  enriched_walks: l('promenader med något att upptäcka', 'walks with something to discover'),
  hobby_training: l('träning tillsammans', 'training together'),
  long_forest_walks: l('långa skogspromenader', 'long walks in the woods'),
  sofa_time: l('lugna stunder i soffan', 'quiet time on the sofa'),
};
export const activityText = (tag: string): L => activityLabel[tag] ?? l(tag.replace(/_/g, ' '), tag.replace(/_/g, ' '));

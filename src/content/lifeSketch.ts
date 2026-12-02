import { l, type L } from '../i18n/l10n';

/**
 * "A sketch of your life today" — six one-tap questions.
 * No typing, no account. Answers stay in this browser tab only.
 */

export type Rhythm = 'home' | 'hybrid' | 'away';
export type Home = 'city' | 'town' | 'countryside';
export type People = 'alone' | 'adults' | 'youngKids' | 'olderKids';
export type Experience = 'none' | 'childhood' | 'own';
export type Buffer = 'fine' | 'tight' | 'hard';
export type Horizon = 'stable' | 'changes' | 'unsure';

export interface Profile {
  rhythm?: Rhythm;
  home?: Home;
  people?: People;
  experience?: Experience;
  buffer?: Buffer;
  horizon?: Horizon;
}

export type ProfileKey = keyof Profile;

export interface SketchOption {
  id: string;
  label: L;
  hint?: L;
}

export interface SketchQuestion {
  key: ProfileKey;
  art: 'daily-routine' | 'life-fit' | 'memory-echo' | 'cost-care' | 'dog-sleeping' | 'moon-stars';
  prompt: L;
  why: L;
  options: SketchOption[];
}

export const sketchQuestions: SketchQuestion[] = [
  {
    key: 'rhythm',
    art: 'daily-routine',
    prompt: l('Hur ser en vanlig vardag ut för dig?', 'What does an ordinary weekday look like for you?'),
    why: l('En hund behöver komma ut flera gånger om dagen.', 'A dog needs to get outside several times a day.'),
    options: [
      { id: 'home', label: l('Mest hemma', 'Mostly at home'), hint: l('Distansjobb, studier eller ledig', 'Remote work, studies or time off') },
      { id: 'hybrid', label: l('Lite av båda', 'A bit of both'), hint: l('Vissa dagar hemma, vissa borta', 'Some days home, some away') },
      { id: 'away', label: l('Borta större delen av dagen', 'Away most of the day'), hint: l('8 timmar eller mer', '8 hours or more') },
    ],
  },
  {
    key: 'home',
    art: 'life-fit',
    prompt: l('Var bor du?', 'Where do you live?'),
    why: l('Hundar har olika behov av utrymme och lugn.', 'Dogs have different needs for space and calm.'),
    options: [
      { id: 'city', label: l('Lägenhet i stan', 'Apartment in the city') },
      { id: 'town', label: l('Hus eller radhus, stad eller förort', 'House, in a town or suburb') },
      { id: 'countryside', label: l('På landet', 'In the countryside') },
    ],
  },
  {
    key: 'people',
    art: 'memory-echo',
    prompt: l('Vem delar din vardag?', 'Who shares your everyday life?'),
    why: l('Fler händer hjälper – och vissa hundar passar bäst med äldre barn.', 'More hands help – and some dogs do best with older children.'),
    options: [
      { id: 'alone', label: l('Bara jag', 'Just me') },
      { id: 'adults', label: l('Partner eller andra vuxna', 'Partner or other adults') },
      { id: 'youngKids', label: l('Barn under 10 år', 'Children under 10') },
      { id: 'olderKids', label: l('Barn 10 år eller äldre', 'Children 10 or older') },
    ],
  },
  {
    key: 'experience',
    art: 'dog-sleeping',
    prompt: l('Har du levt med hund förut?', 'Have you lived with a dog before?'),
    why: l('Vissa omplaceringshundar behöver en van ägare.', 'Some rescue dogs need an experienced owner.'),
    options: [
      { id: 'none', label: l('Inte än', 'Not yet') },
      { id: 'childhood', label: l('Ja, i familjen när jag växte upp', 'Yes, in my family growing up') },
      { id: 'own', label: l('Ja, en egen hund', 'Yes, a dog of my own') },
    ],
  },
  {
    key: 'buffer',
    art: 'cost-care',
    prompt: l(
      'Om din hund behövde vård för 10 000 kr nästa månad – hur skulle det kännas?',
      'If your dog needed care costing 10,000 kr next month – how would that feel?',
    ),
    why: l('Oväntade veterinärkostnader hör till hundlivet.', 'Unexpected vet bills are part of life with a dog.'),
    options: [
      { id: 'fine', label: l('Det skulle gå', 'I could manage') },
      { id: 'tight', label: l('Möjligt, men det skulle bli tight', 'Possible, but tight') },
      { id: 'hard', label: l('Svårt just nu', 'Hard right now') },
    ],
  },
  {
    key: 'horizon',
    art: 'moon-stars',
    prompt: l('Hur stabila känns de närmaste åren?', 'How settled do the next few years feel?'),
    why: l('En hund kan leva i 10–15 år.', 'A dog can live 10–15 years.'),
    options: [
      { id: 'stable', label: l('Ganska stabila', 'Fairly settled') },
      { id: 'changes', label: l('Förändringar är troliga', 'Changes are likely'), hint: l('Flytt, jobb eller familj', 'A move, a job, family') },
      { id: 'unsure', label: l('Svårt att säga', 'Hard to say') },
    ],
  },
];

export const isProfileComplete = (p: Profile) => sketchQuestions.every((q) => p[q.key] !== undefined);

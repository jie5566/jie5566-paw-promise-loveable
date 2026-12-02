import type { Dog } from '../data/dogs';
import { textOf } from '../data/dogs';
import { fitNotes } from './dogFit';
import { firstWeekScene, hesitationsFor, lifeScene, olderScene, olderYear as olderYearOf, yearScene, type SceneSpec } from './dogScenes';
import { l, type L } from '../i18n/l10n';
import type { FactId } from './facts';
import type { Profile } from './lifeSketch';

/**
 * Memory Echo 2.0 — two conversations, one engine.
 *
 *   Route A · Explore my future (no dog):  inward. Motive → a dog's whole life
 *     (first week · first year · five years · ten years · an optional farewell) → back to today.
 *   Route B · Meet a dog:  every station is built from what Hundstallet documents about THIS dog,
 *     on the dog's real timeline (age now → older), checked against the person's own About-you answers.
 *
 * Each station opens with an imagined situation. Two stations (chosen from the person's own answers)
 * go deep with three layers — situation → feeling → value; the rest ask the situation only.
 * Back in today: their own words, up to two "mirrors" (two of their own statements side by side,
 * never a verdict), then a promise in their own words — which becomes the Memory Keepsake.
 *
 * Rules every line follows (Voice & Tone v1.0): future events are hypothetical ("Imagine…");
 * one question at a time; no praise loops, no guilt, no verdicts; "I don't know" and "not now"
 * are honest, good answers; facts only from sourced fact cards; dog facts only from the dog's profile.
 * Placeholders: {dog} / {Dog} = the dog's name or "the dog".
 */

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type Route = 'explore' | 'dog';
export type Layer = 'motive' | 'situation' | 'feeling' | 'value' | 'gate' | 'mirror' | 'promise';

export type Beat =
  | { kind: 'say'; text: L; dynamic?: boolean }
  | { kind: 'dog'; text: L }
  | { kind: 'fact'; id: FactId }
  /** Memory Keepsake moment: the person's words from today reappear as a card. */
  | { kind: 'keepsake'; words: string; year: number };

export interface Ask {
  id: string;
  /** Which intent set (conversation/intents.ts) understands free answers. Defaults to id. */
  intents?: string;
  layer?: Layer;
  prompt: L;
  options: { id: string; label: L }[];
}

export interface EchoCtx {
  profile: Profile;
  dog?: Dog;
  /** Chosen/understood answer per question id. */
  answers: Record<string, string>;
  /** The person's own words per question id (spoken, typed, or the card they tapped). */
  words: Record<string, string>;
  /** Ignore the demo dogs' hand-written scenes and generate from the profile (as for any new dog). */
  generic?: boolean;
}

export interface Step {
  layer: Layer;
  ask: (c: EchoCtx) => Ask;
  reply?: (c: EchoCtx, choice: string) => Beat[];
}

export type StationId = 'today' | 'meet' | 'firstWeek' | 'firstYear' | 'fiveYears' | 'tenYears' | 'farewell' | 'yearDaily' | 'lifeChange' | 'older' | 'back';

export interface Stage {
  id: StationId;
  route: Route;
  chapter: L;
  /** Imagined year, for the dog's age line. */
  year: number;
  imagined: boolean;
  season: Season;
  pose: 'walk' | 'rest';
  title: L;
  lead: (c: EchoCtx) => Beat[];
  /** A generated scene AI may rewrite (its draft is the first "say" line of the lead). */
  scene?: (c: EchoCtx) => SceneSpec | undefined;
  /** Built when the station starts, so it can depend on earlier answers. */
  steps: (c: EchoCtx) => Step[];
}

/** The real "today": the year and season the person is in right now. */
export const NOW = new Date();
export const TODAY = NOW.getFullYear();

const SEASONS: Season[] = ['winter', 'spring', 'summer', 'autumn'];
/** Swedish seasons by month: Dec–Feb winter, Mar–May spring, Jun–Aug summer, Sep–Nov autumn. */
export function seasonOf(date: Date = NOW): Season {
  return SEASONS[Math.floor(((date.getMonth() + 1) % 12) / 3)]!;
}
/** The season `steps` seasons after now, so the timeline moves on from the real moment. */
export const seasonAfter = (steps: number): Season => SEASONS[(SEASONS.indexOf(seasonOf()) + steps) % 4]!;
/** How far each station is from today, in seasons. */
const seasonStep: Record<StationId, number> = { today: 0, meet: 0, firstWeek: 0, back: 0, firstYear: 1, yearDaily: 1, fiveYears: 2, lifeChange: 2, tenYears: 3, older: 3, farewell: 3 };
export const TEN_YEARS_AGO = l('Det här sa du för tio år sedan.', 'You said this ten years ago.');
export const FIVE_YEARS_AGO = l('Det här sa du för fem år sedan.', 'You said this five years ago.');
export const BACK_TODAY_LINES = [l('Det är dina ord, inte mina.', 'Those are your words, not mine.')];

const say = (sv: string, en: string): Beat => ({ kind: 'say', text: l(sv, en) });
const quote = (sv: string, en: string): Beat => ({ kind: 'say', text: l(sv, en), dynamic: true });
const fact = (id: FactId): Beat => ({ kind: 'fact', id });
const dogSays = (text: L): Beat => ({ kind: 'dog', text });
const opt = (id: string, sv: string, en: string) => ({ id, label: l(sv, en) });
const unsure = opt('unsure', 'Jag vet inte än', 'I don’t know yet');

/** Keep quotes short and tidy. */
export function shortQuote(words: string | undefined, max = 90) {
  if (!words) return '';
  const t = words.trim().replace(/\s+/g, ' ').replace(/[.!?…]+$/, '');
  const w = t.charAt(0).toLocaleUpperCase() + t.slice(1);
  return w.length > max ? `${w.slice(0, max - 1).trimEnd()}…` : w;
}

const she = (c: EchoCtx) => (c.dog?.profile.sex === 'female' ? { sv: 'hon', en: 'she' } : c.dog ? { sv: 'han', en: 'he' } : { sv: 'den', en: 'it' });

export function dogAgeIn(dog: Dog | undefined, year: number) {
  if (!dog || year <= TODAY) return null;
  return dog.profile.age.listed_years + (year - TODAY);
}

/* =================== Shared acknowledgements (scripted fallback; AI may replace the first line) =================== */

const ack = {
  behavior: (choice: string): Beat[] => {
    if (choice === 'train') return [say('Små steg brukar vara de som håller.', 'Small steps tend to be the ones that last.')];
    if (choice === 'pro') return [say('Att be om hjälp i tid är en styrka.', 'Asking for help in time is a strength.')];
    if (choice === 'adapt') return [say('Det är ofta där det börjar – att se världen lite som {dog} gör.', 'That’s often where it starts – seeing the world a little the way {dog} does.')];
    if (choice === 'vague') return [say('Kanske. Det är ofta så det känns innan man står där.', 'Maybe. That’s often how it feels before you’re there.')];
    if (choice === 'unsure') return [say('Det är okej att inte veta. Ingen vet allt om en ny hund.', 'It’s okay not to know. Nobody knows everything about a new dog.')];
    return [say('Okej. Det tar jag med mig.', 'Okay. I’ll keep that with me.')];
  },
  time: (choice: string): Beat[] => {
    if (choice === 'help') return [say('Ett nätverk gör stor skillnad. Det är bra att veta vem man kan ringa innan man behöver.', 'A network makes a big difference. It helps to know who to call before you need to.')];
    if (choice === 'pay') return [say('Det fungerar för många. Det blir också en fast kostnad.', 'That works for many people. It also becomes a fixed cost.')];
    if (choice === 'change') return [say('Då är det din tid som får flytta på sig. Hundar räknar tid i promenader, inte i timmar.', 'Then it’s your time that moves. Dogs count time in walks, not hours.')];
    if (choice === 'vague') return [say('Kanske. Det är ofta så det känns innan man står där.', 'Maybe. That’s often how it feels before you’re there.')];
    if (choice === 'unsure') return [say('Det är ett ärligt svar.', 'That’s an honest answer.')];
    return [say('Okej. Det låter som en början.', 'Okay. That sounds like a start.')];
  },
  money: (choice: string): Beat[] => {
    if (choice === 'covered') return [say('Kolla gärna vad försäkringen faktiskt täcker – självrisk och undantag brukar överraska.', 'It’s worth checking what the insurance actually covers – excesses and exclusions tend to surprise people.'), fact('insurance')];
    if (choice === 'stretched') return [say('Det är ärligt. Lite undanlagt varje månad brukar göra en sådan dag lättare.', 'That’s honest. A little put aside each month tends to make a day like that easier.'), fact('costReal')];
    if (choice === 'wait') return [say('Många gör så när pengarna inte räcker till. En liten buffert kan göra att man slipper välja.', 'Many people do that when money is short. A small buffer can mean not having to choose.'), fact('postponedCare')];
    if (choice === 'vague') return [say('Kanske. Det är ofta så det känns innan räkningen ligger där.', 'Maybe. That’s often how it feels before the bill is there.')];
    if (choice === 'unsure') return [say('Det är okej. Just därför är det bra att tänka på det nu.', 'That’s okay. That’s exactly why it helps to think about it now.')];
    return [say('Okej. Det är något att räkna på i lugn och ro.', 'Okay. That’s something to work out calmly.')];
  },
  life: (choice: string): Beat[] => {
    if (choice === 'rearrange') return [say('Det tar tid, men det går. En flytt är stor för en hund också.', 'It takes time, but it can be done. A move is big for a dog too.')];
    if (choice === 'help') return [say('Nätverket behöver finnas innan det behövs.', 'The network needs to exist before it’s needed.')];
    if (choice === 'doubt') return [say('Det är ett modigt svar. Många har tänkt samma sak – det gör ingen till en dålig människa.', 'That’s a brave answer. Many people have thought the same – it doesn’t make anyone a bad person.'), fact('consideredRehoming')];
    if (choice === 'vague') return [say('Kanske. Det är svårt att se så långt fram.', 'Maybe. It’s hard to see that far ahead.')];
    if (choice === 'unsure') return [say('Det är svårt att veta i förväg. Det är okej.', 'It’s hard to know in advance. That’s okay.')];
    return [say('Okej. Det tar jag med mig.', 'Okay. I’ll keep that with me.')];
  },
  /** Feeling and value layers: the person's words matter more than any scripted line. */
  heard: (choice: string): Beat[] =>
    choice === 'unsure'
      ? [say('Det får vara oklart en stund.', 'It can stay unclear for a while.')]
      : [say('Tack. Det tar jag med mig.', 'Thank you. I’ll keep that with me.')],
};

/* =================== Options =================== */

const behaviorOptions = [
  opt('train', 'Ta det lugnt och träna i små steg', 'Take it calmly and train in small steps'),
  opt('pro', 'Ringa någon som kan hundar', 'Call someone who knows dogs'),
  opt('adapt', 'Ändra min dag och ge {dog} tid', 'Change my day and give {dog} time'),
  opt('vague', 'Det löser sig', 'It’ll work out'),
  unsure,
];
const timeOptions = [
  opt('help', 'Någon i min närhet hjälper till', 'Someone close to me helps'),
  opt('pay', 'Hundrastare, hundvakt eller dagis', 'A dog walker, sitter or daycare'),
  opt('change', 'Jag ändrar mina egna planer', 'I change my own plans'),
  opt('vague', 'Jag löser det på något sätt', 'I’d figure it out somehow'),
  unsure,
];
const lifeOptions = [
  opt('rearrange', 'Vi bygger om vardagen runt {dog}', 'We rebuild our days around {dog}'),
  opt('help', 'Vi ber om hjälp', 'We ask for help'),
  opt('doubt', 'Jag är inte säker på att det skulle gå', 'I’m not sure it would work'),
  opt('vague', 'Det löser sig', 'It would sort itself out'),
  unsure,
];
const moneyOptions = [
  opt('covered', 'Försäkring och sparpengar', 'Insurance and savings'),
  opt('stretched', 'Det blir tufft, men vi löser det', 'It would be tough, but we’d manage'),
  opt('wait', 'Vi skulle nog vänta och se', 'We’d probably wait and see'),
  opt('vague', 'Det ordnar sig nog', 'It would work out'),
  unsure,
];

/* =================== Route A · Explore my future =================== */

const todayA: Stage = {
  id: 'today',
  route: 'explore',
  chapter: l('I dag', 'Today'),
  year: TODAY,
  imagined: false,
  season: 'spring',
  pose: 'walk',
  title: l('Varför en hund?', 'Why a dog?'),
  lead: () => [
    say('Hej. Jag är du – från en möjlig framtid.', 'Hi. I’m you – from a possible future.'),
    say('Inget av det jag säger har hänt. Det är bara ett sätt det skulle kunna bli.', 'Nothing I say has happened. It’s just one way things could go.'),
    say('Vi börjar med dig, inte med hunden.', 'Let’s start with you, not the dog.'),
  ],
  steps: () => [whyStep(), pictureStep, worryStep],
};

function whyStep(withDog = false): Step {
  return {
    layer: 'motive',
    ask: () => ({
      id: 'why',
      layer: 'motive',
      prompt: withDog
        ? l('Vad får dig att vilja ha en hund i ditt liv – och varför just {dog}?', 'What makes you want a dog in your life – and why {dog}?')
        : l('Vad får dig att vilja ha en hund i ditt liv?', 'What makes you want a dog in your life?'),
      options: [
        opt('company', 'Sällskap', 'Company'),
        opt('family', 'Familjen', 'Family'),
        opt('outdoors', 'Mer tid ute', 'More time outside'),
        opt('comfort', 'Någon som väntar när jag kommer hem', 'Someone waiting when I get home'),
        unsure,
      ],
    }),
    reply: (_c, choice) => {
      if (choice === 'company') return [say('Sällskap. Det är det de flesta svarar.', 'Company. That’s what most people say.'), fact('companionship')];
      if (choice === 'family') return [say('Familjen. Då blir det en hund för fler än dig.', 'Family. Then it’s a dog for more people than just you.')];
      if (choice === 'outdoors') return [say('Mer tid ute. En hund kommer att hålla dig till det – i alla väder.', 'More time outside. A dog will hold you to that – in every weather.')];
      if (choice === 'comfort') return [say('Någon som väntar när du kommer hem. Det förstår jag.', 'Someone waiting when you get home. I understand that.')];
      if (choice === 'unsure') return [say('Det är okej att inte veta exakt. Vi kan ta reda på det på vägen.', 'It’s okay not to know exactly. We can find out along the way.')];
      return [say('Tack. Det tar jag med mig.', 'Thank you. I’ll keep that with me.')];
    },
  };
}

const pictureStep: Step = {
  layer: 'motive',
  ask: () => ({
    id: 'picture',
    layer: 'motive',
    prompt: l('Blunda en sekund. Vad ser du framför dig – du och en hund, en helt vanlig dag?', 'Close your eyes for a second. What do you see – you and a dog, on a completely ordinary day?'),
    options: [
      opt('forest', 'En lång promenad i skogen', 'A long walk in the forest'),
      opt('sofa', 'Soffan, och en hund som ligger nära', 'The sofa, and a dog lying close'),
      opt('door', 'Någon som möter mig i dörren', 'Someone meeting me at the door'),
      opt('together', 'Hela familjen och hunden tillsammans', 'The whole family and the dog together'),
      unsure,
    ],
  }),
  reply: (_c, choice) =>
    choice === 'unsure'
      ? [say('Bilden får växa fram. Vi tar med oss det du har.', 'The picture can grow. We’ll take what you have.')]
      : [say('Den bilden tar vi med oss. Vi ska se hur den ser ut en regnig tisdag också.', 'We’ll take that picture with us. We’ll see what it looks like on a rainy Tuesday too.')],
};

const worryStep: Step = {
  layer: 'motive',
  ask: () => ({
    id: 'worry',
    layer: 'motive',
    prompt: l('Och om du är ärlig – vad oroar dig mest?', 'And if you’re honest – what worries you most?'),
    options: [
      opt('time', 'Att tiden inte räcker', 'That there won’t be enough time'),
      opt('money', 'Pengarna', 'The money'),
      opt('life', 'Att livet förändras', 'That life will change'),
      opt('behavior', 'Att jag inte vet hur man gör', 'That I won’t know what to do'),
      opt('none', 'Inget särskilt just nu', 'Nothing in particular right now'),
    ],
  }),
  reply: (_c, choice) =>
    choice === 'none'
      ? [say('Okej. Då ser vi om något dyker upp på vägen.', 'Okay. Then let’s see if anything turns up along the way.')]
      : [say('Tack för att du säger det. Där tittar vi lite närmare.', 'Thank you for saying it. That’s where we’ll look a little closer.')],
};

/* Feeling / value steps (shared shape; prompts differ per station) */
function layerStep(id: string, layer: 'feeling' | 'value', prompt: L, options: { id: string; label: L }[]): Step {
  return { layer, ask: () => ({ id, layer, prompt, options: [...options, unsure] }), reply: (_c, choice) => ack.heard(choice) };
}

const firstWeekA: Stage = {
  id: 'firstWeek',
  route: 'explore',
  chapter: l('Första veckan', 'The first week'),
  year: TODAY,
  imagined: true,
  season: 'spring',
  pose: 'walk',
  title: l('Allt är nytt', 'Everything is new'),
  lead: () => [
    say(
      'Tänk dig den första veckan. Den andra natten gnyr hunden i hallen, och på morgonen har den kissat på mattan. Du ska till jobbet om en timme.',
      'Imagine the first week. On the second night the dog whimpers in the hall, and in the morning there’s a puddle on the rug. You have to leave for work in an hour.',
    ),
    fact('aloneTraining'),
  ],
  steps: (c) => [
    { layer: 'situation', ask: () => ({ id: 'behavior', layer: 'situation', prompt: l('Vad gör du den morgonen?', 'What do you do that morning?'), options: behaviorOptions }), reply: (_c, ch) => ack.behavior(ch) },
    ...(isDeep('firstWeek', c)
      ? [
          layerStep('firstWeek.feel', 'feeling', l('Och inombords – vad säger du till dig själv den morgonen?', 'And inside – what do you tell yourself that morning?'), [
            opt('calm', 'Det här går över, vi lär oss', 'This will pass, we’re learning'),
            opt('stress', 'Vad har jag gett mig in på?', 'What have I got myself into?'),
            opt('guilt', 'Jag räcker inte till', 'I’m not enough'),
          ]),
          layerStep('firstWeek.value', 'value', l('Hur mycket tålamod tror du att du har att ge – de första månaderna?', 'How much patience do you think you have to give – in the first months?'), [
            opt('plenty', 'Mycket – det får ta tid', 'A lot – it can take time'),
            opt('some', 'En del, om jag får hjälp', 'Some, if I get help'),
            opt('little', 'Mindre än jag skulle vilja', 'Less than I’d like'),
          ]),
        ]
      : []),
  ],
};

const firstYearA: Stage = {
  id: 'firstYear',
  route: 'explore',
  chapter: l('Första året', 'The first year'),
  year: TODAY + 1,
  imagined: true,
  season: 'summer',
  pose: 'walk',
  title: l('När det nya har lagt sig', 'When the newness wears off'),
  lead: () => [
    say(
      'Tänk dig att ett år har gått. En regnig måndag klockan sex ska hunden ut – och samma dag frågar en vän om ni ska åka bort en helg.',
      'Imagine a year has passed. On a rainy Monday at six the dog needs to go out – and the same day a friend asks if you want to go away for a weekend.',
    ),
    fact('walkEverySix'),
  ],
  steps: (c) => [
    { layer: 'situation', ask: () => ({ id: 'time', layer: 'situation', prompt: l('Hur löser du både regnmorgnarna och helgresan?', 'How do you handle both the rainy mornings and the weekend trip?'), options: timeOptions }), reply: (_c, ch) => ack.time(ch) },
    ...(isDeep('firstYear', c)
      ? [
          layerStep('firstYear.feel', 'feeling', l('Om resan får vänta – hur känns det?', 'If the trip has to wait – how does that feel?'), [
            opt('fine', 'Helt okej, det är värt det', 'Fine, it’s worth it'),
            opt('mixed', 'Lite sorgligt, men okej', 'A bit sad, but okay'),
            opt('heavy', 'Det skulle skava', 'It would chafe'),
          ]),
          layerStep('firstYear.value', 'value', l('Vilken frihet skulle du kunna byta – och vilken vill du inte släppa?', 'Which freedom could you trade – and which one won’t you let go of?'), [
            opt('travel', 'Resor kan bli färre', 'Fewer trips is fine'),
            opt('evenings', 'Spontana kvällar', 'Spontaneous evenings'),
            opt('sleep', 'Sovmorgnar', 'Lie-ins'),
            opt('keep', 'Jag vill inte släppa något än', 'I don’t want to let go of anything yet'),
          ]),
        ]
      : []),
  ],
};

function lifeSituationA(p: Profile): L {
  if (p.people === 'alone') return l('Du har träffat någon, och ni ska flytta ihop – till hens lägenhet.', 'You’ve met someone, and you’re moving in together – into their flat.');
  if (p.horizon === 'changes') return l('Du har fått ett nytt jobb i en annan stad, med längre dagar.', 'You’ve got a new job in another city, with longer days.');
  if (p.people === 'youngKids') return l('Barnen är större, schemat är fullt varje kväll.', 'The children are older, and every evening is booked.');
  return l('Ni flyttar till en mindre bostad, närmare jobbet.', 'You move to a smaller home, closer to work.');
}

const fiveYearsA: Stage = {
  id: 'fiveYears',
  route: 'explore',
  chapter: l('Om fem år', 'In five years'),
  year: TODAY + 5,
  imagined: true,
  season: 'autumn',
  pose: 'walk',
  title: l('Livet förändras', 'Life changes'),
  lead: (c) => {
    const w = shortQuote(c.words.why);
    const s = lifeSituationA(c.profile);
    return [
      ...(w ? [quote(`I dag sa du: ”${w}”. Det håller vi fast vid.`, `Today you said: “${w}”. Let’s hold on to that.`)] : []),
      { kind: 'say', text: l(`Tänk dig att det är ${TODAY + 5}. ${s.sv}`, `Imagine it’s ${TODAY + 5}. ${s.en}`) },
      fact('rehomingReasons'),
    ];
  },
  steps: (c) => [
    { layer: 'situation', ask: () => ({ id: 'life', layer: 'situation', prompt: l('Vad händer med hundens vardag då?', 'What happens to the dog’s days then?'), options: lifeOptions }), reply: (_c, ch) => ack.life(ch) },
    ...(isDeep('fiveYears', c)
      ? [
          layerStep('fiveYears.feel', 'feeling', l('Om den nya vardagen inte riktigt har plats för en hund – vad händer i dig då?', 'If the new everyday life doesn’t quite have room for a dog – what happens inside you?'), [
            opt('fight', 'Jag skulle kämpa för att få det att gå', 'I’d fight to make it work'),
            opt('torn', 'Jag skulle känna mig sliten mellan två håll', 'I’d feel torn in two'),
            opt('doubt', 'Jag vet inte om jag skulle orka', 'I don’t know if I’d have the strength'),
          ]),
          layerStep('fiveYears.value', 'value', l('Vad betyder det för dig att hålla ett löfte till ett djur – när livet ändrar sig?', 'What does keeping a promise to an animal mean to you – when life changes?'), [
            opt('always', 'Att hunden följer med, vad som än händer', 'The dog comes along, whatever happens'),
            opt('plan', 'Att ha en plan B innan det behövs', 'Having a plan B before it’s needed'),
            opt('honest', 'Att vara ärlig i tid om det inte går', 'Being honest in time if it can’t work'),
          ]),
        ]
      : []),
  ],
};

const tenYearsA: Stage = {
  id: 'tenYears',
  route: 'explore',
  chapter: l('Om tio år', 'In ten years'),
  year: TODAY + 10,
  imagined: true,
  season: 'winter',
  pose: 'rest',
  title: l('Hunden blir gammal', 'The dog grows old'),
  lead: (c) => keepsakeBeats(c, 10).concat([
    say(
      `Tänk dig att det är ${TODAY + 10}. Hunden är gammal nu. Den går långsamt, sover mer – och veterinären uppskattar en behandling till 10 000 kronor.`,
      `Imagine it’s ${TODAY + 10}. The dog is old now. Slower, sleeping more – and the vet estimates a treatment at 10,000 kronor.`,
    ),
    fact('vetBuffer'),
  ]),
  steps: (c) => [
    { layer: 'situation', ask: () => ({ id: 'money', layer: 'situation', prompt: l('Hur skulle vi lösa det, utan att vänta med vården?', 'How would we handle it, without delaying care?'), options: moneyOptions }), reply: (_c, ch) => ack.money(ch) },
    ...(isDeep('tenYears', c)
      ? [
          layerStep('tenYears.feel', 'feeling', l('Att leva med en hund som blir långsammare – hur tror du att det känns?', 'Living with a dog who’s slowing down – how do you think that feels?'), [
            opt('tender', 'Ömt – vi har varit med om mycket', 'Tender – we’ve been through a lot'),
            opt('sad', 'Sorgligt, men fint', 'Sad, but beautiful'),
            opt('hard', 'Tungt', 'Heavy'),
          ]),
          layerStep('tenYears.value', 'value', l('Vad vill du att den hunden ska ha fått, när du ser tillbaka?', 'What do you want that dog to have had, when you look back?'), [
            opt('time', 'Tid med mig', 'Time with me'),
            opt('safe', 'Ett tryggt hem hela livet', 'A safe home all its life'),
            opt('joy', 'Glädje, varje dag', 'Joy, every day'),
          ]),
        ]
      : []),
  ],
};

const farewellA: Stage = {
  id: 'farewell',
  route: 'explore',
  chapter: l('Ett avsked', 'A goodbye'),
  year: TODAY + 12,
  imagined: true,
  season: 'winter',
  pose: 'rest',
  title: l('En dag säger man hejdå', 'One day you say goodbye'),
  lead: () => [say('Det här steget är svårare. Det handlar om att en dag säga hejdå.', 'This step is harder. It’s about one day saying goodbye.')],
  steps: () => [
    {
      layer: 'gate',
      ask: () => ({
        id: 'farewell.gate',
        layer: 'gate',
        prompt: l('Vill du ta det steget, eller hoppa över det?', 'Would you like to take that step, or skip it?'),
        options: [opt('go', 'Ja, jag vill', 'Yes, I would'), opt('skip', 'Hoppa över', 'Skip it')],
      }),
      reply: (_c, choice) => (choice === 'skip' ? [say('Det är helt okej. Vi går tillbaka till i dag.', 'That’s completely fine. Let’s go back to today.')] : []),
    },
    layerStep('farewell.value', 'value', l('När den dagen kommer – vad hoppas du att du kan säga till dig själv?', 'When that day comes – what do you hope you can tell yourself?'), [
      opt('gave', 'Att jag gav det jag kunde', 'That I gave what I could'),
      opt('whole', 'Att vi höll ihop hela vägen', 'That we stayed together all the way'),
      opt('honest', 'Att jag valde ärligt, från början', 'That I chose honestly, from the start'),
    ]),
  ],
};

/* =================== Route B · Meet a dog =================== */

const meetB: Stage = {
  id: 'meet',
  route: 'dog',
  chapter: l('I dag', 'Today'),
  year: TODAY,
  imagined: false,
  season: 'spring',
  pose: 'walk',
  title: l('Du och {Dog}', 'You and {Dog}'),
  lead: (c) => [
    say('Hej. Jag är du – från en möjlig framtid.', 'Hi. I’m you – from a possible future.'),
    say('Inget av det jag säger har hänt. Det är bara ett sätt det skulle kunna bli.', 'Nothing I say has happened. It’s just one way things could go.'),
    say('Du funderar på {Dog}. Allt jag säger om {dog} kommer från Hundstallets profil.', 'You’re thinking about {Dog}. Everything I say about {dog} comes from Hundstallet’s profile.'),
    dogSays(textOf(c.dog!).summary),
  ],
  steps: (c) => [
    whyStep(true),
    {
      layer: 'motive',
      ask: () => ({
        id: 'hesitate',
        layer: 'motive',
        prompt: l('Är det något i Hundstallets beskrivning av {dog} som får dig att tveka?', 'Is there anything in Hundstallet’s description of {dog} that makes you hesitate?'),
        options: [...hesitationsFor(c.dog!, c.generic).map(({ id, label }) => ({ id, label })), opt('none', 'Nej, inget än', 'No, nothing yet')],
      }),
      reply: (_c, choice) =>
        choice === 'none'
          ? [say('Okej. Då tittar vi på hur det skulle se ut i vardagen.', 'Okay. Then let’s look at what it would be like day to day.')]
          : [say('Bra att du säger det. Det tittar vi närmare på.', 'Good that you say it. We’ll look closer at that.')],
    },
  ],
};

const firstWeekB: Stage = {
  id: 'firstWeek',
  route: 'dog',
  chapter: l('Första veckan', 'The first week'),
  year: TODAY,
  imagined: true,
  season: 'spring',
  pose: 'walk',
  title: l('{Dog} kommer hem', '{Dog} comes home'),
  lead: (c) => firstWeekScene(c.dog!, c.answers.hesitate, c.generic).beats,
  scene: (c) => firstWeekScene(c.dog!, c.answers.hesitate, c.generic).spec,
  steps: (c) => [
    { layer: 'situation', ask: () => ({ id: 'behavior', layer: 'situation', prompt: l('Vad gör du då?', 'What do you do then?'), options: behaviorOptions }), reply: (_c, ch) => ack.behavior(ch) },
    ...(isDeep('firstWeek', c)
      ? [
          layerStep('firstWeek.feel', 'feeling', l('Hur känns det i dig, i just den stunden?', 'How does it feel inside you, in that moment?'), [
            opt('calm', `Lugnt – ${she(c).sv} är ny här`, `Calm – ${she(c).en}’s new here`),
            opt('stress', 'Stressat', 'Stressful'),
            opt('guilt', 'Jag blir osäker på mig själv', 'I start doubting myself'),
          ]),
          layerStep('firstWeek.value', 'value', l('Hur länge är du beredd att ge {dog} tid att landa – om det tar månader?', 'How long are you ready to give {dog} to settle in – if it takes months?'), [
            opt('long', 'Så länge det behövs', 'As long as it takes'),
            opt('months', 'Några månader', 'A few months'),
            opt('help', 'Om jag får hjälp på vägen', 'If I get help along the way'),
          ]),
        ]
      : []),
  ],
};

const yearDailyB: Stage = {
  id: 'yearDaily',
  route: 'dog',
  chapter: l('Ett vanligt år', 'An ordinary year'),
  year: TODAY + 1,
  imagined: true,
  season: 'summer',
  pose: 'walk',
  title: l('Vardagen med {Dog}', 'Everyday life with {Dog}'),
  lead: (c) => [...yearScene(c.dog!, c.generic).beats, fact('walkEverySix')],
  scene: (c) => yearScene(c.dog!, c.generic).spec,
  steps: (c) => [
    {
      layer: 'situation',
      ask: () => ({ id: 'time', layer: 'situation', prompt: l(`Hur skulle en vanlig vecka se ut, så att {dog} får det ${she(c).sv} behöver?`, `What would an ordinary week look like, so {dog} gets what ${she(c).en} needs?`), options: timeOptions }),
      reply: (_c, ch) => ack.time(ch),
    },
    ...(isDeep('yearDaily', c)
      ? [
          layerStep('yearDaily.feel', 'feeling', l('Hur känns den veckan för dig – mest glädje, eller mest måste?', 'How does that week feel to you – mostly joy, or mostly have-to?'), [
            opt('joy', 'Mest glädje', 'Mostly joy'),
            opt('both', 'Lite av båda', 'A bit of both'),
            opt('must', 'Mest måste', 'Mostly have-to'),
          ]),
          layerStep('yearDaily.value', 'value', l('Vad i din vardag i dag skulle behöva flytta på sig för {dog}?', 'What in your life today would need to make room for {dog}?'), [
            opt('evenings', 'Mina kvällar', 'My evenings'),
            opt('travel', 'Resor', 'Travel'),
            opt('work', 'Mitt sätt att jobba', 'The way I work'),
            opt('home', 'Var jag bor', 'Where I live'),
          ]),
        ]
      : []),
  ],
};

const lifeChangeB: Stage = {
  id: 'lifeChange',
  route: 'dog',
  chapter: l('Om fem år', 'In five years'),
  year: TODAY + 5,
  imagined: true,
  season: 'autumn',
  pose: 'walk',
  title: l('När livet förändras', 'When life changes'),
  lead: (c) => {
    const w = shortQuote(c.words.why);
    return [...(w ? [quote(`I dag sa du: ”${w}”. Det håller vi fast vid.`, `Today you said: “${w}”. Let’s hold on to that.`)] : []), ...lifeScene(c.dog!, TODAY + 5, c.generic).beats, fact('rehomingReasons')];
  },
  scene: (c) => lifeScene(c.dog!, TODAY + 5, c.generic).spec,
  steps: (c) => [
    { layer: 'situation', ask: () => ({ id: 'life', layer: 'situation', prompt: l('Vad händer med {dog} då?', 'What happens to {dog} then?'), options: lifeOptions }), reply: (_c, ch) => ack.life(ch) },
    ...(isDeep('lifeChange', c)
      ? [
          layerStep('lifeChange.feel', 'feeling', l('Om du måste välja mellan vad {dog} behöver och någon du tycker om – vad händer i dig?', 'If you had to choose between what {dog} needs and someone you care about – what happens inside you?'), [
            opt('torn', 'Jag skulle känna mig sliten mellan två håll', 'I’d feel torn in two'),
            opt('firm', 'Jag står upp för {dog}', 'I stand up for {dog}'),
            opt('doubt', 'Jag vet inte vad jag skulle välja', 'I don’t know what I’d choose'),
          ]),
          layerStep('lifeChange.value', 'value', l('Vad betyder det för dig att hålla ett löfte till {dog} – när livet ändrar sig?', 'What does keeping a promise to {dog} mean to you – when life changes?'), [
            opt('always', '{Dog} följer med, vad som än händer', '{Dog} comes along, whatever happens'),
            opt('plan', 'Att ha en plan B innan det behövs', 'Having a plan B before it’s needed'),
            opt('honest', 'Att vara ärlig i tid om det inte går', 'Being honest in time if it can’t work'),
          ]),
        ]
      : []),
  ],
};

const olderYear = (dog: Dog) => olderYearOf(dog, TODAY);

const olderB: Stage = {
  id: 'older',
  route: 'dog',
  chapter: l('Äldre år', 'Older years'),
  year: TODAY + 10,
  imagined: true,
  season: 'winter',
  pose: 'rest',
  title: l('{Dog} blir gammal', '{Dog} grows old'),
  lead: (c) => {
    const y = olderYear(c.dog!);
    const age = dogAgeIn(c.dog, y) ?? 0;
    return [...keepsakeBeats(c, y - TODAY), ...olderScene(c.dog!, age, y, c.generic).beats, fact('vetBuffer')];
  },
  scene: (c) => {
    const y = olderYear(c.dog!);
    return olderScene(c.dog!, dogAgeIn(c.dog, y) ?? 0, y, c.generic).spec;
  },
  steps: (c) => [
    { layer: 'situation', ask: () => ({ id: 'money', layer: 'situation', prompt: l('Hur skulle vi lösa det, utan att vänta med vården?', 'How would we handle it, without delaying care?'), options: moneyOptions }), reply: (_c, ch) => ack.money(ch) },
    ...(isDeep('older', c)
      ? [
          layerStep('older.feel', 'feeling', l('Att leva med {dog} när {dog} blir långsammare – hur tror du att det känns?', 'Living with {dog} as {dog} slows down – how do you think that feels?'), [
            opt('tender', 'Ömt – vi har varit med om mycket', 'Tender – we’ve been through a lot'),
            opt('sad', 'Sorgligt, men fint', 'Sad, but beautiful'),
            opt('hard', 'Tungt', 'Heavy'),
          ]),
          layerStep('older.value', 'value', l('Vad vill du att {dog} ska ha fått, när du ser tillbaka?', 'What do you want {dog} to have had, when you look back?'), [
            opt('time', 'Tid med mig', 'Time with me'),
            opt('safe', 'Ett tryggt hem resten av livet', 'A safe home for the rest of life'),
            opt('joy', 'Glädje, varje dag', 'Joy, every day'),
          ]),
        ]
      : []),
  ],
};

/* =================== Memory Keepsake moment =================== */

function keepsakeBeats(c: EchoCtx, yearsLater: number): Beat[] {
  const why = shortQuote(c.words.why, 120);
  if (!why) return [];
  return [{ kind: 'keepsake', words: why, year: TODAY }, { kind: 'say', text: yearsLater >= 10 ? TEN_YEARS_AGO : FIVE_YEARS_AGO }];
}

/* =================== Which stations go deep =================== */

const DEEP_CANDIDATES: Record<Route, StationId[]> = {
  explore: ['firstWeek', 'firstYear', 'fiveYears', 'tenYears'],
  dog: ['firstWeek', 'yearDaily', 'lifeChange', 'older'],
};

function deepScore(id: StationId, c: EchoCtx): number {
  const p = c.profile;
  const a = c.answers;
  if (!c.dog) {
    if (id === 'firstWeek') return (p.experience === 'none' ? 2 : 0) + (p.rhythm === 'away' ? 1 : 0) + (a.worry === 'behavior' ? 3 : 0);
    if (id === 'firstYear') return (p.rhythm === 'away' ? 2 : p.rhythm === 'hybrid' ? 1 : 0) + (a.worry === 'time' ? 3 : 0) + (a.why === 'outdoors' || a.why === 'comfort' ? 1 : 0);
    if (id === 'fiveYears') return (p.horizon === 'changes' ? 2 : p.horizon === 'unsure' ? 1 : 0) + (a.worry === 'life' ? 3 : 0);
    if (id === 'tenYears') return (p.buffer === 'hard' ? 2 : p.buffer === 'tight' ? 1 : 0) + (a.worry === 'money' ? 3 : 0) + 0.5;
    return 0;
  }
  // Any dog: the person's situation against the dog's documented needs, plus what they hesitated about.
  const fit = new Set(fitNotes(c.dog, p).map((f) => f.id));
  const hes = hesitationsFor(c.dog, c.generic).find((x) => x.id === a.hesitate)?.station;
  const big = c.dog.profile.weight.kg >= 30;
  if (id === 'firstWeek') return (p.experience === 'none' ? 2 : 0) + (fit.has('experience') ? 1 : 0) + (hes === 'firstWeek' ? 3 : 0);
  if (id === 'yearDaily') return (p.rhythm === 'away' ? 2 : 0) + (fit.has('home') ? 2 : 0) + (hes === 'yearDaily' ? 3 : 0);
  if (id === 'lifeChange') return (fit.has('children') ? 3 : 0) + (p.horizon === 'changes' || p.horizon === 'unsure' ? 2 : 0) + (hes === 'lifeChange' ? 3 : 0) + (c.dog.compatibility.dogs.status === 'no' ? 1 : 0);
  if (id === 'older') return (p.buffer === 'hard' || p.buffer === 'tight' ? 2 : 0) + (c.dog.profile.age.listed_years >= 6 ? 2 : 0) + (hes === 'older' ? 3 : 0) + (big ? 0.5 : 0);
  return 0;
}

/** Two stations go deep (three layers); ties keep the timeline order. */
export function isDeep(id: StationId, c: EchoCtx): boolean {
  const list = DEEP_CANDIDATES[c.dog ? 'dog' : 'explore'];
  const ranked = [...list].sort((x, y) => deepScore(y, c) - deepScore(x, c) || list.indexOf(x) - list.indexOf(y));
  return ranked.slice(0, 2).includes(id);
}

/* =================== Back to today: mirrors + promise =================== */

interface Mirror {
  id: string;
  prompt: L;
}

/** Two of the person's own statements (or their statement and the dog's documented need), side by side. Never a verdict. */
export function mirrors(c: EchoCtx): Mirror[] {
  const p = c.profile;
  const w = (id: string) => shortQuote(c.words[id], 80);
  const out: Mirror[] = [];
  const both = (a: L, b: L): L => l(`${a.sv} ${b.sv} Båda kan vara sanna. Hur tänker du kring dem tillsammans?`, `${a.en} ${b.en} Both can be true. How do you think about them together?`);
  const said = (id: string) => (w(id) ? l(`Du sa: ”${w(id)}”.`, `You said: “${w(id)}”.`) : null);

  if (c.dog) {
    const d = c.dog;
    for (const f of fitNotes(d, p)) {
      if (f.id === 'alone') out.push({ id: 'mirror.alone', prompt: l(`${f.theirs.sv} ${f.dogs.sv} Hur tänker du kring det?`, `${f.theirs.en} ${f.dogs.en} How do you think about that?`) });
      else out.push({ id: `mirror.${f.id}`, prompt: both(f.theirs, f.dogs) });
    }
    const why = said('why');
    const h = hesitationsFor(d, c.generic).find((x) => x.id === c.answers.hesitate);
    if (why && h) out.unshift({ id: 'mirror.hesitate', prompt: both(why, l(`Och du tvekade kring: ”${h.label.sv}”.`, `And you hesitated about: “${h.label.en}”.`)) });
  } else {
    const why = said('why');
    if (why && (c.answers.why === 'company' || c.answers.why === 'comfort' || c.answers.picture === 'door') && p.rhythm === 'away')
      out.push({ id: 'mirror.away', prompt: both(why, l('Du sa också att du är borta större delen av dagen.', 'You also said you’re away most of the day.')) });
    const money = said('money');
    if ((p.buffer === 'hard' || p.buffer === 'tight') && c.answers.money === 'covered' && money)
      out.push({ id: 'mirror.money', prompt: both(l('I början sa du att en oväntad räkning skulle bli svår.', 'At the start you said an unexpected bill would be hard.'), money) });
    if (c.answers['firstYear.value'] === 'keep')
      out.push({ id: 'mirror.freedom', prompt: both(why ?? l('Du vill ha en hund.', 'You want a dog.'), l('Och du sa att du inte vill släppa något än.', 'And you said you don’t want to let go of anything yet.')) });
    const heavy = ['firstWeek.feel', 'fiveYears.feel', 'tenYears.feel', 'firstYear.feel'].find((id) => ['stress', 'guilt', 'heavy', 'doubt', 'torn', 'hard'].includes(c.answers[id] ?? ''));
    if (why && heavy && said(heavy)) out.push({ id: 'mirror.feeling', prompt: both(why, l(`Och: ”${w(heavy)}”.`, `And: “${w(heavy)}”.`)) });
    const worry = said('worry');
    if (worry && c.answers.worry !== 'none' && ['vague', 'unsure'].includes(c.answers[c.answers.worry ?? ''] ?? ''))
      out.push({ id: 'mirror.worry', prompt: both(worry, l('När vi kom dit var det svårt att svara.', 'When we got there, it was hard to answer.')) });
  }
  // Nothing pulls against anything else: still hold their first and latest words side by side.
  if (out.length === 0) {
    const why = said('why');
    const lastValue = Object.keys(c.words).filter((k) => k.endsWith('.value') && c.answers[k] !== 'unsure').at(-1);
    if (why && lastValue && w(lastValue))
      out.push({ id: 'mirror.thread', prompt: l(`${why.sv} Och senare: ”${w(lastValue)}”. Hur hänger de två ihop för dig?`, `${why.en} And later: “${w(lastValue)}”. How do those two connect for you?`) });
  }
  return out.slice(0, 2);
}

const mirrorOptions = (dog: boolean) => [
  opt('plan', 'Det går att lösa – med en plan', 'It can work – with a plan'),
  opt('think', 'Det skaver, och jag vill fundera mer', 'It chafes, and I want to think more'),
  ...(dog ? [opt('talk', 'Det vill jag prata med Hundstallet om', 'I want to talk to Hundstallet about it')] : []),
  unsure,
];

function mirrorReply(choice: string): Beat[] {
  if (choice === 'plan') return [say('Då är det planen som bär. Skriv gärna ner den.', 'Then it’s the plan that carries it. Write it down if you can.')];
  if (choice === 'think') return [say('Att det skaver betyder inte nej. Det betyder att det är viktigt.', 'Chafing doesn’t mean no. It means it matters.')];
  if (choice === 'talk') return [say('Bra. Den frågan tar vi med på din lista.', 'Good. That question goes on your list.')];
  return [say('Det får vara olöst en stund.', 'It can stay unresolved for a while.')];
}

const promiseStep: Step = {
  layer: 'promise',
  ask: () => ({
    id: 'promise',
    layer: 'promise',
    prompt: l('Sista frågan. Säg eller skriv en mening till dig själv – ett löfte, eller varför det inte är dags än.', 'Last question. Say or write one sentence to yourself – a promise, or why it isn’t time yet.'),
    options: [
      opt('prepare', 'Jag lovar att förbereda mig ordentligt först', 'I promise to prepare properly first'),
      opt('talk', 'Jag lovar att prata igenom det här med dem jag bor med', 'I promise to talk this through with the people I live with'),
      opt('wait', 'Jag lovar att vänta tills livet har plats', 'I promise to wait until life has room'),
      opt('ready', 'Jag lovar att ge en hund ett helt liv', 'I promise to give a dog a whole life'),
    ],
  }),
  reply: (_c, choice) => [
    choice === 'wait'
      ? say('Att vänta är också ett löfte. Kanske det ärligaste.', 'Waiting is a promise too. Maybe the most honest one.')
      : say('Tack. Det där är ditt löfte – inte mitt.', 'Thank you. That’s your promise – not mine.'),
    say('Ta det med dig, eller låt det vara en stund. Båda är okej.', 'Take it with you, or let it rest for a while. Both are okay.'),
  ],
};

function backStage(route: Route): Stage {
  return {
    id: 'back',
    route,
    chapter: l('Tillbaka i dag', 'Back to today'),
    year: TODAY,
    imagined: false,
    season: 'spring',
    pose: 'rest',
    title: l('Det här sa du', 'This is what you said'),
    lead: (c) => {
      const w = (id: string, max = 70) => shortQuote(c.words[id], max);
      const lines: Beat[] = [say('Nu är vi tillbaka i dag.', 'Now we’re back in today.')];
      if (w('why')) lines.push(quote(`I början sa du: ”${w('why')}”.`, `At the start you said: “${w('why')}”.`));
      const deepValues = Object.keys(c.words).filter((k) => k.endsWith('.value') && c.answers[k] !== 'unsure');
      const v = deepValues.length ? w(deepValues.at(-1)!) : '';
      if (v) lines.push(quote(`Och längs vägen: ”${v}”.`, `And along the way: “${v}”.`));
      if (w('why') || v) lines.push({ kind: 'say', text: BACK_TODAY_LINES[0]! });
      return lines;
    },
    steps: (c) => [
      ...mirrors(c).map(
        (m): Step => ({
          layer: 'mirror',
          ask: () => ({ id: m.id, layer: 'mirror', prompt: m.prompt, options: mirrorOptions(Boolean(c.dog)) }),
          reply: (_c, ch) => mirrorReply(ch),
        }),
      ),
      promiseStep,
    ],
  };
}

/* =================== Build =================== */

export function buildStages(c: EchoCtx): Stage[] {
  const list = c.dog
    ? [meetB, firstWeekB, yearDailyB, lifeChangeB, { ...olderB, year: olderYear(c.dog) }, backStage('dog')]
    : [todayA, firstWeekA, firstYearA, fiveYearsA, tenYearsA, farewellA, backStage('explore')];
  // Seasons start from the real season today and move on along the timeline.
  return list.map((st) => ({ ...st, season: seasonAfter(seasonStep[st.id]) }));
}

/* =================== For My Paw Promise =================== */

/** Demo switch: add ?scenes=generic to the address to see the generated scenes for the demo dogs too. */
export function genericScenes(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get('scenes');
    if (q) sessionStorage.setItem('paw-promise-scenes', q);
    return (q ?? sessionStorage.getItem('paw-promise-scenes')) === 'generic';
  } catch {
    return false;
  }
}

/** Questions the profile doesn't answer — to bring to Hundstallet. */
export function hundstalletQuestions(dog: Dog, answers: Record<string, string> = {}, generic?: boolean): L[] {
  const n = dog.name;
  const q: L[] = [];
  const u = dog.unknowns;
  if ('alone_time_hours' in u) q.push(l(`Hur länge klarar ${n} att vara ensam i dag – och hur kan vi träna på det?`, `How long can ${n} be alone today – and how can we practise it?`));
  if ('exercise_minutes_per_day' in u) q.push(l(`Hur mycket motion behöver ${n} en vanlig dag?`, `How much exercise does ${n} need on an ordinary day?`));
  if ('medical_history' in u) q.push(l(`Vad vet ni om ${n}s hälsa och tidigare vård?`, `What do you know about ${n}’s health and past care?`));
  if ('diet' in u) q.push(l(`Vad äter ${n}, och finns det något att tänka på?`, `What does ${n} eat, and is there anything to keep in mind?`));
  if ('monthly_cost_sek' in u) q.push(l(`Vad brukar ${n} kosta i månaden, ungefär?`, `Roughly what does ${n} cost a month?`));
  if ('adoption_fee_sek' in u) q.push(l('Vad kostar adoptionen, och vad ingår?', 'What does adoption cost, and what’s included?'));
  // Mirrors the person chose to bring to Hundstallet.
  const talk = (id: string) => answers[id] === 'talk';
  if (talk('mirror.home')) q.unshift(l(`Vad skulle ${n} behöva för att trivas där jag bor – eller är det inte rätt för ${n}?`, `What would ${n} need to be happy where I live – or is it not right for ${n}?`));
  if (talk('mirror.experience')) q.unshift(l(`Vilken erfarenhet behövs för ${n} – och finns det stöd för en ny ägare?`, `What experience does ${n} need – and is there support for a new owner?`));
  if (talk('mirror.children')) q.unshift(l(`Hur fungerar ${n} med barn – och vad skulle krävas hemma hos oss?`, `How is ${n} with children – and what would it take in our home?`));
  if (talk('mirror.hesitate') || talk('mirror.alone')) q.unshift(l(`Kan vi prata igenom det jag tvekar kring innan vi bestämmer oss?`, `Can we talk through what I’m hesitating about before we decide?`));
  const h = hesitationsFor(dog, generic).find((x) => x.id === answers.hesitate);
  if (h) q.unshift(l(`Hur kan jag förbereda mig för det här: ”${h.label.sv}”?`, `How can I prepare for this: “${h.label.en}”?`));
  return q;
}

/** Labels for the person's own words, in conversation order. */
export const wordLabels: Record<string, L> = {
  why: l('Varför en hund', 'Why a dog'),
  picture: l('Bilden du såg', 'The picture you saw'),
  worry: l('Det som oroar dig', 'What worries you'),
  hesitate: l('Det du tvekade kring', 'What you hesitated about'),
  behavior: l('Första veckan', 'The first week'),
  'firstWeek.feel': l('Första veckan – känslan', 'The first week – the feeling'),
  'firstWeek.value': l('Första veckan – tålamod', 'The first week – patience'),
  time: l('Vardagen', 'Everyday life'),
  'firstYear.feel': l('Första året – känslan', 'The first year – the feeling'),
  'firstYear.value': l('Frihet du kan byta', 'Freedom you could trade'),
  'yearDaily.feel': l('Vardagen – känslan', 'Everyday life – the feeling'),
  'yearDaily.value': l('Det som får flytta på sig', 'What would make room'),
  life: l('När livet förändras', 'When life changes'),
  'fiveYears.feel': l('När livet förändras – känslan', 'When life changes – the feeling'),
  'fiveYears.value': l('Att hålla ett löfte', 'Keeping a promise'),
  'lifeChange.feel': l('När livet förändras – känslan', 'When life changes – the feeling'),
  'lifeChange.value': l('Att hålla ett löfte', 'Keeping a promise'),
  money: l('Veterinärräkningen', 'The vet bill'),
  'tenYears.feel': l('De äldre åren – känslan', 'The older years – the feeling'),
  'tenYears.value': l('Det du vill att hunden ska ha fått', 'What you want the dog to have had'),
  'older.feel': l('De äldre åren – känslan', 'The older years – the feeling'),
  'older.value': l('Det du vill att hunden ska ha fått', 'What you want the dog to have had'),
  'farewell.value': l('Ett avsked', 'A goodbye'),
  promise: l('Ditt löfte', 'Your promise'),
};

export const seasonLabel: Record<Season, L> = {
  spring: l('Vår', 'Spring'),
  summer: l('Sommar', 'Summer'),
  autumn: l('Höst', 'Autumn'),
  winter: l('Vinter', 'Winter'),
};

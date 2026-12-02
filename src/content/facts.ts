import { l, type L } from '../i18n/l10n';
import type { SourceId } from './sources';

/**
 * Verified facts. Each one is quoted or closely paraphrased from its source and shown
 * with a "From research" / "Swedish rules" label. Never add a fact without a source.
 */
export interface Fact {
  id: FactId;
  source: SourceId;
  kind: 'research' | 'rule';
  text: L;
}

export type FactId =
  | 'companionship'
  | 'costGuess'
  | 'costReal'
  | 'consideredRehoming'
  | 'rehomingReasons'
  | 'postponedCare'
  | 'vetBuffer'
  | 'insurance'
  | 'longTermPlan'
  | 'walkEverySix'
  | 'socialContact'
  | 'aloneTraining'
  | 'registration'
  | 'intake2024'
  | 'leaveHome';

export const facts: Record<FactId, Fact> = {
  companionship: {
    id: 'companionship',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      'Sällskap är det vanligaste skälet till att ha hund i Sverige – 44 procent av dem som har eller har haft hund anger det som huvudanledning.',
      'Companionship is the most common reason for having a dog in Sweden – 44 percent of current and former owners name it as their main reason.',
    ),
  },
  costGuess: {
    id: 'costGuess',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      '44 procent tror att en hund kostar 1 000–2 000 kr i månaden, och 37 procent tror 500–1 000 kr.',
      '44 percent think a dog costs 1,000–2,000 kr a month, and 37 percent think 500–1,000 kr.',
    ),
  },
  costReal: {
    id: 'costReal',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      'Enligt Svenska Kennelklubben kan första året kosta omkring 49 150 kr. Därefter ungefär 19 950 kr per år – cirka 1 660 kr i månaden.',
      'According to the Swedish Kennel Club, the first year can cost about 49,150 kr. After that, roughly 19,950 kr a year – about 1,660 kr a month.',
    ),
  },
  consideredRehoming: {
    id: 'consideredRehoming',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      'Nästan var fjärde hundägare har någon gång funderat på att lämna bort sin hund, och 8 procent har varit nära att göra det.',
      'Nearly one in four dog owners has at some point considered giving up their dog, and 8 percent came close to doing it.',
    ),
  },
  rehomingReasons: {
    id: 'rehomingReasons',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      'Vanligaste skälen: en förändrad livssituation som separation, barn eller nytt jobb (29 %), tidsbrist (21 %) och ekonomi (19 %).',
      'The most common reasons: a changed life situation such as separation, children or a new job (29%), lack of time (21%) and money (19%).',
    ),
  },
  postponedCare: {
    id: 'postponedCare',
    source: 'hundrapporten2026',
    kind: 'research',
    text: l(
      'Var åttonde hundägare (12 %) har avstått eller skjutit upp vård för sin hund av ekonomiska skäl.',
      'One in eight dog owners (12%) has skipped or postponed care for their dog for financial reasons.',
    ),
  },
  vetBuffer: {
    id: 'vetBuffer',
    source: 'hundrapporten2026',
    kind: 'research',
    text: l(
      '43 procent av hundägarna har begränsad motståndskraft vid en större veterinärkostnad, och 7 procent skulle inte alls klara en oväntad utgift på 10 000 kr.',
      '43 percent of dog owners have limited resilience to a large vet bill, and 7 percent could not cover an unexpected 10,000 kr expense at all.',
    ),
  },
  insurance: {
    id: 'insurance',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      '52 procent av hundägarna har en omfattande försäkring och 39 procent en grundläggande. 49 procent har ett särskilt sparande för oförutsedda utgifter.',
      '52 percent of owners have comprehensive insurance and 39 percent basic cover. 49 percent keep separate savings for unexpected costs.',
    ),
  },
  longTermPlan: {
    id: 'longTermPlan',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      '43 procent av hundägarna har en långsiktig plan som tar höjd för livsförändringar. Drygt en femtedel har ingen särskild plan.',
      '43 percent of owners have a long-term plan that allows for life changes. Just over one in five have no particular plan.',
    ),
  },
  walkEverySix: {
    id: 'walkEverySix',
    source: 'sjvfs2020_8',
    kind: 'rule',
    text: l(
      'Hundar ska rastas utomhus varje dag. Jordbruksverkets allmänna råd är att hundar som hålls inomhus rastas minst var sjätte timme dagtid – valpar och äldre hundar oftare.',
      'Dogs must be taken outside every day. Jordbruksverket’s general advice is that dogs kept indoors are walked at least every six hours during the day – puppies and older dogs more often.',
    ),
  },
  socialContact: {
    id: 'socialContact',
    source: 'sjvfs2020_8',
    kind: 'rule',
    text: l(
      'Hundar ska få social kontakt med människor varje dag, anpassad efter hundens behov, och ses till minst två gånger per dygn.',
      'Dogs must have social contact with people every day, adapted to the dog’s needs, and be checked on at least twice a day.',
    ),
  },
  aloneTraining: {
    id: 'aloneTraining',
    source: 'sjvfs2020_8',
    kind: 'rule',
    text: l(
      'En hund ska vänjas gradvis vid att vara ensam.',
      'A dog must be gradually accustomed to being alone.',
    ),
  },
  registration: {
    id: 'registration',
    source: 'tillsynsforordningen',
    kind: 'rule',
    text: l(
      'Hunden ska vara märkt och du ska registrera ditt ägarskap hos Jordbruksverket – vid ägarbyte inom fyra veckor.',
      'Your dog must be marked and you must register your ownership with Jordbruksverket – within four weeks of taking over a dog.',
    ),
  },
  intake2024: {
    id: 'intake2024',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      'Under 2024 tog Hundstallet emot nästan 1 000 hundar – 20 procent fler än året innan.',
      'In 2024 Hundstallet took in nearly 1,000 dogs – 20 percent more than the year before.',
    ),
  },
  leaveHome: {
    id: 'leaveHome',
    source: 'hundlivet2025',
    kind: 'research',
    text: l(
      'Nästan hälften av hundägarna lämnar ibland hunden hemma för att sociala miljöer kan stressa den.',
      'Nearly half of owners sometimes leave their dog at home because social settings can stress it.',
    ),
  },
};

import type { Dog } from '../data/dogs';
import { fitNotes } from './dogFit';
import { l, type L } from '../i18n/l10n';
import type { FactId } from './facts';
import type { Profile } from './lifeSketch';
import { sources } from './sources';

/**
 * "My Paw Promise" — a reflection, never a score or a verdict.
 * Built from the person's own answers in About you and Memory Echo (incl. follow-ups),
 * the dog's Hundstallet profile, research and Swedish rules. Every item says where it comes from.
 */

export type Origin = 'answers' | 'profile' | 'research' | 'rule' | 'idea';

export interface Item {
  text: L;
  origin: Origin;
  fact?: FactId;
  link?: { href: string; label: L; external?: boolean };
}

export interface Reflection {
  promising: Item[];
  consider: Item[];
  prepare: Item[];
  next: Item[];
}

const a = (sv: string, en: string, extra: Partial<Item> = {}): Item => ({ text: l(sv, en), origin: 'answers', ...extra });
const p = (text: L, extra: Partial<Item> = {}): Item => ({ text, origin: 'profile', ...extra });

/** The settled answer for a module: the follow-up answer if there was one. */
const final = (echo: Record<string, string>, id: string) => echo[id];
const soft = (v: string | undefined) => v === 'vague' || v === 'unsure' || v === 'other';

export function buildReflection(profile: Profile, echo: Record<string, string>, dog?: Dog): Reflection {
  const promising: Item[] = [];
  const consider: Item[] = [];
  const prepare: Item[] = [];
  const next: Item[] = [];

  /* ---- From About you ---- */
  if (profile.rhythm === 'home') promising.push(a('Du är hemma större delen av dagen – det gör daglig rastning och sällskap enklare.', 'You’re home most of the day – that makes daily walks and company easier.'));
  if (profile.rhythm === 'hybrid') promising.push(a('Dina hemmadagar ger utrymme för långa promenader och tid tillsammans.', 'Your home days leave room for long walks and time together.'));
  if (profile.people === 'adults' || profile.people === 'olderKids') promising.push(a('Ni är fler som kan dela på ansvaret.', 'There are several of you to share the responsibility.'));
  if (profile.experience === 'own' || profile.experience === 'childhood') promising.push(a('Du har levt med hund förut och vet hur vardagen ser ut.', 'You’ve lived with a dog before and know what everyday life looks like.'));
  if (profile.buffer === 'fine') promising.push(a('Du har marginal för en oväntad veterinärräkning.', 'You have room for an unexpected vet bill.'));
  if (profile.horizon === 'stable') promising.push(a('De närmaste åren känns stabila.', 'The next few years feel settled.'));

  /* ---- From Memory Echo (incl. follow-ups) ---- */
  const time = final(echo, 'time');
  if (time === 'help') promising.push(a('Du tänkte på att be din närhet om hjälp de tunga dagarna.', 'You thought of asking people close to you for help on heavy days.'));
  if (time === 'pay') promising.push(a('Du tänkte på hundrastare eller hunddagis.', 'You thought of a dog walker or daycare.'));
  if (time === 'change') promising.push(a('Du var beredd att ändra dina arbetstider.', 'You were ready to change your working hours.'));
  if (time && soft(time)) consider.push(a('Vem tar ut hunden de långa dagarna? Det var svårt att svara på – och värt att fundera vidare på.', 'Who takes the dog out on long days? It was hard to answer – and worth thinking about.', { fact: 'walkEverySix' }));
  if (time === 'pay') prepare.push(a('Räkna in hundrastare eller dagis som en fast kostnad i budgeten.', 'Count a dog walker or daycare as a fixed cost in the budget.'));

  const money = final(echo, 'money');
  if (money === 'covered') {
    promising.push(a('Du tänkte försäkring och sparpengar när räkningen kom.', 'You thought of insurance and savings when the bill came.'));
    consider.push(a('Kolla vad försäkringen faktiskt täcker – självrisk och undantag.', 'Check what the insurance actually covers – excess and exclusions.', { fact: 'insurance' }));
  }
  if (money === 'help') consider.push(a('Om familjen är din buffert – prata med dem om det innan det behövs.', 'If family is your buffer – talk to them about it before it’s needed.'));
  if (money === 'stretched' || money === 'wait' || soft(money))
    consider.push(a('En räkning på 10 000 kr skulle vara svår. En liten buffert varje månad kan göra skillnad.', 'A 10,000 kr bill would be hard. A small buffer each month can make a difference.', { fact: 'vetBuffer' }));

  const life = final(echo, 'life');
  if (life === 'rearrange') promising.push(a('Du var beredd att bygga om vardagen när livet förändras.', 'You were ready to rebuild everyday life when things change.'));
  if (life === 'help') promising.push(a('Du tänkte på att be om hjälp när livet förändras.', 'You thought of asking for help when life changes.'));
  if (life === 'doubt' || soft(life))
    consider.push(a('Vad händer med hunden vid en flytt, ett nytt jobb eller en separation? En plan B är värd mycket.', 'What happens to the dog with a move, a new job or a break-up? A plan B is worth a lot.', { fact: 'rehomingReasons' }));

  const health = final(echo, 'health');
  if (health === 'money') promising.push(a('Du tänkte på buffert eller försäkring för hundens äldre år.', 'You thought of a buffer or insurance for the dog’s older years.'));
  if (health === 'time') promising.push(a('Du tänkte på mer tid och ett lugnare tempo när hunden blir äldre.', 'You thought of more time and a slower pace as the dog grows older.'));
  if (health === 'help') promising.push(a('Du tänkte på att ha någon som kan hjälpa till.', 'You thought of having someone who can help.'));
  if (health && soft(health)) consider.push(a('En äldre hund kan behöva mer vård och tid. Det var svårt att föreställa sig – och okej.', 'An older dog may need more care and time. It was hard to imagine – and that’s okay.'));

  const behavior = final(echo, 'behavior');
  if (behavior === 'train') promising.push(a('Du tänkte träna i små, lugna steg.', 'You thought of training in small, calm steps.'));
  if (behavior === 'pro') promising.push(a('Du tänkte ta hjälp av en hundinstruktör i tid.', 'You thought of getting help from a dog trainer in time.'));
  if (behavior === 'adapt') promising.push(a('Du tänkte anpassa vardagen efter hunden.', 'You thought of adapting everyday life to the dog.'));
  if (behavior && soft(behavior)) consider.push(a('Om hunden har svårt med något – vem skulle du kunna fråga om råd?', 'If the dog struggles with something – who could you ask for advice?', { fact: 'aloneTraining' }));

  if (echo.wish === 'wait' || echo.promise === 'wait') promising.push(a('Du nämnde att vänta tills livet har plats. Det är också ett ansvarsfullt val.', 'You mentioned waiting until life has room. That’s a responsible choice too.'));

  if (profile.experience === 'none') consider.push(a('Det blir din första hund – räkna med tid för träning och för att lära känna varandra.', 'This would be your first dog – plan time for training and getting to know each other.'));
  if (profile.rhythm === 'away' && profile.people === 'alone')
    consider.push(a('Du är ensam om ansvaret – vem kan hjälpa till när du är sjuk eller bortrest?', 'You carry the responsibility alone – who can help when you’re ill or away?'));

  if (promising.length === 0) promising.push(a('Att du tar dig tid att tänka igenom det här innan är en bra början.', 'Taking time to think this through beforehand is a good start.'));

  /* ---- The chosen dog's documented needs ---- */
  if (dog) {
    // Any dog: where the person's situation meets the dog's documented needs.
    for (const f of fitNotes(dog, profile)) consider.push(p(f.dogs));
    if (dog.compatibility.dogs.status === 'no')
      consider.push(p(l(`${dog.name}: ett hem utan andra hundar.`, `${dog.name}: a home without other dogs.`)));
  }

  /* ---- Preparing for change (research & rules) ---- */
  prepare.push({ text: l('Gör en hundbudget: Svenska Kennelklubben räknar med omkring 1 660 kr i månaden efter första året.', 'Make a dog budget: the Swedish Kennel Club estimates about 1,660 kr a month after the first year.'), origin: 'research', fact: 'costReal' });
  prepare.push({ text: l('Bestäm hur du vill hantera stora veterinärräkningar: försäkring, buffert eller båda.', 'Decide how you want to handle large vet bills: insurance, savings or both.'), origin: 'research', fact: 'insurance' });
  prepare.push({ text: l('Skriv ner en plan B: vem tar hand om hunden om du blir sjuk, flyttar eller får nytt jobb?', 'Write down a plan B: who looks after the dog if you fall ill, move or change jobs?'), origin: 'research', fact: 'longTermPlan' });
  prepare.push({ text: l('När hunden kommer hem: vänj den gradvis vid att vara ensam.', 'When the dog comes home: get them used to being alone gradually.'), origin: 'rule', fact: 'aloneTraining' });

  /* ---- Next steps ---- */
  if (dog) {
    next.push({
      text: l(
        `Kontakta Hundstallet om ${dog.name} och fråga om det profilen inte säger: hur länge ${dog.name} klarar att vara ensam, motionsbehov, hälsa och kostnader.`,
        `Contact Hundstallet about ${dog.name} and ask what the profile doesn’t say: how long ${dog.name} can be alone, exercise needs, health and costs.`,
      ),
      origin: 'profile',
      link: { href: dog.source.url, label: l(`${dog.name} hos Hundstallet`, `${dog.name} at Hundstallet`), external: true },
    });
  } else {
    next.push({
      text: l('Titta på riktiga hundar hos Hundstallet och läs vad varje hund behöver – inte bara hur den ser ut.', 'Look at real dogs at Hundstallet and read what each dog needs – not just how they look.'),
      origin: 'idea',
      link: { href: '/dogs', label: l('Möt en hund', 'Meet a dog') },
    });
  }
  next.push({ text: l('Prova en riktig vardag: ta hand om en väns hund under en vanlig arbetsvecka.', 'Try a real week: look after a friend’s dog during an ordinary working week.'), origin: 'idea' });
  next.push({
    text: l('Läs Jordbruksverkets regler för att hålla hund, och kom ihåg att registrera ditt ägarskap.', 'Read Jordbruksverket’s rules for keeping a dog, and remember to register your ownership.'),
    origin: 'rule',
    fact: 'registration',
    link: { href: sources.sjvfs2020_8.url!, label: l('Jordbruksverket, SJVFS 2020:8', 'Jordbruksverket, SJVFS 2020:8'), external: true },
  });

  return { promising, consider, prepare, next };
}

export const originLabel: Record<Origin, L> = {
  answers: l('Från dina svar', 'From your answers'),
  profile: l('Från Hundstallets profil', 'From Hundstallet’s profile'),
  research: l('Från forskning', 'From research'),
  rule: l('Svenska regler', 'Swedish rules'),
  idea: l('Förslag', 'Suggestion'),
};

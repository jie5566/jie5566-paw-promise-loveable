import { compatLabel, conditionsOf, textOf, type Dog } from '../data/dogs';
import { l, type L } from '../i18n/l10n';
import type { Profile } from './lifeSketch';

/**
 * Where the person's own situation (About you) meets a dog's DOCUMENTED needs.
 * Works for any dog in the dataset. Never a verdict: each note is two facts side by side,
 * used for Memory Echo's mirrors, for which stations go deep, and for My Paw Promise.
 */

export type FitId = 'home' | 'experience' | 'children' | 'alone';

export interface FitNote {
  id: FitId;
  /** The person's side, from About you. */
  theirs: L;
  /** The dog's side, from Hundstallet's profile. */
  dogs: L;
}

const envLabel: Record<string, L> = {
  rural: l('landsbygd', 'countryside'),
  near_suburb: l('nära en förort', 'near a suburb'),
  suburb: l('förort', 'suburb'),
  town: l('mindre stad', 'town'),
  city: l('stad', 'city'),
};
const envText = (tag: string) => envLabel[tag] ?? l(tag.replace(/_/g, ' '), tag.replace(/_/g, ' '));
const homeTags: Record<string, string[]> = { city: ['city', 'urban'], town: ['town', 'near_suburb', 'suburb'], countryside: ['rural', 'countryside', 'farm'] };

const expLabel: Record<string, L> = {
  previous_dog_experience: l('tidigare erfarenhet av hund', 'previous dog experience'),
  reactivity_experience: l('erfarenhet av hundar som reagerar på omgivningen', 'experience with reactive dogs'),
  herding_experience: l('erfarenhet av vallhundar', 'herding-dog experience'),
  guardian_experience: l('erfarenhet av vakthundar', 'guardian-dog experience'),
  active_dog_experience: l('erfarenhet av aktiva hundar', 'active-dog experience'),
};
const expText = (tag: string) => expLabel[tag] ?? l(tag.replace(/_/g, ' '), tag.replace(/_/g, ' '));

const join = (xs: L[]): L => l(xs.map((x) => x.sv).join(', '), xs.map((x) => x.en).join(', '));

export function fitNotes(dog: Dog, p: Profile): FitNote[] {
  const out: FitNote[] = [];
  const n = dog.name;

  const env = dog.housing_environments ?? [];
  if (p.home && env.length && !env.some((e) => homeTags[p.home!]?.includes(e))) {
    const theirs = p.home === 'city' ? l('Du bor i en lägenhet i stan.', 'You live in a flat in the city.') : p.home === 'town' ? l('Du bor i ett hus i stad eller förort.', 'You live in a house in a town or suburb.') : l('Du bor på landet.', 'You live in the countryside.');
    const words = join(env.map(envText));
    out.push({ id: 'home', theirs, dogs: l(`Hundstallet beskriver ${n}s miljö som: ${words.sv}. Och: ”${textOf(dog).preferredHome.sv}”`, `Hundstallet describes ${n}’s setting as: ${words.en}. And: “${textOf(dog).preferredHome.en}”`) });
  }

  const tags = dog.owner_experience_tags ?? [];
  if (p.experience === 'none' && !tags.includes('first_time_owner')) {
    const wanted = tags.filter((x) => x !== 'first_time_owner');
    const words = join(wanted.map(expText));
    out.push({
      id: 'experience',
      theirs: l('Det här skulle bli din första hund.', 'This would be your first dog.'),
      dogs: wanted.length ? l(`För ${n} efterfrågas: ${words.sv}.`, `For ${n}, Hundstallet asks for: ${words.en}.`) : l(`Hundstallet nämner inte förstagångsägare för ${n}.`, `Hundstallet doesn’t list first-time owners for ${n}.`),
    });
  }

  const kids = dog.compatibility.children;
  const kidsLimited = kids.status === 'no' || kids.status === 'conditional';
  if (kidsLimited && (p.people === 'youngKids' || (p.people === 'olderKids' && kids.status === 'no'))) {
    const cond = conditionsOf(dog).children ?? compatLabel[kids.status];
    out.push({
      id: 'children',
      theirs: p.people === 'youngKids' ? l('Det finns barn under tio år hemma.', 'There are children under ten at home.') : l('Det finns barn hemma.', 'There are children at home.'),
      dogs: l(`Hundstallet skriver om ${n} och barn: ${cond.sv}`, `Hundstallet writes about ${n} and children: ${cond.en}`),
    });
  }

  if (p.rhythm === 'away' && 'alone_time_hours' in (dog.unknowns ?? {}))
    out.push({
      id: 'alone',
      theirs: l('Du är borta större delen av dagen.', 'You’re away most of the day.'),
      dogs: l(`Hur länge ${n} klarar att vara ensam står inte i profilen.`, `How long ${n} can be alone isn’t in the profile.`),
    });

  return out;
}

import { l, type L } from '../i18n/l10n';

/**
 * Every factual claim in the app points to one of these sources.
 * Research reports live in the project's prestudy/ folder; rules come from official texts.
 */
export interface Source {
  id: SourceId;
  title: string;
  publisher: string;
  detail: L;
  url?: string;
}

export type SourceId =
  | 'hundlivet2025'
  | 'hundrapporten2026'
  | 'sjvfs2020_8'
  | 'tillsynsforordningen'
  | 'hundstallet_profiles';

export const sources: Record<SourceId, Source> = {
  hundlivet2025: {
    id: 'hundlivet2025',
    title: 'Hundlivet i Sverige 2025',
    publisher: 'Hundstallet',
    detail: l(
      'Webbenkät av Mantap Survey, april 2025. 1 011 svarande, 18–70 år, riksrepresentativt urval.',
      'Web survey by Mantap Survey, April 2025. 1,011 respondents aged 18–70, nationally representative sample.',
    ),
  },
  hundrapporten2026: {
    id: 'hundrapporten2026',
    title: 'Hundrapporten 2026',
    publisher: 'Hundstallet',
    detail: l(
      'Webbintervjuer i Sifo-panelen, 17–31 mars 2026. 1 010 nuvarande eller tidigare hundägare, 18–84 år.',
      'Web interviews in the Sifo panel, 17–31 March 2026. 1,010 current or former dog owners aged 18–84.',
    ),
  },
  sjvfs2020_8: {
    id: 'sjvfs2020_8',
    title: 'SJVFS 2020:8 – föreskrifter och allmänna råd om hållande av hundar och katter',
    publisher: 'Jordbruksverket',
    detail: l(
      'Gäller från 15 juni 2020. 4 kap. 2, 6, 7 och 9 §§; 2 kap. 5 §.',
      'In force since 15 June 2020. Chapter 4 §§ 2, 6, 7 and 9; chapter 2 § 5.',
    ),
    url: 'https://jordbruksverket.se/download/18.603f70b719cd5b3b9411390/1773225497353/2020-008.pdf',
  },
  tillsynsforordningen: {
    id: 'tillsynsforordningen',
    title: 'Förordning (2007:1240) om tillsyn över hundar och katter',
    publisher: 'Riksdagen / Jordbruksverket',
    detail: l('2 § om märkning och registrering.', '§ 2 on marking and registration.'),
    url: 'https://data.riksdagen.se/dokument/sfs-2007-1240.text',
  },
  hundstallet_profiles: {
    id: 'hundstallet_profiles',
    title: 'Hundstallets hundprofiler (Greger, Rut, Silver)',
    publisher: 'Hundstallet',
    detail: l(
      'Sammanfattade 12 nov 2026 i en oberoende Dogathon-prototyp. Inte en officiell tjänst från Hundstallet. Tillgänglighet ej bekräftad.',
      'Summarised on 12 Nov 2026 in an independent Dogathon prototype. Not an official Hundstallet service. Availability not confirmed.',
    ),
    url: 'https://hundstallet.se/hundar/',
  },
};

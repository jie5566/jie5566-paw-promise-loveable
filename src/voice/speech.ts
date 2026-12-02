/**
 * Browser-native voice: speech recognition (talk) and speech synthesis (read aloud).
 * Free, no AI service. Note: some browsers send audio to their own speech service
 * (Chrome → Google, Safari → Apple). Paw Promise itself stores nothing.
 */

import type { Locale } from '../i18n/strings';

export const speechLang: Record<Locale, string> = { sv: 'sv-SE', en: 'en-GB' };

/* ---------- Recognition ---------- */

interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface RecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlternative;
}
export interface RecognitionEvent {
  resultIndex: number;
  results: { length: number; [index: number]: RecognitionResult };
}
export interface Recognizer {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

type RecognizerCtor = new () => Recognizer;

function recognizerCtor(): RecognizerCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const canListen = () => recognizerCtor() !== null;

export function createRecognizer(locale: Locale): Recognizer | null {
  const Ctor = recognizerCtor();
  if (!Ctor) return null;
  const r = new Ctor();
  r.lang = speechLang[locale];
  r.continuous = false;
  r.interimResults = true;
  r.maxAlternatives = 3;
  return r;
}

/* ---------- Synthesis ---------- */

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/**
 * Prefer natural-sounding voices. On a Mac the free "Premium"/"Enhanced" voices
 * (System Settings → Accessibility → Spoken Content → System voice → Manage voices)
 * sound far less robotic than the default compact ones, so they always win.
 */
const natural = /(premium|enhanced|förbättrad|neural|natural)/i;
const preferred: Record<Locale, RegExp[]> = {
  sv: [/alva/i, /klara/i, /oskar/i, /google.*svenska/i, /sofie/i],
  en: [/serena/i, /daniel/i, /kate/i, /jamie/i, /stephanie/i, /google uk english female/i, /martha/i, /arthur/i, /google uk/i],
};

/* ---------- Voice choice: a female or a male future self ---------- */

export type VoiceGender = 'female' | 'male';
const GENDER_KEY = 'paw-promise-voice-gender';
/** macOS / Chrome voice names by how they sound. Unknown names count as either. */
const FEMALE = /^(ava|allison|samantha|susan|zoe|stephanie|kate|serena|martha|matilda|karen|catherine|moira|tessa|fiona|veena|victoria|nicky|isha|alva|klara|sara|google uk english female)\b/i;
const MALE = /^(daniel|arthur|oliver|alex|tom|evan|nathan|aaron|jamie|gordon|lee|rishi|oskar|google uk english male)\b/i;
/** Novelty and robotic voices that should never speak for the future self. */
const NOVELTY = /^(bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)\b/i;

export const genderOf = (v: SpeechSynthesisVoice): VoiceGender | null => (FEMALE.test(v.name) ? 'female' : MALE.test(v.name) ? 'male' : null);

export function getVoiceGender(): VoiceGender | null {
  try {
    const g = sessionStorage.getItem(GENDER_KEY);
    return g === 'female' || g === 'male' ? g : null;
  } catch {
    return null;
  }
}
export function setVoiceGender(g: VoiceGender) {
  try {
    sessionStorage.setItem(GENDER_KEY, g);
  } catch {
    /* ignore */
  }
}

function candidates(locale: Locale): SpeechSynthesisVoice[] {
  const voices = window.speechSynthesis.getVoices().filter((v) => !NOVELTY.test(v.name));
  const lang = speechLang[locale].toLowerCase();
  const sameLang = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === lang);
  const anyLang = voices.filter((v) => v.lang.toLowerCase().startsWith(locale));
  return [...sameLang, ...anyLang.filter((v) => !sameLang.includes(v))];
}

function pickVoice(locale: Locale, gender: VoiceGender | null = getVoiceGender()): SpeechSynthesisVoice | undefined {
  const all = candidates(locale);
  // The chosen voice gender, when this computer has one for the language; otherwise the best voice there is.
  const matching = gender ? all.filter((v) => genderOf(v) === gender) : [];
  const list = matching.length ? matching : all;
  // Quality first (Premium > Enhanced > basic), then the preferred accent/voice for the language.
  const rank = (v: SpeechSynthesisVoice) => {
    const quality = /premium/i.test(v.name) ? 0 : natural.test(v.name) ? 100 : 200;
    const accent = v.lang.toLowerCase().replace('_', '-') === speechLang[locale].toLowerCase() ? 0 : 20;
    const idx = preferred[locale].findIndex((re) => re.test(v.name));
    return quality + accent + (idx === -1 ? 10 : idx * 0.1);
  };
  return [...list].sort((a, b) => rank(a) - rank(b))[0];
}

/** Does this computer have a voice of that gender for the language? */
export function hasVoiceFor(locale: Locale, gender: VoiceGender): boolean {
  return canSpeak() && candidates(locale).some((v) => genderOf(v) === gender);
}

/** Play a short sample in the voice that would be used for this gender. */
export function previewVoice(gender: VoiceGender, locale: Locale, text: string) {
  if (!canSpeak()) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = speechLang[locale];
  const v = pickVoice(locale, gender);
  if (v) u.voice = v;
  u.rate = locale === 'sv' ? 0.96 : 0.95;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

/** True when the system has a Premium/Enhanced voice for this language. */
export function hasNaturalVoice(locale: Locale): boolean {
  if (!canSpeak()) return false;
  return candidates(locale).some((v) => natural.test(v.name));
}

/** Voices load asynchronously in Chrome. */
export function warmVoices() {
  if (!canSpeak()) return;
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices(), { once: true });
}

/**
 * Speak one line. Resolves when finished, on error, or after a safety timeout
 * (some browsers never fire `end`), so the conversation can never get stuck.
 */
export function speak(text: string, locale: Locale): Promise<void> {
  return new Promise((resolve) => {
    if (!canSpeak()) return resolve();
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = speechLang[locale];
    const voice = pickVoice(locale);
    if (voice) u.voice = voice;
    u.rate = locale === 'sv' ? 0.96 : 0.95;
    u.pitch = 1;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, 2500 + text.length * 90);
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
  });
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

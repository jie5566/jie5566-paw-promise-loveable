import type { Locale } from '../i18n/strings';
import { speak as speakWithBrowser, stopSpeaking as stopBrowserSpeech } from './speech';

/**
 * Natural voice clips for Memory Echo.
 *
 * Every future-self line is pre-generated once (scripts/generate-voice.mjs) as
 * public/audio/<lang>/<hash>.mp3, where <hash> is computed from the exact spoken text.
 * At runtime we play the clip if it exists (listed in public/audio/manifest.json);
 * otherwise we fall back to the browser's built-in voice. Nothing is fetched from an AI
 * service while the app runs, so the demo works offline and costs nothing per use.
 */

/** FNV-1a 32-bit — tiny, stable, identical in the generator script. */
export function lineHash(text: string): string {
  let h = 0x811c9dc5;
  for (const ch of text.normalize('NFC')) {
    const code = ch.codePointAt(0)!;
    h ^= code;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

let manifest: Set<string> | null = null;
let loading: Promise<Set<string>> | null = null;

export function loadClipManifest(): Promise<Set<string>> {
  if (manifest) return Promise.resolve(manifest);
  loading ??= fetch('/audio/manifest.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? (r.json() as Promise<{ clips: string[] }>) : { clips: [] }))
    .then((m) => (manifest = new Set(m.clips)))
    .catch(() => (manifest = new Set()));
  return loading;
}

let current: HTMLAudioElement | null = null;

function playClip(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio(src);
    current = audio;
    const done = (ok: boolean) => {
      audio.onended = audio.onerror = null;
      if (current === audio) current = null;
      resolve(ok);
    };
    audio.onended = () => done(true);
    audio.onerror = () => done(false);
    audio.play().catch(() => done(false));
  });
}

/** Speak one future-self line: natural clip if available, browser voice otherwise. */
export async function speakLine(text: string, locale: Locale): Promise<void> {
  const clips = await loadClipManifest();
  const key = `${locale}/${lineHash(text)}`;
  if (clips.has(key)) {
    const ok = await playClip(`/audio/${key}.mp3`);
    if (ok) return;
  }
  await speakWithBrowser(text, locale);
}

export function stopAllSpeech() {
  if (current) {
    current.pause();
    current.onended?.(new Event('ended'));
  }
  stopBrowserSpeech();
}

export async function hasNaturalVoice(locale: Locale) {
  const clips = await loadClipManifest();
  for (const k of clips) if (k.startsWith(`${locale}/`)) return true;
  return false;
}

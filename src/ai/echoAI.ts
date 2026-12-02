import { ECHO_AI_PATH, type EchoAIRequest, type EchoAIResponse, type EchoSceneRequest } from './echoAITypes';

/**
 * Optional live AI for Memory Echo (Google Gemini via the local dev server).
 * The scripted, rule-based conversation always works on its own; AI only
 * (1) understands free answers better and (2) writes future-you's reply to them.
 * Used only when the server has a key AND the person has said yes to it.
 */

let status: Promise<boolean> | null = null;

export function aiAvailable(): Promise<boolean> {
  status ??= fetch(ECHO_AI_PATH, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : { enabled: false }))
    .then((j: { enabled?: boolean }) => Boolean(j.enabled))
    .catch(() => false);
  return status;
}

export async function askEchoAI(req: EchoAIRequest, timeoutMs = 8000): Promise<EchoAIResponse | null> {
  try {
    const r = await fetch(ECHO_AI_PATH, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as Partial<EchoAIResponse>;
    return typeof j.reply === 'string' && j.reply && typeof j.choice === 'string'
      ? { choice: j.choice, reply: j.reply, ...(typeof j.nextQuestion === 'string' && j.nextQuestion ? { nextQuestion: j.nextQuestion } : {}) }
      : null;
  } catch {
    return null;
  }
}

/** A scene written from the dog's profile facts, or null (then the scripted draft is used). */
export async function askEchoScene(req: EchoSceneRequest, timeoutMs = 8000): Promise<string | null> {
  try {
    const r = await fetch(ECHO_AI_PATH, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { scene?: unknown };
    return typeof j.scene === 'string' && j.scene ? j.scene : null;
  } catch {
    return null;
  }
}

/** Speech → text with Gemini (used when the browser's own speech recognition can't be reached). */
export async function transcribeAudio(blob: Blob, locale: 'sv' | 'en', timeoutMs = 15000): Promise<string | null> {
  try {
    const audio = await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result).split(',')[1] ?? '');
      fr.onerror = () => reject(fr.error);
      fr.readAsDataURL(blob);
    });
    const r = await fetch(ECHO_AI_PATH, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ task: 'transcribe', locale, mime: blob.type, audio }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { text?: unknown };
    return typeof j.text === 'string' && j.text.trim() ? j.text.trim() : null;
  } catch {
    return null;
  }
}

/* Consent: off until the person turns it on; remembered for this browser session only. */
const CONSENT_KEY = 'paw-promise-ai-consent';
export function readAIConsent(): boolean {
  try {
    return sessionStorage.getItem(CONSENT_KEY) === 'yes';
  } catch {
    return false;
  }
}
export function writeAIConsent(on: boolean) {
  try {
    sessionStorage.setItem(CONSENT_KEY, on ? 'yes' : 'no');
  } catch {
    /* ignore */
  }
}

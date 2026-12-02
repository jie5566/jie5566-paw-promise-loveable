import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '../i18n/strings';
import { transcribeAudio } from '../ai/echoAI';
import { canListen, createRecognizer, stopSpeaking, type Recognizer, type RecognitionEvent } from './speech';

const STT_KEY = 'paw-promise-stt';
const canRecord = () => typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
/**
 * iPhone / iPad (every browser there is WebKit). Safari's own speech recognition can crash the page
 * the moment it starts, above all in a home-screen web app, so it is never used there: speech goes
 * through the recording + Gemini path instead.
 */
export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** One shared AudioContext, created and resumed inside the tap (iOS keeps it suspended otherwise). */
let sharedCtx: AudioContext | null = null;
function audioContext(): AudioContext {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!sharedCtx || sharedCtx.state === 'closed') sharedCtx = new AC();
  void sharedCtx.resume?.().catch(() => {});
  return sharedCtx;
}

/** Call inside a tap that will lead to recording later (e.g. after a short delay). */
export const primeAudio = () => {
  if (canRecord()) audioContext();
};

/** Gemini reads webm/ogg directly; Safari only records mp4, so there we capture plain WAV instead. */
const compressedMime = () =>
  typeof MediaRecorder === 'undefined'
    ? ''
    : (['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg'].find((m) => MediaRecorder.isTypeSupported?.(m)) ?? '');

/** 16 kHz mono 16-bit WAV from captured Float32 chunks. */
function encodeWav(chunks: Float32Array[], inRate: number): Blob {
  const outRate = 16000;
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const input = new Float32Array(total);
  let o = 0;
  for (const c of chunks) {
    input.set(c, o);
    o += c.length;
  }
  const ratio = inRate / outRate;
  const len = Math.floor(total / ratio);
  const view = new DataView(new ArrayBuffer(44 + len * 2));
  const str = (at: number, t: string) => [...t].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
  str(0, 'RIFF');
  view.setUint32(4, 36 + len * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, outRate, true);
  view.setUint32(28, outRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  str(36, 'data');
  view.setUint32(40, len * 2, true);
  for (let i = 0; i < len; i++) {
    // Average the input samples that fall into this output sample (simple low-pass + resample).
    const a = Math.floor(i * ratio);
    const b = Math.min(total, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = a; j < b; j++) sum += input[j]!;
    const v = Math.max(-1, Math.min(1, b > a ? sum / (b - a) : 0));
    view.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return new Blob([view], { type: 'audio/wav' });
}

const cloudFirst = () => {
  try {
    return sessionStorage.getItem(STT_KEY) === 'cloud';
  } catch {
    return false;
  }
};

/** Technical microphone events → local troubleshooting log (no words, no audio). */
function micLog(event: string, extra: Record<string, unknown> = {}) {
  try {
    const body = JSON.stringify({ event, ua: navigator.userAgent.slice(0, 160), ...extra });
    void fetch('/api/client-log', { method: 'POST', body, keepalive: true }).catch(() => {});
  } catch {
    /* ignore */
  }
}

export type ListenState = 'idle' | 'listening' | 'denied' | 'error' | 'unsupported' | 'silent';

/**
 * Push-to-talk speech recognition. While listening, `interim` shows the live transcript.
 * When the person stops talking, `onFinal` receives the best transcripts (most likely first).
 *
 * Two engines: the browser's own speech recognition, and — when that is missing or can't reach its
 * service (`network`), and live AI is on — recording in the browser + transcription by Gemini via the
 * local server (`opts.cloud`). After one `network` error the cloud engine is used for the rest of the session.
 */
export function useListener(locale: Locale, onFinal: (alternatives: string[]) => void, opts: { cloud?: boolean } = {}) {
  const cloudRef = useRef(Boolean(opts.cloud));
  cloudRef.current = Boolean(opts.cloud);
  const [state, setState] = useState<ListenState>(() => (canListen() || (opts.cloud && canRecord()) ? 'idle' : 'unsupported'));
  useEffect(() => {
    if (opts.cloud && canRecord()) setState((s) => (s === 'unsupported' ? 'idle' : s));
  }, [opts.cloud]);
  const recorder = useRef<{ stop: () => void } | null>(null);
  const [interim, setInterim] = useState('');
  /** The browser's own reason when listening stopped (for troubleshooting). */
  const [reason, setReason] = useState('');
  const recRef = useRef<Recognizer | null>(null);
  const finalRef = useRef<string[]>([]);
  const interimRef = useRef('');
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  const startedAt = useRef(0);
  const userStopped = useRef(false);
  const stop = useCallback(() => {
    userStopped.current = true;
    recRef.current?.stop();
    recorder.current?.stop();
  }, []);

  /** Record in the browser, then let Gemini write down what was said. */
  const startCloud = useCallback(async () => {
    if (!canRecord()) return setState('unsupported');
    stopSpeaking();
    userStopped.current = false;
    startedAt.current = Date.now();
    setReason('');
    setInterim('');
    // Inside the tap, before any await: iOS only lets audio start from a user gesture.
    const ctx = audioContext();
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) {
      micLog('cloud-denied', { name: (e as Error).name });
      setReason((e as Error).name);
      return setState('denied');
    }
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const buf = new Float32Array(analyser.fftSize);

    // Two ways to capture: compressed (Chrome, Firefox) or plain WAV (Safari, iPhone).
    const mime = compressedMime();
    const chunks: Blob[] = [];
    const pcm: Float32Array[] = [];
    let rec: MediaRecorder | null = null;
    let proc: ScriptProcessorNode | null = null;
    if (mime) {
      rec = new MediaRecorder(stream, { mimeType: mime });
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
    } else {
      proc = ctx.createScriptProcessor(4096, 1, 1);
      proc.onaudioprocess = (e) => pcm.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      source.connect(proc);
      proc.connect(ctx.destination);
    }

    // Stop by itself: 1.6 s of quiet after speaking, 8 s with no speech, or 30 s at most.
    let spoke = false;
    let lastLoud = Date.now();
    let finished = false;
    const done = async () => {
      stream.getTracks().forEach((tr) => tr.stop());
      try {
        source.disconnect();
        proc?.disconnect();
      } catch {
        /* ignore */
      }
      recorder.current = null;
      if (!spoke && !userStopped.current) {
        micLog('cloud-silent', { ms: Date.now() - startedAt.current });
        return setState('silent');
      }
      setInterim('…');
      const blob = rec ? new Blob(chunks, { type: rec.mimeType || mime }) : encodeWav(pcm, ctx.sampleRate);
      micLog('cloud-transcribe', { bytes: blob.size, mime: blob.type, ms: Date.now() - startedAt.current });
      const text = await transcribeAudio(blob, locale);
      setInterim('');
      micLog('cloud-result', { ok: Boolean(text), chars: text?.length ?? 0 });
      if (text) {
        setState('idle');
        onFinalRef.current([text]);
      } else {
        setReason('transcribe');
        setState('error');
      }
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearInterval(timer);
      if (rec && rec.state !== 'inactive') rec.stop();
      else void done();
    };
    if (rec) rec.onstop = () => void done();
    const timer = window.setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const x of buf) sum += x * x;
      if (Math.sqrt(sum / buf.length) > 0.02) {
        spoke = true;
        lastLoud = Date.now();
      }
      const t = Date.now() - startedAt.current;
      if ((spoke && Date.now() - lastLoud > 1600) || (!spoke && t > 8000) || t > 30000) finish();
    }, 120);
    recorder.current = { stop: finish };
    rec?.start(250);
    micLog('cloud-start', { mime: rec?.mimeType ?? 'audio/wav', ctx: ctx.state });
    setState('listening');
  }, [locale]);

  const start = useCallback(() => {
    if (cloudRef.current && (!canListen() || cloudFirst() || isIOS())) return void startCloud();
    if (isIOS()) {
      // Never start Safari's own recognizer here (see isIOS); offer Gemini instead.
      setReason('ios');
      return setState('error');
    }
    if (!canListen()) return setState('unsupported');
    recRef.current?.abort();
    const rec = createRecognizer(locale);
    if (!rec) return setState('unsupported');
    recRef.current = rec;
    finalRef.current = [];
    interimRef.current = '';
    setInterim('');
    userStopped.current = false;
    startedAt.current = Date.now();
    setReason('');

    void navigator.permissions?.query({ name: 'microphone' as PermissionName }).then(
      (p) => micLog('start', { lang: rec.lang, permission: p.state }),
      () => micLog('start', { lang: rec.lang, permission: 'unknown' }),
    );
    rec.onstart = () => {
      micLog('onstart', { ms: Date.now() - startedAt.current });
      setState('listening');
    };
    const ext = rec as unknown as { onaudiostart: (() => void) | null; onspeechstart: (() => void) | null };
    ext.onaudiostart = () => micLog('audiostart', { ms: Date.now() - startedAt.current });
    ext.onspeechstart = () => micLog('speechstart', { ms: Date.now() - startedAt.current });
    rec.onresult = (e: RecognitionEvent) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i]!;
        text += res[0]?.transcript ?? '';
        if (res.isFinal) {
          const alts: string[] = [];
          for (let a = 0; a < res.length; a++) if (res[a]?.transcript) alts.push(res[a]!.transcript);
          finalRef.current = alts;
        }
      }
      interimRef.current = text;
      setInterim(text);
    };
    // A microphone that the browser (or an embedded browser) blocks often ends within a moment,
    // without a clear "not-allowed": treat that as blocked, so the person gets an explanation.
    const quick = () => !userStopped.current && Date.now() - startedAt.current < 1500;
    let switchToCloud = false;
    rec.onerror = (e) => {
      micLog('error', { error: e.error, ms: Date.now() - startedAt.current, userStopped: userStopped.current });
      if (e.error === 'network' && cloudRef.current && canRecord()) {
        // The browser's speech service is out of reach: use Gemini for the rest of this session.
        switchToCloud = true;
        try {
          sessionStorage.setItem(STT_KEY, 'cloud');
        } catch {
          /* ignore */
        }
        return;
      }
      setReason(e.error);
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') setState('denied');
      else if (e.error === 'aborted') setState(quick() ? 'denied' : 'idle');
      else if (e.error === 'no-speech') setState('silent');
      else setState('error');
    };
    rec.onend = () => {
      if (switchToCloud) {
        micLog('switch-to-cloud');
        void startCloud();
        return;
      }
      micLog('end', { ms: Date.now() - startedAt.current, gotFinal: finalRef.current.length > 0, gotInterim: Boolean(interimRef.current.trim()), userStopped: userStopped.current });
      const heard = Boolean(finalRef.current.length || interimRef.current.trim());
      if (!heard && quick()) setReason((r) => r || 'ended-early');
      setState((s) => (s === 'listening' ? (!heard && quick() ? 'denied' : 'idle') : s));
      // Some browsers end without a final result: fall back to the last interim text.
      const alts = finalRef.current.length ? finalRef.current : interimRef.current ? [interimRef.current] : [];
      setInterim('');
      if (alts.length && alts.some((a) => a.trim())) onFinalRef.current(alts);
    };
    try {
      rec.start();
    } catch (err) {
      micLog('start-threw', { name: (err as Error).name, message: (err as Error).message });
      setReason((err as Error).name || 'start-failed');
      setState('error');
    }
  }, [locale, startCloud]);

  useEffect(() => () => {
    recRef.current?.abort();
    recorder.current?.stop();
  }, []);

  return { state, interim, reason, start, stop, supported: state !== 'unsupported' };
}

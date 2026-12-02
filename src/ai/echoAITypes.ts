/** Shared between the browser and the local dev-server AI endpoint. No secrets here. */

export interface EchoAIRequest {
  locale: 'sv' | 'en';
  dog?: { name: string; facts: string[] };
  /** The person's own About-you answers, as short readable lines. */
  profile: string[];
  stage: { year: number; slot: string; topic: string; scenario: string[] };
  question: string;
  options: { id: string; label: string }[];
  /** Which layer the answered question was: motive, situation, feeling, value, gate, mirror, promise. */
  layer: string;
  /** The scripted next question (feeling / value / mirror), which AI may rephrase to build on these words. */
  next?: { layer: string; question: string };
  /** True when the person tapped a card (the choice is already certain). */
  tapped: boolean;
  words: string;
  earlier: { question: string; words: string }[];
}

export interface EchoAIResponse {
  choice: string;
  reply: string;
  /** Present only when `next` was sent: the next question, rephrased. */
  nextQuestion?: string;
}

/** Write one imagined scene for a station, from the dog's documented facts only. */
export interface EchoSceneRequest {
  task: 'scene';
  locale: 'sv' | 'en';
  dog: { name: string; facts: string[] };
  profile: string[];
  station: string;
  /** The only profile facts this scene may use. */
  facts: string[];
  /** The scripted version, to improve on. */
  draft: string;
  earlier: { question: string; words: string }[];
}

export const ECHO_AI_PATH = '/api/echo-ai';

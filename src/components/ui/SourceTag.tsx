import type { ReactNode } from 'react';

type Tone = 'imagined' | 'research' | 'rule' | 'profile' | 'answers' | 'idea';

const toneClass: Record<Tone, string> = {
  imagined: 'bg-white text-charcoal border border-charcoal/25 border-dashed',
  research: 'bg-charcoal text-white',
  rule: 'bg-charcoal text-white',
  profile: 'bg-mustard text-charcoal',
  answers: 'bg-white text-charcoal border border-charcoal/25',
  idea: 'bg-white text-charcoal border border-charcoal/25',
};

const icons: Record<Tone, ReactNode> = {
  imagined: <path d="M3 12c2-4 5-6 9-6s7 2 9 6c-2 4-5 6-9 6s-7-2-9-6Z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z" />,
  research: <path d="M5 19V9m7 10V5m7 14v-7" />,
  rule: <path d="M12 3v18M5 7l7-3 7 3M3 13l2-6 2 6a2 2 0 0 1-4 0Zm14 0 2-6 2 6a2 2 0 0 1-4 0Z" />,
  profile: <path d="M7 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM10 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm4 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm-2 5c-2.5 0-4 2.5-4 4.5 0 1.5 1.2 2 2.2 2 .8 0 1.2-.4 1.8-.4s1 .4 1.8.4c1 0 2.2-.5 2.2-2 0-2-1.5-4.5-4-4.5Z" />,
  answers: <path d="M4 5h16v11H8l-4 4V5Z" />,
  idea: <path d="M9 18h6m-5 3h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z" />,
};

/** Small label saying where a piece of content comes from. Icons are crisp SVG, never artwork. */
export function SourceTag({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex w-fit self-start items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.875rem] font-semibold leading-6 ${toneClass[tone]}`}
    >
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {icons[tone]}
      </svg>
      {children}
    </span>
  );
}

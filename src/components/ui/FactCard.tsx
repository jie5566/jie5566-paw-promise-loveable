import { facts, type FactId } from '../../content/facts';
import { sources } from '../../content/sources';
import { useLocale } from '../../i18n/LocaleProvider';
import { SourceTag } from './SourceTag';

/** A verified fact with its label and source. Visually distinct from the imagined story. */
export function FactCard({ id, compact = false }: { id: FactId; compact?: boolean }) {
  const { t, tr } = useLocale();
  const fact = facts[id];
  const src = sources[fact.source];
  return (
    <figure className={`rounded-card border border-charcoal/15 bg-blue-grey/60 ${compact ? 'p-3' : 'p-4'}`}>
      <SourceTag tone={fact.kind === 'rule' ? 'rule' : 'research'}>
        {fact.kind === 'rule' ? t.common.swedishRules : t.common.fromResearch}
      </SourceTag>
      <blockquote className="mt-2">{tr(fact.text)}</blockquote>
      <figcaption className="mt-1.5 text-[0.875rem] opacity-80">
        {src.url ? (
          <a href={src.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            {src.publisher} – {src.title}
            <span className="sr-only"> {t.a11y.opensNewTab}</span>
          </a>
        ) : (
          <>
            {src.publisher} – {src.title}
          </>
        )}
      </figcaption>
    </figure>
  );
}

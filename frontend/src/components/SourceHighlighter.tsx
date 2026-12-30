import type { ReactNode } from 'react';
import type { RequirementRecord } from '@engine/types';

interface SourceHighlighterProps {
  originalText: string;
  records: RequirementRecord[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

/**
 * Renders the verbatim original client request with clickable, keyboard-accessible
 * highlights mapped directly to exact UTF-16 code unit spans.
 */
export function SourceHighlighter({
  originalText,
  records,
  activeId,
  onSelect,
}: SourceHighlighterProps) {
  const linked = records
    .filter(
      (r) =>
        r.origin === 'client' &&
        r.status !== 'missing' &&
        r.startOffset !== null &&
        r.endOffset !== null &&
        r.startOffset >= 0 &&
        r.endOffset > r.startOffset &&
        r.endOffset <= originalText.length,
    )
    .sort((a, b) => (a.startOffset ?? 0) - (b.startOffset ?? 0));

  // Ensure strictly non-overlapping rendering sequence
  const nonOverlapping: RequirementRecord[] = [];
  let cursorEnd = 0;
  for (const r of linked) {
    if (r.startOffset! >= cursorEnd) {
      nonOverlapping.push(r);
      cursorEnd = r.endOffset!;
    }
  }

  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const rec of nonOverlapping) {
    const start = rec.startOffset!;
    const end = rec.endOffset!;

    if (start > cursor) {
      nodes.push(<span key={`plain-${cursor}`}>{originalText.slice(cursor, start)}</span>);
    }

    const isActive = activeId === rec.id;
    const statusClass = rec.status === 'confirmed' ? 'confirmed' : 'unclear';
    const labelSuffix =
      rec.status === 'confirmed' ? 'Confirmed requirement' : 'Unclear wording';

    nodes.push(
      <mark
        key={rec.id}
        data-source-id={rec.id}
        data-cursor="trace"
        role="button"
        tabIndex={0}
        aria-pressed={isActive}
        aria-label={`${labelSuffix}: ${rec.sourceQuote} at offsets ${start} to ${end}. Click to inspect linked card.`}
        title={`${labelSuffix} · [${start}:${end}]${rec.safeguardTag === 'negation' ? ' · Negation safeguard' : ''}`}
        className={`src-highlight ${statusClass} ${isActive ? 'active' : ''}`}
        onClick={() => onSelect(rec.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(rec.id);
          }
        }}
      >
        {originalText.slice(start, end)}
      </mark>,
    );

    cursor = end;
  }

  if (cursor < originalText.length) {
    nodes.push(<span key={`plain-end-${cursor}`}>{originalText.slice(cursor)}</span>);
  }

  return <div className="source-display">{nodes}</div>;
}

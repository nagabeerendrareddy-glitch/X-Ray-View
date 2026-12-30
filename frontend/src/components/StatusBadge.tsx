import { AlertTriangle, Check, Minus, Users } from 'lucide-react';
import type { Origin, RequirementStatus, SafeguardTag } from '@engine/types';

interface StatusBadgeProps {
  status: RequirementStatus;
  origin: Origin;
  compact?: boolean;
}

export function StatusBadge({ status, origin, compact }: StatusBadgeProps) {
  if (origin === 'team') {
    return (
      <span className="status-badge team">
        <Users size={compact ? 11 : 12} aria-hidden="true" />
        Added by team
      </span>
    );
  }
  if (status === 'confirmed') {
    return (
      <span className="status-badge confirmed">
        <Check size={compact ? 11 : 12} strokeWidth={2.75} aria-hidden="true" />
        Confirmed
      </span>
    );
  }
  if (status === 'unclear') {
    return (
      <span className="status-badge unclear">
        <AlertTriangle size={compact ? 11 : 12} aria-hidden="true" />
        Unclear
      </span>
    );
  }
  return (
    <span className="status-badge missing">
      <Minus size={compact ? 11 : 12} strokeWidth={2.75} aria-hidden="true" />
      To be confirmed
    </span>
  );
}

export function SafeguardBadge({ tag }: { tag?: SafeguardTag }) {
  if (!tag || tag === 'missing_field' || tag === 'manual_team') return null;

  const map: Record<string, { label: string; cls: string }> = {
    negation: { label: 'Negation', cls: 'safeguard-pill' },
    vague_term: { label: 'Vague term', cls: 'safeguard-pill' },
    vague_timeline: { label: 'Vague timeline', cls: 'safeguard-pill' },
    evidence_failed: { label: 'Gate rejected', cls: 'safeguard-pill' },
    repeated_phrase: { label: 'Repeated span', cls: 'safeguard-pill repeated' },
    user_recovered: { label: 'Recovered text', cls: 'safeguard-pill repeated' },
    ambiguous_context: { label: 'Needs review', cls: 'safeguard-pill' },
  };

  const entry = map[tag];
  if (!entry) return null;
  return <span className={entry.cls}>{entry.label}</span>;
}

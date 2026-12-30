import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Logo } from './Logo';

export type AppStage = 'input' | 'xray' | 'classification' | 'outputs';

interface HeaderProps {
  stage: AppStage;
  hasAnalysis: boolean;
  onSelectStage: (stage: AppStage) => void;
  onOpenRules: () => void;
  onReset: () => void;
}

const STAGES: Array<{ id: AppStage; num: string; label: string }> = [
  { id: 'input', num: '01', label: 'Request' },
  { id: 'xray', num: '02', label: 'X-Ray View' },
  { id: 'classification', num: '03', label: 'Classify' },
  { id: 'outputs', num: '04', label: 'Outputs' },
];

export function Header({
  stage,
  hasAnalysis,
  onSelectStage,
  onOpenRules,
  onReset,
}: HeaderProps) {
  return (
    <header className="top-header">
      <div className="top-header-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onSelectStage('input')}
          aria-label="X-Ray View home"
        >
          <Logo size={30} showWordmark />
        </button>

        <nav className="stage-nav" aria-label="X-Ray View workflow stages">
          {STAGES.map((s) => {
            const disabled = s.id !== 'input' && !hasAnalysis;
            return (
              <button
                key={s.id}
                type="button"
                className={`stage-tab ${stage === s.id ? 'active' : ''}`}
                disabled={disabled}
                aria-current={stage === s.id ? 'step' : undefined}
                onClick={() => onSelectStage(s.id)}
              >
                <span className="stage-num">{s.num}</span>
                <span>{s.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenRules}
            aria-label="Inspect rule sets and self-tests"
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span>Rules</span>
          </button>
          {hasAnalysis && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onReset}
              title="Start over with a new client request"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span className="hide-mobile">New</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

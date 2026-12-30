import { AlertTriangle, ArrowRight, Check, Minus, ShieldCheck, Users } from 'lucide-react';
import type { AnalysisResult } from '@engine/types';
import { SafeguardBadge } from './StatusBadge';

interface ClassificationBoardProps {
  analysis: AnalysisResult;
  onInspectInXRay: (id: string) => void;
  onNextStage: () => void;
}

export function ClassificationBoard({
  analysis,
  onInspectInXRay,
  onNextStage,
}: ClassificationBoardProps) {
  const confirmed = analysis.records.filter(
    (r) => r.status === 'confirmed' && r.origin === 'client',
  );
  const unclear = analysis.records.filter(
    (r) => r.status === 'unclear' && r.origin === 'client',
  );
  const missing = analysis.records.filter((r) => r.status === 'missing');
  const team = analysis.records.filter((r) => r.origin === 'team');

  return (
    <section className="stage-enter" aria-labelledby="classification-heading">
      <div className="stage-intro">
        <div className="stage-eyebrow">
          <span>03 · THREE-WAY CLASSIFICATION &amp; SAFEGUARDS</span>
        </div>
        <h1 id="classification-heading" className="stage-title">
          Clear text labels alongside color — never guess.
        </h1>
        <p className="stage-subtitle">
          Every requirement is sorted with its exact proof or safely flagged as Unclear or Missing.
          Click any item to jump straight to its source span in X-Ray View.
        </p>
      </div>

      <div className="board-grid">
        {/* Column 1: Confirmed */}
        <div className="board-col confirmed">
          <div className="board-col-header">
            <h2 className="board-col-title">
              <Check size={18} strokeWidth={2.75} aria-hidden="true" />
              Confirmed
            </h2>
            <span className="status-badge confirmed">{confirmed.length} items</span>
          </div>
          <p className="board-col-sub">Verified quote + locked UTF-16 start/end offsets</p>

          <div className="board-col-list">
            {confirmed.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: '#a7a6ad', margin: '8px 4px' }}>
                No explicit requirements verified yet.
              </p>
            ) : (
              confirmed.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="board-item"
                  onClick={() => onInspectInXRay(item.id)}
                >
                  <div className="board-item-top">
                    <span className="board-item-title">{item.text}</span>
                    {item.startOffset !== null && item.endOffset !== null && (
                      <span className="offset-tag verified">
                        [{item.startOffset}:{item.endOffset}]
                      </span>
                    )}
                  </div>
                  <p className="board-item-quote">“{item.sourceQuote}”</p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Unclear */}
        <div className="board-col unclear">
          <div className="board-col-header">
            <h2 className="board-col-title">
              <AlertTriangle size={18} aria-hidden="true" />
              Unclear
            </h2>
            <span className="status-badge unclear">{unclear.length} items</span>
          </div>
          <p className="board-col-sub">Vague words &amp; negations routed for safety</p>

          <div className="board-col-list">
            {unclear.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: '#a7a6ad', margin: '8px 4px' }}>
                No vague wording or negations flagged.
              </p>
            ) : (
              unclear.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="board-item"
                  onClick={() => onInspectInXRay(item.id)}
                >
                  <div className="board-item-top">
                    <span className="board-item-title">{item.text}</span>
                    <SafeguardBadge tag={item.safeguardTag} />
                  </div>
                  <p className="board-item-quote">
                    {item.sourceQuote ? `“${item.sourceQuote}” ` : ''}
                    {item.startOffset !== null && item.endOffset !== null && (
                      <span className="offset-tag">[{item.startOffset}:{item.endOffset}]</span>
                    )}
                  </p>
                  <p style={{ margin: '5px 0 0', fontSize: '0.75rem', color: '#a7a6ad' }}>
                    {item.explanation}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Missing */}
        <div className="board-col missing">
          <div className="board-col-header">
            <h2 className="board-col-title">
              <Minus size={18} strokeWidth={2.75} aria-hidden="true" />
              Missing
            </h2>
            <span className="status-badge missing">{missing.length} items</span>
          </div>
          <p className="board-col-sub">Unstated details — nothing invented or assumed</p>

          <div className="board-col-list">
            {missing.length === 0 ? (
              <p style={{ fontSize: '0.84rem', color: '#a7a6ad', margin: '8px 4px' }}>
                All baseline project decisions are addressed.
              </p>
            ) : (
              missing.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="board-item"
                  onClick={() => onInspectInXRay(item.id)}
                >
                  <div className="board-item-top">
                    <span className="board-item-title">{item.text}</span>
                    <span className="status-badge missing" style={{ fontSize: '0.67rem', padding: '1px 7px' }}>
                      To be confirmed
                    </span>
                  </div>
                  <p className="board-item-quote">No source text in message</p>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {team.length > 0 && (
        <div
          style={{
            marginTop: 18,
            background: 'rgba(76, 201, 255, 0.12)',
            border: '1px solid rgba(76, 201, 255, 0.36)',
            borderRadius: 14,
            padding: '14px 18px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#4cc9ff',
              marginBottom: 8,
            }}
          >
            <Users size={15} aria-hidden="true" />
            Added by team ({team.length}) — kept separate from client text
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {team.map((t) => (
              <button
                key={t.id}
                type="button"
                className="status-badge team"
                style={{ padding: '5px 11px', fontSize: '0.78rem', cursor: 'pointer' }}
                onClick={() => onInspectInXRay(t.id)}
              >
                {t.text} · No client quote
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Safeguard rule bar straight from video 00:32-00:36 */}
      <div className="safeguard-banner">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
          <ShieldCheck size={17} aria-hidden="true" />
          <strong>Safeguard rule:</strong> When in doubt, choose Unclear over Confirmed.
        </span>
        <span style={{ fontWeight: 700, color: '#f4f1ec', fontSize: '0.8rem' }}>
          Human review required before sending
        </span>
      </div>

      <div className="next-step-bar">
        <span style={{ fontSize: '0.82rem', color: '#a7a6ad' }}>
          Click any card above to inspect its source span and provenance.
        </span>
        <button type="button" className="btn btn-primary" onClick={onNextStage}>
          <span>Open Copy-Ready Outputs</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

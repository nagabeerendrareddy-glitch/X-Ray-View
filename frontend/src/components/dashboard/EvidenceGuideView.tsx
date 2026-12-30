import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Minus,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { runSelfTests } from '@engine/analyzer';

export function EvidenceGuideView() {
  const selfTests = runSelfTests();
  const passed = selfTests.filter((t) => t.passed).length;

  return (
    <section className="stage-enter" aria-labelledby="ws-guide-heading">
      <div className="ws-page-head">
        <div>
          <h1 id="ws-guide-heading" className="ws-page-title">
            Evidence Guide
          </h1>
          <p className="ws-page-sub">
            How X-Ray View guarantees traceability, provenance, and honest uncertainty before you
            commit to project scope.
          </p>
        </div>
      </div>

      <div className="ws-panel">
        <h2 className="ws-panel-title">The Core Gate Formula</h2>
        <p className="ws-panel-sub">
          Every Confirmed point must satisfy strict JavaScript UTF-16 code unit equality inside
          the exact active client message. If the check fails, it is automatically downgraded to
          Unclear.
        </p>
        <div
          style={{
            padding: '14px 18px',
            borderRadius: 12,
            background: '#07070a',
            color: '#46e3a8',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          originalText.slice(startOffset, endOffset) === sourceQuote
        </div>
      </div>

      <div className="ws-kpi-grid" style={{ marginBottom: 18 }}>
        <div className="ws-panel" style={{ margin: 0, borderTop: '3.5px solid #46e3a8' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, color: '#46e3a8', marginBottom: 6 }}>
            <Check size={16} strokeWidth={2.75} />
            Confirmed
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#a7a6ad', lineHeight: 1.5 }}>
            Explicit client statement backed by a verified exact substring and locked character
            offsets.
          </p>
        </div>

        <div className="ws-panel" style={{ margin: 0, borderTop: '3.5px solid #ffb547' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, color: '#ffb547', marginBottom: 6 }}>
            <AlertTriangle size={16} />
            Unclear
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#a7a6ad', lineHeight: 1.5 }}>
            Vague terms (<em>modern, quickly, ASAP</em>) or negated phrases (
            <em>do not need online payments</em>) routed safely for clarification.
          </p>
        </div>

        <div className="ws-panel" style={{ margin: 0, borderTop: '3.5px solid #6d6c75' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, color: '#b8b7bf', marginBottom: 6 }}>
            <Minus size={16} strokeWidth={2.75} />
            Missing / TBC
          </div>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#a7a6ad', lineHeight: 1.5 }}>
            Unstated decisions (budget, deadline, page count, approval owner). Shown with zero
            invented highlights.
          </p>
        </div>
      </div>

      <div className="ws-panel" style={{ borderLeft: '4px solid #4cc9ff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
          <Users size={16} color="#4cc9ff" />
          <h2 className="ws-panel-title" style={{ margin: 0, color: '#4cc9ff' }}>
            Overrides &amp; Team Provenance
          </h2>
        </div>
        <p style={{ margin: 0, fontSize: '0.84rem', color: '#a7a6ad', lineHeight: 1.55 }}>
          Whenever you override a brief’s original message from the dashboard or X-Ray toolbar,
          X-Ray View flags the brief <strong>Overridden source</strong>, keeps the initial snapshot
          for one-click revert, and re-runs offset verification. Manual team additions stay labeled{' '}
          <strong>Added by team</strong> and never masquerade as client quotes.
        </p>
      </div>

      <div className="ws-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#46e3a8" />
            <h2 className="ws-panel-title" style={{ margin: 0 }}>
              Live Round 3 Safeguard Self-Tests
            </h2>
          </div>
          <span className="status-badge confirmed">
            {passed}/{selfTests.length} Passing
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
          {selfTests.map((t) => (
            <div key={t.id} className={`test-case-card ${t.passed ? 'pass' : 'fail'}`} style={{ margin: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f4f1ec', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  {t.passed ? <CheckCircle2 size={14} color="#46e3a8" /> : <XCircle size={14} color="#ff3d5a" />}
                  {t.name}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.74rem', color: t.passed ? '#46e3a8' : '#ff8a9a', fontWeight: 600 }}>
                {t.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

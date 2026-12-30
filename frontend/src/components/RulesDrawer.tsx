import { useState } from 'react';
import { CheckCircle2, Plus, ShieldCheck, X, XCircle } from 'lucide-react';
import { runSelfTests } from '@engine/analyzer';
import { NEGATION_PATTERNS, PHRASE_RULES, VAGUE_RULES } from '@engine/rules';
import type { RuleConfig } from '@engine/types';

interface RulesDrawerProps {
  open: boolean;
  config: RuleConfig;
  onUpdateConfig: (config: RuleConfig) => void;
  onClose: () => void;
}

export function RulesDrawer({ open, config, onUpdateConfig, onClose }: RulesDrawerProps) {
  const [newTerm, setNewTerm] = useState('');
  const [tab, setTab] = useState<'tests' | 'rules'>('tests');

  if (!open) return null;

  const selfTests = runSelfTests();
  const passedCount = selfTests.filter((t) => t.passed).length;

  const toggleBuiltInVague = (term: string) => {
    const key = term.toLowerCase();
    const exists = config.disabledVagueTerms.some((t) => t.toLowerCase() === key);
    onUpdateConfig({
      ...config,
      disabledVagueTerms: exists
        ? config.disabledVagueTerms.filter((t) => t.toLowerCase() !== key)
        : [...config.disabledVagueTerms, term],
    });
  };

  const addCustomTerm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTerm.trim();
    if (!cleaned) return;
    if (
      config.customVagueTerms.some((t) => t.toLowerCase() === cleaned.toLowerCase()) ||
      VAGUE_RULES.some((v) => v.term.toLowerCase() === cleaned.toLowerCase())
    ) {
      setNewTerm('');
      return;
    }
    onUpdateConfig({
      ...config,
      customVagueTerms: [...config.customVagueTerms, cleaned],
    });
    setNewTerm('');
  };

  const removeCustomTerm = (term: string) => {
    onUpdateConfig({
      ...config,
      customVagueTerms: config.customVagueTerms.filter((t) => t !== term),
    });
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-drawer-title"
      onClick={onClose}
    >
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <h2
              id="rules-drawer-title"
              style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#f4f1ec' }}
            >
              Inspectable Rule Engine
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#a7a6ad' }}>
              Zero black-box AI — pure client-side TypeScript patterns.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close rules inspector"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '12px 22px 0', borderBottom: '1px solid rgba(255, 255, 255, 0.12)', display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`filter-pill ${tab === 'tests' ? 'active' : ''}`}
            style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottom: 'none', paddingBottom: 9 }}
            onClick={() => setTab('tests')}
          >
            Self-Tests ({passedCount}/{selfTests.length} PASS)
          </button>
          <button
            type="button"
            className={`filter-pill ${tab === 'rules' ? 'active' : ''}`}
            style={{ borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderBottom: 'none', paddingBottom: 9 }}
            onClick={() => setTab('rules')}
          >
            Vague Word List &amp; Rules
          </button>
        </div>

        <div className="drawer-body">
          {tab === 'tests' ? (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 12px',
                  background: 'rgba(70, 227, 168, 0.12)',
                  border: '1px solid rgba(70, 227, 168, 0.38)',
                  borderRadius: 10,
                  color: '#46e3a8',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  marginBottom: 14,
                }}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                Live Round 3 safeguard verification executed in your browser: {passedCount}/{selfTests.length} passed.
              </div>

              {selfTests.map((t) => (
                <div key={t.id} className={`test-case-card ${t.passed ? 'pass' : 'fail'}`}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: '0.83rem', fontWeight: 700, color: '#f4f1ec', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {t.passed ? (
                        <CheckCircle2 size={15} color="#46e3a8" aria-hidden="true" />
                      ) : (
                        <XCircle size={15} color="#ff3d5a" aria-hidden="true" />
                      )}
                      {t.name}
                    </span>
                    <span className="offset-tag">{t.category}</span>
                  </div>
                  <p style={{ margin: '0 0 3px', fontSize: '0.75rem', color: '#a7a6ad' }}>
                    Input: <em>“{t.input}”</em>
                  </p>
                  <p style={{ margin: 0, fontSize: '0.74rem', color: t.passed ? '#46e3a8' : '#ff8a9a', fontWeight: 600 }}>
                    {t.detail}
                  </p>
                </div>
              ))}
            </>
          ) : (
            <>
              <p style={{ fontSize: '0.82rem', color: '#a7a6ad', marginTop: 0 }}>
                Toggle built-in vague terms or add custom industry terms. Any change immediately
                re-runs on your current request.
              </p>

              <form onSubmit={addCustomTerm} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <input
                  type="text"
                  className="field-input"
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value)}
                  placeholder="Add custom vague term (e.g. futuristic)…"
                  aria-label="Add custom vague term"
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  <Plus size={14} />
                  Add
                </button>
              </form>

              {config.customVagueTerms.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div className="source-eyebrow" style={{ marginBottom: 8 }}>
                    Custom terms ({config.customVagueTerms.length})
                  </div>
                  <div className="chip-wrap">
                    {config.customVagueTerms.map((term) => (
                      <span key={term} className="term-chip">
                        {term}
                        <button
                          type="button"
                          onClick={() => removeCustomTerm(term)}
                          aria-label={`Remove ${term}`}
                          style={{ border: 'none', background: 'transparent', padding: 0, display: 'inline-flex', color: 'inherit' }}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="source-eyebrow" style={{ marginBottom: 8 }}>
                Built-in vague wording ({VAGUE_RULES.length}) — click to toggle
              </div>
              <div className="chip-wrap" style={{ marginBottom: 20 }}>
                {VAGUE_RULES.map((v) => {
                  const disabled = config.disabledVagueTerms.some(
                    (t) => t.toLowerCase() === v.term.toLowerCase(),
                  );
                  return (
                    <button
                      key={v.term}
                      type="button"
                      className={`term-chip ${disabled ? 'disabled' : ''}`}
                      style={{ cursor: 'pointer' }}
                      onClick={() => toggleBuiltInVague(v.term)}
                      title={v.explanation}
                    >
                      {v.term}
                    </button>
                  );
                })}
              </div>

              <div className="source-eyebrow" style={{ marginBottom: 6 }}>
                Pipeline summary
              </div>
              <div style={{ fontSize: '0.8rem', color: '#a7a6ad', lineHeight: 1.6 }}>
                <div>· <strong>{NEGATION_PATTERNS.length}</strong> clause-level negation guard families</div>
                <div>· <strong>{PHRASE_RULES.length}</strong> deliverable, feature, budget, date &amp; ownership patterns</div>
                <div>· <strong>7</strong> baseline missing-field checks (never fabricated)</div>
                <div>· Evidence Gate: <code className="mono">originalText.slice(start, end) === quote</code></div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

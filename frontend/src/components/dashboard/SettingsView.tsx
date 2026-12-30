import { useState } from 'react';
import { Download, Plus, RotateCcw, ShieldCheck, Trash2, X } from 'lucide-react';
import { VAGUE_RULES } from '@engine/rules';
import type { RuleConfig } from '@engine/types';
import type { BriefRecord } from '@engine/workspace';

interface SettingsViewProps {
  briefs: BriefRecord[];
  ruleConfig: RuleConfig;
  persistEnabled: boolean;
  onTogglePersist: () => void;
  onUpdateRuleConfig: (cfg: RuleConfig) => void;
  onResetDemoWorkspace: () => void;
  onClearAllBriefs: () => void;
}

export function SettingsView({
  briefs,
  ruleConfig,
  persistEnabled,
  onTogglePersist,
  onUpdateRuleConfig,
  onResetDemoWorkspace,
  onClearAllBriefs,
}: SettingsViewProps) {
  const [newTerm, setNewTerm] = useState('');

  const addCustomTerm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTerm.trim();
    if (!cleaned) return;
    if (
      ruleConfig.customVagueTerms.some((t) => t.toLowerCase() === cleaned.toLowerCase()) ||
      VAGUE_RULES.some((v) => v.term.toLowerCase() === cleaned.toLowerCase())
    ) {
      setNewTerm('');
      return;
    }
    onUpdateRuleConfig({
      ...ruleConfig,
      customVagueTerms: [...ruleConfig.customVagueTerms, cleaned],
    });
    setNewTerm('');
  };

  const removeCustomTerm = (term: string) => {
    onUpdateRuleConfig({
      ...ruleConfig,
      customVagueTerms: ruleConfig.customVagueTerms.filter((t) => t !== term),
    });
  };

  const toggleBuiltIn = (term: string) => {
    const key = term.toLowerCase();
    const disabled = ruleConfig.disabledVagueTerms.some((t) => t.toLowerCase() === key);
    onUpdateRuleConfig({
      ...ruleConfig,
      disabledVagueTerms: disabled
        ? ruleConfig.disabledVagueTerms.filter((t) => t.toLowerCase() !== key)
        : [...ruleConfig.disabledVagueTerms, term],
    });
  };

  const exportWorkspace = () => {
    const blob = new Blob([JSON.stringify({ briefs, ruleConfig, exportedAt: new Date().toISOString() }, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xray-view-workspace.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="stage-enter" aria-labelledby="ws-settings-heading">
      <div className="ws-page-head">
        <div>
          <h1 id="ws-settings-heading" className="ws-page-title">
            Settings
          </h1>
          <p className="ws-page-sub">
            Manage local browser storage, custom vague-word rules, and workspace exports.
          </p>
        </div>
      </div>

      <div className="ws-panel">
        <h2 className="ws-panel-title">Privacy &amp; Local Storage</h2>
        <p className="ws-panel-sub">
          Everything runs strictly in your browser. Zero client text is ever sent to a server or external AI API.
        </p>

        <div className="ws-setting-row">
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f4f1ec' }}>
              Save briefs in this browser
            </div>
            <div style={{ fontSize: '0.78rem', color: '#a7a6ad' }}>
              Keeps your added briefs, overrides, and team notes across page refreshes using localStorage.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={persistEnabled}
            className={`ws-toggle ${persistEnabled ? 'on' : ''}`}
            onClick={onTogglePersist}
            aria-label="Toggle local browser storage"
          >
            <span className="ws-toggle-knob" />
          </button>
        </div>

        <div className="ws-setting-row">
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f4f1ec' }}>
              Export full workspace
            </div>
            <div style={{ fontSize: '0.78rem', color: '#a7a6ad' }}>
              Download all {briefs.length} brief{briefs.length === 1 ? '' : 's'}, evidence offsets, overrides, and rules as JSON.
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportWorkspace}>
            <Download size={14} aria-hidden="true" />
            Export JSON
          </button>
        </div>

        <div className="ws-setting-row">
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f4f1ec' }}>
              Reset demo briefs
            </div>
            <div style={{ fontSize: '0.78rem', color: '#a7a6ad' }}>
              Restores the 3 starter briefs (Maya’s Bakery, Campus Event Portal, Cornerstone Portfolio).
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onResetDemoWorkspace}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset Demo
          </button>
        </div>

        <div className="ws-setting-row">
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#ff5a6e' }}>
              Clear all briefs
            </div>
            <div style={{ fontSize: '0.78rem', color: '#a7a6ad' }}>
              Removes every brief from the local workspace immediately.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ color: '#ff5a6e', borderColor: 'rgba(255, 61, 90, 0.42)' }}
            onClick={onClearAllBriefs}
          >
            <Trash2 size={14} aria-hidden="true" />
            Clear All
          </button>
        </div>
      </div>

      <div className="ws-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <ShieldCheck size={18} color="#46e3a8" aria-hidden="true" />
          <h2 className="ws-panel-title" style={{ margin: 0 }}>
            Custom Vague-Term Rules
          </h2>
        </div>
        <p className="ws-panel-sub">
          Add domain-specific ambiguous words or toggle built-in patterns. Changes immediately re-analyze all briefs.
        </p>

        <form onSubmit={addCustomTerm} style={{ display: 'flex', gap: 8, marginBottom: 16, maxWidth: 460 }}>
          <input
            type="text"
            className="field-input"
            value={newTerm}
            onChange={(e) => setNewTerm(e.target.value)}
            placeholder="e.g. futuristic, sleeker, enterprise-grade…"
            aria-label="Add custom vague term"
          />
          <button type="submit" className="btn btn-teal btn-sm" disabled={!newTerm.trim()}>
            <Plus size={14} />
            Add
          </button>
        </form>

        {ruleConfig.customVagueTerms.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <div className="source-eyebrow" style={{ marginBottom: 8 }}>
              Custom terms ({ruleConfig.customVagueTerms.length})
            </div>
            <div className="chip-wrap">
              {ruleConfig.customVagueTerms.map((term) => (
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
        <div className="chip-wrap">
          {VAGUE_RULES.map((v) => {
            const disabled = ruleConfig.disabledVagueTerms.some(
              (t) => t.toLowerCase() === v.term.toLowerCase(),
            );
            return (
              <button
                key={v.term}
                type="button"
                className={`term-chip ${disabled ? 'disabled' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => toggleBuiltIn(v.term)}
              >
                {v.term}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

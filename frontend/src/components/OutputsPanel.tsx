import { useState } from 'react';
import {
  Check,
  ClipboardCheck,
  Copy,
  Download,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import {
  formatBriefText,
  formatChecklistText,
  formatQuestionsText,
  getPrioritizedQuestions,
} from '@engine/analyzer';
import type { AnalysisResult } from '@engine/types';
import { StatusBadge } from './StatusBadge';

interface OutputsPanelProps {
  analysis: AnalysisResult;
  onToggleChecked: (id: string) => void;
  onToggleQuestion: (id: string) => void;
  onUpdateQuestion: (id: string, question: string) => void;
}

type CopyTarget = 'brief' | 'checklist' | 'questions' | null;

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function OutputsPanel({
  analysis,
  onToggleChecked,
  onToggleQuestion,
  onUpdateQuestion,
}: OutputsPanelProps) {
  const [viewMode, setViewMode] = useState<'split' | 'brief'>('split');
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null);
  const [editingQId, setEditingQId] = useState<string | null>(null);

  const confirmedDeliverables = analysis.records.filter(
    (r) => r.status === 'confirmed' && r.origin === 'client',
  );
  const openItems = analysis.records.filter(
    (r) => r.status !== 'confirmed' || r.origin === 'team',
  );
  const priorityOrder = { high: 0, med: 1, low: 2 };
  const allQuestionRecords = analysis.records
    .filter((r) => r.status === 'unclear' || r.status === 'missing')
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  const activeQuestionsCount = getPrioritizedQuestions(analysis).length;

  const handleCopy = async (target: CopyTarget, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedTarget(target);
    window.setTimeout(() => setCopiedTarget(null), 2000);
  };

  const briefText = formatBriefText(analysis);
  const checklistText = formatChecklistText(analysis);
  const questionsText = formatQuestionsText(analysis);

  return (
    <section className="stage-enter" aria-labelledby="outputs-heading">
      <div className="stage-intro">
        <div className="stage-eyebrow">
          <span>04 · OUTPUTS &amp; HUMAN APPROVAL</span>
        </div>
        <h1 id="outputs-heading" className="stage-title">
          Copy-ready checklist and prioritized questions.
        </h1>
        <p className="stage-subtitle">
          Share clear questions yourself, review together, and confirm final scope before starting
          work. Copy each output independently or export locally.
        </p>
      </div>

      {/* Mode toggle + export convenience bar */}
      <div className="outputs-tabs-bar">
        <div className="filter-pills" role="tablist" aria-label="Output view mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'split'}
            className={`filter-pill ${viewMode === 'split' ? 'active' : ''}`}
            onClick={() => setViewMode('split')}
          >
            Checklist &amp; Questions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'brief'}
            className={`filter-pill ${viewMode === 'brief' ? 'active' : ''}`}
            onClick={() => setViewMode('brief')}
          >
            <FileText size={12} style={{ marginRight: 5, verticalAlign: '-1px' }} aria-hidden="true" />
            Editable Draft Brief
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className={`btn btn-secondary btn-sm ${copiedTarget === 'brief' ? 'btn-copied' : ''}`}
            data-cursor="copy"
            onClick={() => handleCopy('brief', briefText)}
          >
            {copiedTarget === 'brief' ? <Check size={14} /> : <Copy size={14} />}
            <span>{copiedTarget === 'brief' ? 'Brief Copied!' : 'Copy Brief'}</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => downloadFile(briefText, 'xray-view-draft.md', 'text/markdown;charset=utf-8')}
          >
            <Download size={14} aria-hidden="true" />
            <span>.md</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              downloadFile(
                JSON.stringify(analysis, null, 2),
                'xray-view-evidence.json',
                'application/json;charset=utf-8',
              )
            }
          >
            <Download size={14} aria-hidden="true" />
            <span>.json</span>
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => window.print()}
            title="Print or save as PDF"
          >
            <Printer size={14} aria-hidden="true" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {viewMode === 'split' ? (
        <div className="outputs-grid">
          {/* LEFT: Project Checklist (echoes video 00:48!) */}
          <div className="output-card">
            <div className="output-card-header">
              <div>
                <h2 className="output-card-title">Project Checklist</h2>
                <p className="output-card-sub">Confirmed deliverables separated from open items.</p>
              </div>
              <button
                type="button"
                className={`btn btn-primary btn-sm ${copiedTarget === 'checklist' ? 'btn-copied' : ''}`}
                data-cursor="copy"
                onClick={() => handleCopy('checklist', checklistText)}
              >
                {copiedTarget === 'checklist' ? <ClipboardCheck size={14} /> : <Copy size={14} />}
                <span>{copiedTarget === 'checklist' ? 'Copied!' : 'Copy Checklist'}</span>
              </button>
            </div>

            <div className="output-card-body">
              <div className="output-section-label confirmed">
                Confirmed deliverables ({confirmedDeliverables.length})
              </div>

              {confirmedDeliverables.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: '#a7a6ad' }}>
                  No confirmed deliverables yet. Unresolved items remain separated below.
                </p>
              ) : (
                confirmedDeliverables.map((item) => (
                  <div
                    key={item.id}
                    className={`check-row ${item.checked ? 'checked' : ''}`}
                  >
                    <label className="check-label-wrap">
                      <input
                        type="checkbox"
                        className="check-box"
                        checked={Boolean(item.checked)}
                        onChange={() => onToggleChecked(item.id)}
                      />
                      <span className="check-label">{item.text}</span>
                    </label>
                    {item.startOffset !== null && item.endOffset !== null && (
                      <span className="offset-tag verified">
                        [{item.startOffset}:{item.endOffset}]
                      </span>
                    )}
                  </div>
                ))
              )}

              <div className="output-section-label open">
                Open items — confirm before start ({openItems.length})
              </div>

              {openItems.length === 0 ? (
                <p style={{ fontSize: '0.84rem', color: '#a7a6ad' }}>
                  All items are confirmed.
                </p>
              ) : (
                openItems.map((item) => (
                  <div
                    key={item.id}
                    className="check-row"
                    style={{ background: 'rgba(255, 255, 255, 0.02)', borderStyle: 'dashed', borderColor: 'rgba(255, 181, 71, 0.28)' }}
                  >
                    <span
                      style={{
                        fontSize: '0.85rem',
                        color: '#d4d3d8',
                        fontWeight: 500,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <span style={{ color: '#ffb547', fontWeight: 700 }}>!</span>
                      {item.text}
                    </span>
                    <StatusBadge status={item.status} origin={item.origin} compact />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* RIGHT: Prioritized Questions (echoes video 00:48!) */}
          <div className="output-card">
            <div className="output-card-header">
              <div>
                <h2 className="output-card-title">Prioritized Questions</h2>
                <p className="output-card-sub">
                  Ordered by impact on scope, schedule &amp; delivery ({activeQuestionsCount} selected).
                </p>
              </div>
              <button
                type="button"
                className={`btn btn-primary btn-sm ${copiedTarget === 'questions' ? 'btn-copied' : ''}`}
                data-cursor="copy"
                onClick={() => handleCopy('questions', questionsText)}
                disabled={activeQuestionsCount === 0}
              >
                {copiedTarget === 'questions' ? <ClipboardCheck size={14} /> : <Copy size={14} />}
                <span>{copiedTarget === 'questions' ? 'Copied!' : 'Copy Questions'}</span>
              </button>
            </div>

            <div className="output-card-body">
              {allQuestionRecords.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: '#a7a6ad' }}>
                  No unresolved items require questions.
                </p>
              ) : (
                allQuestionRecords.map((rec, idx) => {
                  const included = rec.includeQuestion !== false;
                  const basisLabel =
                    rec.safeguardTag === 'negation'
                      ? `From negation [${rec.startOffset}:${rec.endOffset}]`
                      : rec.safeguardTag === 'vague_timeline'
                        ? `Vague timeline [${rec.startOffset}:${rec.endOffset}]`
                        : rec.safeguardTag === 'vague_term'
                          ? `Vague term [${rec.startOffset}:${rec.endOffset}]`
                          : rec.status === 'missing'
                            ? 'Missing field'
                            : 'Unclear wording';

                  return (
                    <div key={rec.id} className={`question-row ${included ? '' : 'excluded'}`}>
                      <span className="question-num">{idx + 1}</span>
                      <div className="question-content">
                        {editingQId === rec.id ? (
                          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                            <input
                              type="text"
                              className="field-input"
                              value={rec.question ?? ''}
                              onChange={(e) => onUpdateQuestion(rec.id, e.target.value)}
                              autoFocus
                              aria-label="Edit question wording"
                            />
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setEditingQId(null)}
                            >
                              Done
                            </button>
                          </div>
                        ) : (
                          <p
                            className="question-text"
                            style={{ cursor: 'text' }}
                            title="Click to edit question wording"
                            onClick={() => setEditingQId(rec.id)}
                          >
                            {rec.question || `Please clarify: ${rec.text}`}
                          </p>
                        )}

                        <div className="question-meta">
                          <span className={`priority-pill ${rec.priority}`}>
                            {rec.priority === 'high'
                              ? 'High'
                              : rec.priority === 'med'
                                ? 'Med'
                                : 'Low'}{' '}
                            · {rec.impactArea}
                          </span>
                          <span>{basisLabel}</span>
                          <label
                            style={{
                              marginLeft: 'auto',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              cursor: 'pointer',
                              fontWeight: 600,
                              color: included ? '#46e3a8' : '#a7a6ad',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={included}
                              onChange={() => onToggleQuestion(rec.id)}
                              style={{ accentColor: '#46e3a8' }}
                            />
                            Include
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="output-card">
          <div className="output-card-header">
            <div>
              <h2 className="output-card-title">Complete Draft Brief (Markdown)</h2>
              <p className="output-card-sub">
                Preserves original request verbatim alongside verified spans, gaps, and team notes.
              </p>
            </div>
            <button
              type="button"
              className={`btn btn-primary btn-sm ${copiedTarget === 'brief' ? 'btn-copied' : ''}`}
              onClick={() => handleCopy('brief', briefText)}
            >
              {copiedTarget === 'brief' ? <ClipboardCheck size={14} /> : <Copy size={14} />}
              <span>{copiedTarget === 'brief' ? 'Copied!' : 'Copy Brief'}</span>
            </button>
          </div>
          <div className="output-card-body">
            <pre className="brief-preview">{briefText}</pre>
          </div>
        </div>
      )}

      {/* Mandatory Human Approval Reminder (PDF Section 4 & 14) */}
      <div className="approval-reminder" role="note">
        <ShieldCheck size={20} color="#46e3a8" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
        <p>
          <strong>Human approval required:</strong> A matching quote proves where text came from —
          not that both sides agree on its meaning. Review this draft, edit any nuances, and get
          explicit client confirmation before treating it as final project scope.
        </p>
      </div>
    </section>
  );
}

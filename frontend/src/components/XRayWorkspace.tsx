import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Edit3,
  FilePlus2,
  Link2,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AnalysisResult,
  RequirementCategory,
  RequirementRecord,
  RequirementStatus,
  UnusedSegment,
} from '@engine/types';
import { SourceHighlighter } from './SourceHighlighter';
import { SafeguardBadge, StatusBadge } from './StatusBadge';

type FilterMode = 'all' | 'confirmed' | 'unclear' | 'missing' | 'team';

interface ConnectorPath {
  d: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

interface XRayWorkspaceProps {
  analysis: AnalysisResult;
  activeId: string | null;
  onSelectId: (id: string | null) => void;
  onUpdateRecord: (id: string, patch: Partial<RequirementRecord>) => void;
  onDeleteRecord: (id: string) => void;
  onAddTeamNote: (text: string, category: RequirementCategory) => void;
  onRecoverUnused: (seg: UnusedSegment, asStatus: 'confirmed' | 'unclear') => void;
  onNextStage: () => void;
}

const CATEGORIES: RequirementCategory[] = [
  'deliverable',
  'feature',
  'responsibility',
  'style',
  'timeline',
  'constraint',
  'budget',
  'scope',
  'content',
  'contact',
  'approval',
  'completion',
  'team_note',
];

export function XRayWorkspace({
  analysis,
  activeId,
  onSelectId,
  onUpdateRecord,
  onDeleteRecord,
  onAddTeamNote,
  onRecoverUnused,
  onNextStage,
}: XRayWorkspaceProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [draftStatus, setDraftStatus] = useState<RequirementStatus>('unclear');
  const [draftCategory, setDraftCategory] = useState<RequirementCategory>('feature');

  const [teamNoteInput, setTeamNoteInput] = useState('');
  const [teamNoteCategory, setTeamNoteCategory] = useState<RequirementCategory>('team_note');

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [connector, setConnector] = useState<ConnectorPath | null>(null);

  const visibleRecords = analysis.records.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'team') return r.origin === 'team';
    if (filter === 'confirmed') return r.status === 'confirmed' && r.origin === 'client';
    return r.status === filter && r.origin === 'client';
  });

  // Compute smooth curved SVG connector from source highlight -> linked card (echoes video 00:39!)
  const updateConnector = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl || !activeId) {
      setConnector(null);
      return;
    }

    const activeRec = analysis.records.find((r) => r.id === activeId);
    if (!activeRec || activeRec.origin !== 'client' || activeRec.status === 'missing') {
      setConnector(null);
      return;
    }

    const srcEl = stageEl.querySelector(`[data-source-id="${activeId}"]`) as HTMLElement | null;
    const cardEl = stageEl.querySelector(`[data-card-id="${activeId}"]`) as HTMLElement | null;

    if (!srcEl || !cardEl) {
      setConnector(null);
      return;
    }

    const stageRect = stageEl.getBoundingClientRect();
    const srcRect = srcEl.getBoundingClientRect();
    const cardRect = cardEl.getBoundingClientRect();
    const frameEl = stageEl.querySelector('.xray-left-sticky .browser-frame') as HTMLElement | null;
    const frameRect = frameEl?.getBoundingClientRect() ?? srcRect;

    // Only draw horizontal curve when laid out side-by-side
    if (cardRect.left <= frameRect.right - 4) {
      setConnector(null);
      return;
    }

    // Route neatly out from the browser-frame's right edge through the empty gutter
    // so the curve never slashes across adjacent text or metadata.
    const x1 = frameRect.right - stageRect.left;
    const y1 = Math.max(
      frameRect.top + 52 - stageRect.top,
      Math.min(frameRect.bottom - 20 - stageRect.top, srcRect.top + srcRect.height / 2 - stageRect.top),
    );
    const x2 = cardRect.left - stageRect.left - 2;
    const y2 = cardRect.top + Math.min(34, cardRect.height / 2) - stageRect.top;

    const dx = Math.max(18, (x2 - x1) * 0.55);
    const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
    const color = activeRec.status === 'confirmed' ? '#46e3a8' : '#ffb547';

    setConnector({ d, x1, y1, x2, y2, color });
  }, [activeId, analysis.records]);

  useLayoutEffect(() => {
    updateConnector();
  }, [updateConnector, filter, editingId]);

  useEffect(() => {
    const onViewportChange = () => updateConnector();
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, { passive: true });
    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange);
    };
  }, [updateConnector]);

  // Press Escape to clear active selection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && editingId === null) {
        onSelectId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingId, onSelectId]);

  const handleSourceSelect = (id: string) => {
    setFilter('all');
    onSelectId(id);
    requestAnimationFrame(() => {
      const card = stageRef.current?.querySelector(`[data-card-id="${id}"]`) as HTMLElement | null;
      card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const handleCardSelect = (id: string) => {
    onSelectId(activeId === id ? null : id);
    const src = stageRef.current?.querySelector(`[data-source-id="${id}"]`) as HTMLElement | null;
    src?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const startEdit = (rec: RequirementRecord) => {
    setEditingId(rec.id);
    setDraftText(rec.text);
    setDraftStatus(rec.status);
    setDraftCategory(rec.category);
  };

  const saveEdit = (rec: RequirementRecord) => {
    const trimmed = draftText.trim();
    if (!trimmed) return;

    // Safeguard: never allow an item without a verified client quote to become Confirmed
    const canConfirm = rec.origin === 'client' && rec.evidenceVerified;
    const nextStatus =
      draftStatus === 'confirmed' && !canConfirm ? 'unclear' : draftStatus;

    onUpdateRecord(rec.id, {
      text: trimmed,
      status: nextStatus,
      category: draftCategory,
    });
    setEditingId(null);
  };

  const handleTeamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = teamNoteInput.trim();
    if (!cleaned) return;
    onAddTeamNote(cleaned, teamNoteCategory);
    setTeamNoteInput('');
  };

  const { summary } = analysis;

  return (
    <section className="stage-enter" aria-labelledby="xray-heading">
      <div className="stage-intro">
        <div className="stage-eyebrow">
          <span>02 · X-RAY VIEW &amp; TEAM EDITING</span>
        </div>
        <h1 id="xray-heading" className="stage-title">
          Trace any card back to the exact source phrase.
        </h1>
        <p className="stage-subtitle">
          Click any highlighted phrase or requirement card to verify provenance with two-way
          navigation. Manual team additions stay clearly separated and never get invented quotes.
        </p>
      </div>

      {/* Live Evidence Telemetry Ribbon */}
      <div className="metrics-ribbon" role="status" aria-live="polite">
        <div className="metrics-group">
          <span className="formula-pill">
            <span className="formula-dot" aria-hidden="true" />
            <span>
              {summary.verifiedCount}/{summary.checkedEvidenceTotal} spans verified · slice === quote
            </span>
          </span>
          {summary.negationCount > 0 && (
            <span className="safeguard-pill" style={{ padding: '4px 10px', fontSize: '0.72rem' }}>
              <ShieldAlert size={12} aria-hidden="true" />
              {summary.negationCount} negation guard{summary.negationCount > 1 ? 's' : ''} active
            </span>
          )}
          <span className="readiness-pill">{summary.readinessLabel}</span>
        </div>

        <div className="metrics-group">
          <span className="status-badge confirmed">
            {summary.confirmedCount} Confirmed
          </span>
          <span className="status-badge unclear">
            {summary.unclearCount} Unclear
          </span>
          <span className="status-badge missing">
            {summary.missingCount} Missing
          </span>
          {summary.teamCount > 0 && (
            <span className="status-badge team">
              {summary.teamCount} Team
            </span>
          )}
        </div>
      </div>

      <div className="xray-stage" ref={stageRef}>
        {/* Animated SVG Curved Connector Overlay (Desktop Side-by-Side) */}
        {connector && (
          <svg className="xray-connector-svg" aria-hidden="true">
            <defs>
              <marker
                id="xray-arrow-head"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="4"
                orient="auto"
              >
                <path d="M0,1 L7,4 L0,7 Z" fill={connector.color} />
              </marker>
            </defs>
            <path
              d={connector.d}
              fill="none"
              stroke="#07070a"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d={connector.d}
              fill="none"
              stroke={connector.color}
              strokeWidth="2.4"
              strokeLinecap="round"
              markerEnd="url(#xray-arrow-head)"
            />
            <circle cx={connector.x1} cy={connector.y1} r="4.5" fill={connector.color} />
          </svg>
        )}

        <div className="xray-grid">
          {/* LEFT: Verbatim Browser-Frame Source Message */}
          <div className="xray-left-sticky">
            <div className="browser-frame">
              <div className="browser-chrome">
                <div className="chrome-left">
                  <div className="chrome-dots" aria-hidden="true">
                    <span className="chrome-dot red" />
                    <span className="chrome-dot amber" />
                    <span className="chrome-dot green" />
                  </div>
                  <span className="chrome-url">
                    <Link2 size={11} color="#46e3a8" aria-hidden="true" />
                    X-Ray Source View
                  </span>
                </div>
                <span className="chrome-right-pill" style={{ color: '#4cc9ff', background: 'rgba(76, 201, 255, 0.12)', borderColor: 'rgba(76, 201, 255, 0.36)' }}>
                  Bidirectional trace
                </span>
              </div>

              <div className="source-subheader">
                <span className="source-eyebrow">Original message (read-only)</span>
                <span className="offset-tag">{analysis.originalText.length} UTF-16 chars</span>
              </div>

              <SourceHighlighter
                originalText={analysis.originalText}
                records={analysis.records}
                activeId={activeId}
                onSelect={handleSourceSelect}
              />

              <div className="coverage-bar-wrap">
                <div className="coverage-bar-top">
                  <span>Source text mapped to structured cards</span>
                  <span className="mono" style={{ fontWeight: 600, color: '#f4f1ec' }}>
                    {summary.coveragePercent}% mapped
                  </span>
                </div>
                <div className="coverage-track" role="progressbar" aria-valuenow={summary.coveragePercent} aria-valuemin={0} aria-valuemax={100}>
                  <div className="coverage-fill" style={{ width: `${summary.coveragePercent}%` }} />
                </div>
              </div>
            </div>

            {/* FR-08: Unused text recovery */}
            {analysis.unusedSegments.length > 0 && (
              <div className="unused-panel" aria-label="Unassigned source text">
                <div className="unused-header">
                  <span className="unused-title">
                    <FilePlus2 size={15} color="#a7a6ad" aria-hidden="true" />
                    Unused text ({analysis.unusedSegments.length})
                  </span>
                  <span style={{ fontSize: '0.72rem', color: '#a7a6ad' }}>
                    Nothing silently discarded
                  </span>
                </div>

                {analysis.unusedSegments.map((seg) => (
                  <div key={seg.id} className="unused-item">
                    <div>
                      <div className="unused-quote">“{seg.text}”</div>
                      <span className="offset-tag" style={{ marginTop: 4, display: 'inline-block' }}>
                        [{seg.startOffset}:{seg.endOffset}]
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '4px 9px', fontSize: '0.72rem' }}
                        onClick={() => onRecoverUnused(seg, 'unclear')}
                      >
                        + Unclear
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '4px 9px', fontSize: '0.72rem', color: '#46e3a8', borderColor: 'rgba(70, 227, 168, 0.38)' }}
                        onClick={() => onRecoverUnused(seg, 'confirmed')}
                      >
                        + Confirmed
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Filterable Editable Brief Cards */}
          <div>
            <div className="xray-right-header">
              <div className="filter-pills" role="group" aria-label="Filter requirement cards">
                {(
                  [
                    ['all', `All (${analysis.records.length})`],
                    ['confirmed', `Confirmed (${summary.confirmedCount})`],
                    ['unclear', `Unclear (${summary.unclearCount})`],
                    ['missing', `Missing (${summary.missingCount})`],
                    ...(summary.teamCount > 0 ? [['team', `Team (${summary.teamCount})`]] : []),
                  ] as Array<[FilterMode, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`filter-pill ${filter === key ? 'active' : ''}`}
                    onClick={() => setFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="req-list">
              {visibleRecords.map((rec) => {
                const isActive = activeId === rec.id;
                const isEditing = editingId === rec.id;
                const cardClass =
                  rec.origin === 'team' ? 'team' : rec.status;

                return (
                  <div
                    key={rec.id}
                    data-card-id={rec.id}
                    className={`req-card ${cardClass} ${isActive ? 'active' : ''}`}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      if (!isEditing) handleCardSelect(rec.id);
                    }}
                    onKeyDown={(e) => {
                      if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        handleCardSelect(rec.id);
                      }
                    }}
                  >
                    <div className="req-card-top">
                      <div className="req-card-badges">
                        <StatusBadge status={rec.status} origin={rec.origin} compact />
                        <SafeguardBadge tag={rec.safeguardTag} />
                        {rec.origin === 'client' && rec.startOffset !== null && rec.endOffset !== null && (
                          <span className={`offset-tag ${rec.evidenceVerified ? 'verified' : ''}`}>
                            [{rec.startOffset}:{rec.endOffset}]
                          </span>
                        )}
                      </div>

                      {!isEditing && (
                        <div className="req-card-actions" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit item"
                            aria-label={`Edit ${rec.text}`}
                            onClick={() => startEdit(rec)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn danger"
                            title="Remove item"
                            aria-label={`Remove ${rec.text}`}
                            onClick={() => onDeleteRecord(rec.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="req-edit-form" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          className="field-input"
                          value={draftText}
                          onChange={(e) => setDraftText(e.target.value)}
                          aria-label="Edit requirement text"
                          autoFocus
                        />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <select
                            className="field-select"
                            value={draftStatus}
                            onChange={(e) => setDraftStatus(e.target.value as RequirementStatus)}
                            aria-label="Change status"
                          >
                            <option
                              value="confirmed"
                              disabled={!(rec.origin === 'client' && rec.evidenceVerified)}
                            >
                              Confirmed {!(rec.origin === 'client' && rec.evidenceVerified) ? '(needs verified quote)' : ''}
                            </option>
                            <option value="unclear">Unclear</option>
                            <option value="missing">Missing / To be confirmed</option>
                          </select>
                          <select
                            className="field-select"
                            value={draftCategory}
                            onChange={(e) => setDraftCategory(e.target.value as RequirementCategory)}
                            aria-label="Change category"
                          >
                            {CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c.replace('_', ' ')}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setEditingId(null)}
                          >
                            <X size={13} />
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => saveEdit(rec)}
                          >
                            <Check size={13} />
                            Save edit
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h3 className="req-card-title">{rec.text}</h3>

                        {rec.origin === 'team' ? (
                          <div className="req-card-source">
                            <span style={{ color: '#4cc9ff', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Users size={12} aria-hidden="true" />
                              Manual team addition
                            </span>
                            <span>·</span>
                            <span className="offset-tag">No invented quote</span>
                          </div>
                        ) : rec.status === 'missing' ? (
                          <div className="req-card-source">
                            <span>No source text in message — never guessed</span>
                          </div>
                        ) : (
                          <div className="req-card-source">
                            <span>Source:</span>
                            <span className="req-quote-text">“{rec.sourceQuote}”</span>
                            {rec.evidenceVerified && (
                              <span style={{ color: '#46e3a8', fontWeight: 600, fontSize: '0.73rem' }}>
                                · Verified exact match
                              </span>
                            )}
                          </div>
                        )}

                        <p className="req-card-explanation">{rec.explanation}</p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add Manual Team Note bar (echoes video 00:43-00:46!) */}
            <form className="add-team-card" onSubmit={handleTeamSubmit}>
              <div className="add-team-row">
                <input
                  type="text"
                  className="field-input add-team-input"
                  value={teamNoteInput}
                  onChange={(e) => setTeamNoteInput(e.target.value)}
                  placeholder="+ Add manual team note (e.g. Mobile-first layout)…"
                  aria-label="Add manual team note"
                />
                <div className="add-team-controls">
                  <select
                    className="field-select add-team-select"
                    value={teamNoteCategory}
                    onChange={(e) => setTeamNoteCategory(e.target.value as RequirementCategory)}
                    aria-label="Team note category"
                  >
                    <option value="team_note">Team note</option>
                    <option value="feature">Feature</option>
                    <option value="constraint">Constraint</option>
                    <option value="completion">Done criteria</option>
                  </select>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={!teamNoteInput.trim()}
                  >
                    <Plus size={14} aria-hidden="true" />
                    Add
                  </button>
                </div>
              </div>
              <p className="add-team-hint">
                <Edit3 size={12} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Labeled <strong>Added by team</strong> automatically — kept strictly separate from client quotes.
                </span>
              </p>
            </form>
          </div>
        </div>
      </div>

      <div className="next-step-bar">
        <span style={{ fontSize: '0.82rem', color: '#a7a6ad' }}>
          Press <kbd className="offset-tag">Esc</kbd> to clear active X-Ray selection.
        </span>
        <button type="button" className="btn btn-primary" onClick={onNextStage}>
          <span>View 3-Column Classification</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

import {
  CheckCircle2,
  Clock3,
  Copy,
  Edit3,
  Plus,
  RotateCcw,
  ScanSearch,
  Trash2,
} from 'lucide-react';
import {
  formatRelativeTime,
  getBriefStatusLabel,
  isBriefReady,
  type BriefRecord,
} from '@engine/workspace';

export type BriefFilter = 'all' | 'review' | 'ready' | 'overridden';

interface MyBriefsViewProps {
  briefs: BriefRecord[];
  filter: BriefFilter;
  searchQuery: string;
  onChangeFilter: (filter: BriefFilter) => void;
  onNewBrief: () => void;
  onOpenBrief: (id: string) => void;
  onOverrideBrief: (id: string) => void;
  onToggleReady: (id: string) => void;
  onDuplicateBrief: (id: string) => void;
  onDeleteBrief: (id: string) => void;
  onRevertOverride: (id: string) => void;
}

export function MyBriefsView({
  briefs,
  filter,
  searchQuery,
  onChangeFilter,
  onNewBrief,
  onOpenBrief,
  onOverrideBrief,
  onToggleReady,
  onDuplicateBrief,
  onDeleteBrief,
  onRevertOverride,
}: MyBriefsViewProps) {
  const readyCount = briefs.filter(isBriefReady).length;
  const reviewCount = briefs.filter((b) => !isBriefReady(b) && b.analysis.records.length > 0).length;
  const overriddenCount = briefs.filter((b) => b.wasOverridden).length;

  const q = searchQuery.trim().toLowerCase();
  const visible = briefs
    .filter((b) => {
      if (filter === 'ready') return isBriefReady(b);
      if (filter === 'review') return !isBriefReady(b) && b.analysis.records.length > 0;
      if (filter === 'overridden') return b.wasOverridden;
      return true;
    })
    .filter((b) => {
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.originalText.toLowerCase().includes(q) ||
        b.customNotes.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return (
    <section className="stage-enter" aria-labelledby="ws-briefs-heading">
      <div className="ws-page-head">
        <div>
          <h1 id="ws-briefs-heading" className="ws-page-title">
            My Briefs
          </h1>
          <p className="ws-page-sub">
            Open any brief for X-Ray review, override the original client message, or mark scope
            ready to share.
          </p>
        </div>

        <button type="button" className="btn btn-teal" onClick={onNewBrief}>
          <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
          <span>New Brief</span>
        </button>
      </div>

      <div className="ws-section-head">
        <div className="filter-pills" role="group" aria-label="Filter briefs">
          <button
            type="button"
            className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
            onClick={() => onChangeFilter('all')}
          >
            All ({briefs.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${filter === 'review' ? 'active' : ''}`}
            onClick={() => onChangeFilter('review')}
          >
            Needs review ({reviewCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${filter === 'ready' ? 'active' : ''}`}
            onClick={() => onChangeFilter('ready')}
          >
            Ready to share ({readyCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${filter === 'overridden' ? 'active' : ''}`}
            onClick={() => onChangeFilter('overridden')}
          >
            Overridden ({overriddenCount})
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="ws-empty-state">
          <p style={{ margin: '0 0 12px', color: '#a7a6ad', fontWeight: 600 }}>
            No briefs match your current filter{q ? ` and “${searchQuery}”` : ''}.
          </p>
          <div style={{ display: 'inline-flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onChangeFilter('all')}>
              Show all briefs
            </button>
            <button type="button" className="btn btn-teal btn-sm" onClick={onNewBrief}>
              <Plus size={14} />
              New Brief
            </button>
          </div>
        </div>
      ) : (
        <div className="ws-brief-list">
          {visible.map((brief) => {
            const status = getBriefStatusLabel(brief);
            const ready = status === 'Ready to share';
            const { confirmedCount, unclearCount, missingCount, teamCount, verifiedCount, checkedEvidenceTotal } =
              brief.analysis.summary;

            return (
              <div key={brief.id} className={`ws-brief-card ${ready ? '' : 'needs-review'}`}>
                <div className="ws-brief-info">
                  <div className="ws-brief-title-row">
                    <button
                      type="button"
                      className="ws-brief-title-btn"
                      onClick={() => onOpenBrief(brief.id)}
                    >
                      {brief.title}
                    </button>
                    <span className={`status-badge ${ready ? 'confirmed' : 'unclear'}`}>
                      {ready ? <CheckCircle2 size={11} /> : <Clock3 size={11} />}
                      {status}
                    </span>
                    {brief.wasOverridden && (
                      <span className="ws-overridden-badge">Overridden source</span>
                    )}
                    {brief.tags.map((tag) => (
                      <span key={tag} className="offset-tag">{tag}</span>
                    ))}
                  </div>

                  <p className="ws-brief-excerpt">{brief.originalText.replace(/\s+/g, ' ').trim()}</p>

                  {brief.overrideNote && brief.wasOverridden && (
                    <p style={{ margin: '0 0 6px', fontSize: '0.75rem', color: '#4cc9ff', fontWeight: 500 }}>
                      Override note: {brief.overrideNote}
                    </p>
                  )}

                  {brief.customNotes && (
                    <p style={{ margin: '0 0 6px', fontSize: '0.75rem', color: '#a7a6ad' }}>
                      Note: {brief.customNotes}
                    </p>
                  )}

                  <div className="ws-brief-meta">
                    <span>
                      Client: <strong style={{ color: '#f4f1ec' }}>{brief.clientName}</strong>
                    </span>
                    <span>·</span>
                    <span>{brief.sourceType}</span>
                    <span>·</span>
                    <span className="mono" style={{ color: '#46e3a8', fontWeight: 600 }}>
                      {verifiedCount}/{checkedEvidenceTotal} spans verified
                    </span>
                    <span>·</span>
                    <span style={{ color: '#46e3a8', fontWeight: 600 }}>{confirmedCount} confirmed</span>
                    <span style={{ color: '#ffb547', fontWeight: 600 }}>{unclearCount} unclear</span>
                    <span style={{ color: '#a7a6ad', fontWeight: 600 }}>{missingCount} missing</span>
                    {teamCount > 0 && (
                      <span style={{ color: '#4cc9ff', fontWeight: 600 }}>{teamCount} team</span>
                    )}
                    <span>·</span>
                    <span>Updated {formatRelativeTime(brief.updatedAt)}</span>
                  </div>
                </div>

                <div className="ws-brief-actions">
                  <button
                    type="button"
                    className="btn btn-teal btn-sm"
                    data-cursor="scan"
                    onClick={() => onOpenBrief(brief.id)}
                  >
                    <ScanSearch size={14} />
                    <span>Run X-Ray View</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onOverrideBrief(brief.id)}
                  >
                    <Edit3 size={13} />
                    <span>Override</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onToggleReady(brief.id)}
                    title={brief.markedReady ? 'Return to automatic status' : 'Mark reviewed & ready to share'}
                  >
                    <CheckCircle2 size={13} color={ready ? '#46e3a8' : '#a7a6ad'} />
                    <span>{brief.markedReady ? 'Unmark' : 'Mark Ready'}</span>
                  </button>
                  {brief.wasOverridden && (
                    <button
                      type="button"
                      className="icon-btn"
                      title="Revert to initial original message"
                      aria-label={`Revert override for ${brief.title}`}
                      onClick={() => onRevertOverride(brief.id)}
                    >
                      <RotateCcw size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    title="Duplicate brief"
                    aria-label={`Duplicate ${brief.title}`}
                    onClick={() => onDuplicateBrief(brief.id)}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    title="Delete brief"
                    aria-label={`Delete ${brief.title}`}
                    onClick={() => onDeleteBrief(brief.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

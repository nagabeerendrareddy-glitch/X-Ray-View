import { useState } from 'react';
import { RotateCcw, ScanSearch, ShieldAlert, X } from 'lucide-react';
import type { BriefRecord } from '@engine/workspace';

interface OverrideMessageModalProps {
  brief: BriefRecord;
  onSaveOverride: (
    newText: string,
    options: { overrideNote: string; preserveTeamNotes: boolean },
  ) => void;
  onClose: () => void;
}

export function OverrideMessageModal({
  brief,
  onSaveOverride,
  onClose,
}: OverrideMessageModalProps) {
  const [text, setText] = useState(brief.originalText);
  const [overrideNote, setOverrideNote] = useState(brief.overrideNote ?? '');
  const [preserveTeamNotes, setPreserveTeamNotes] = useState(true);

  const hasDiffFromInitial = text !== brief.initialText;
  const hasDiffFromCurrent = text !== brief.originalText;
  const teamNotesCount = brief.analysis.records.filter((r) => r.origin === 'team').length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSaveOverride(text, { overrideNote, preserveTeamNotes });
  };

  return (
    <div
      className="ws-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="override-modal-title"
      onClick={onClose}
    >
      <form
        className="ws-modal"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ws-modal-header">
          <div>
            <h2
              id="override-modal-title"
              style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#f4f1ec' }}
            >
              Override Original Message
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#a7a6ad' }}>
              {brief.title} · Re-runs exact UTF-16 offset verification automatically.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close override dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="ws-modal-body">
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 9,
              padding: '10px 12px',
              background: 'rgba(255, 181, 71, 0.12)',
              border: '1px solid rgba(255, 181, 71, 0.42)',
              borderRadius: 10,
              fontSize: '0.78rem',
              color: '#ffb547',
              lineHeight: 1.45,
            }}
          >
            <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
            <span>
              <strong>Provenance safeguard:</strong> Editing the client message marks this brief{' '}
              <em>Overridden source</em> while keeping the initial snapshot available to revert any
              time.
            </span>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
              <label htmlFor="override-textarea" className="ws-field-label" style={{ margin: 0 }}>
                Active client message ({text.length} UTF-16 chars)
              </label>
              {hasDiffFromInitial && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '2px 8px', fontSize: '0.74rem', color: '#46e3a8' }}
                  onClick={() => setText(brief.initialText)}
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  Revert to initial message
                </button>
              )}
            </div>
            <textarea
              id="override-textarea"
              className="source-textarea"
              style={{ minHeight: 195 }}
              value={text}
              onChange={(e) => setText(e.target.value)}
              spellCheck={false}
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="override-note-input" className="ws-field-label">
              Reason for override (optional)
            </label>
            <input
              id="override-note-input"
              type="text"
              className="field-input"
              value={overrideNote}
              onChange={(e) => setOverrideNote(e.target.value)}
              placeholder="e.g. Client sent updated launch date and page count on follow-up call"
            />
          </div>

          {teamNotesCount > 0 && (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.82rem',
                color: '#d4d3d8',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              <input
                type="checkbox"
                checked={preserveTeamNotes}
                onChange={(e) => setPreserveTeamNotes(e.target.checked)}
                style={{ accentColor: '#46e3a8' }}
              />
              Keep existing manual team additions ({teamNotesCount})
            </label>
          )}
        </div>

        <div className="ws-modal-footer">
          <span style={{ fontSize: '0.76rem', color: '#a7a6ad' }}>
            {hasDiffFromCurrent ? 'Unsaved override changes' : 'Matches current active text'}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-teal btn-sm"
              data-cursor="scan"
              disabled={!text.trim()}
            >
              <ScanSearch size={14} aria-hidden="true" />
              <span>Save Override &amp; Run X-Ray View</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

import { useState } from 'react';
import { Plus, ScanSearch, X } from 'lucide-react';
import { BRIEF_TEMPLATES, type BriefSourceType } from '@engine/workspace';

interface NewBriefModalProps {
  initialText?: string;
  initialTitle?: string;
  initialSourceType?: BriefSourceType;
  initialTags?: string[];
  onCreate: (data: {
    title: string;
    clientName: string;
    sourceType: BriefSourceType;
    text: string;
    tags: string[];
    customNotes: string;
  }) => void;
  onClose: () => void;
}

export function NewBriefModal({
  initialText = '',
  initialTitle = '',
  initialSourceType = 'Email',
  initialTags = [],
  onCreate,
  onClose,
}: NewBriefModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const [clientName, setClientName] = useState('');
  const [sourceType, setSourceType] = useState<BriefSourceType>(initialSourceType);
  const [text, setText] = useState(initialText);
  const [tagsInput, setTagsInput] = useState(initialTags.join(', '));
  const [customNotes, setCustomNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onCreate({
      title: title.trim() || 'Untitled Project Brief',
      clientName: clientName.trim() || 'Client',
      sourceType,
      text,
      tags,
      customNotes: customNotes.trim(),
    });
  };

  return (
    <div
      className="ws-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-brief-modal-title"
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
              id="new-brief-modal-title"
              style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#f4f1ec' }}
            >
              Create New Brief
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#a7a6ad' }}>
              Paste a client request or load a starter template to analyze immediately.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close new brief dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="ws-modal-body">
          <div className="ws-form-grid">
            <div>
              <label htmlFor="nb-title" className="ws-field-label">
                Project title
              </label>
              <input
                id="nb-title"
                type="text"
                className="field-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Studio Booking Website"
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="nb-client" className="ws-field-label">
                Client name
              </label>
              <input
                id="nb-client"
                type="text"
                className="field-input"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Priya Sharma"
              />
            </div>
          </div>

          <div className="ws-form-grid">
            <div>
              <label htmlFor="nb-source" className="ws-field-label">
                Source channel
              </label>
              <select
                id="nb-source"
                className="field-select"
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as BriefSourceType)}
              >
                <option value="Email">Email</option>
                <option value="Chat">Chat (Slack / Teams)</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Custom">Custom paste</option>
              </select>
            </div>

            <div>
              <label htmlFor="nb-tags" className="ws-field-label">
                Tags (comma-separated)
              </label>
              <input
                id="nb-tags"
                type="text"
                className="field-input"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Website, Priority, MVP"
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
              <label htmlFor="nb-text" className="ws-field-label" style={{ margin: 0 }}>
                Original client message ({text.length} chars)
              </label>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {BRIEF_TEMPLATES.slice(0, 3).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    className="sample-pill"
                    style={{ padding: '3px 9px', fontSize: '0.7rem' }}
                    onClick={() => {
                      setText(tpl.starterText);
                      if (!title) setTitle(tpl.title);
                      setSourceType(tpl.sourceType);
                    }}
                  >
                    <Plus size={10} aria-hidden="true" />
                    {tpl.title}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="nb-text"
              className="source-textarea"
              style={{ minHeight: 155 }}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste the client's exact email or chat message here…"
              spellCheck={false}
              required
            />
          </div>

          <div>
            <label htmlFor="nb-notes" className="ws-field-label">
              Internal workspace note (optional)
            </label>
            <input
              id="nb-notes"
              type="text"
              className="field-input"
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="e.g. Confirm whether client owns domain & hosting"
            />
          </div>
        </div>

        <div className="ws-modal-footer">
          <span style={{ fontSize: '0.75rem', color: '#a7a6ad' }}>
            Processed locally in your browser · Zero external AI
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
              <span>Create &amp; Run X-Ray View</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

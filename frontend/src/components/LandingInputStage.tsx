import { ArrowRight, Lock, ScanSearch, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { SAMPLE_REQUESTS } from '@engine/samples';
import type { SampleRequest } from '@engine/types';

interface LandingInputStageProps {
  text: string;
  activeSampleId: string | null;
  isScanning: boolean;
  onChangeText: (val: string) => void;
  onPickSample: (sample: SampleRequest) => void;
  onAnalyze: () => void;
  onClear: () => void;
}

export function LandingInputStage({
  text,
  activeSampleId,
  isScanning,
  onChangeText,
  onPickSample,
  onAnalyze,
  onClear,
}: LandingInputStageProps) {
  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <section className="stage-enter" aria-labelledby="landing-heading">
      <div className="stage-intro">
        <div className="stage-eyebrow">
          <span>01 · EVIDENCE-FIRST BRIEFING</span>
        </div>
        <h1 id="landing-heading" className="stage-title">
          Messy client messages hide quiet risk.
        </h1>
        <p className="stage-subtitle">
          Paste one raw email or chat. X-Ray View keeps every word intact, locks exact source
          offsets, flags vague wording and negations, and never invents missing details.
        </p>
      </div>

      <div className="input-stage-wrap">
        <div className="sample-strip" role="group" aria-label="Sample client messages">
          <span className="sample-label">Try a sample:</span>
          {SAMPLE_REQUESTS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`sample-pill ${activeSampleId === s.id ? 'active' : ''}`}
              onClick={() => onPickSample(s)}
            >
              <span>{s.label}</span>
              <span className="sample-pill-tag">{s.tag}</span>
            </button>
          ))}
        </div>

        <div className="browser-frame">
          <div className="browser-chrome">
            <div className="chrome-left">
              <div className="chrome-dots" aria-hidden="true">
                <span className="chrome-dot red" />
                <span className="chrome-dot amber" />
                <span className="chrome-dot green" />
              </div>
              <span className="chrome-url">
                <span className="chrome-url-dot" aria-hidden="true" />
                xrayview.app/review
              </span>
            </div>
            <span className="chrome-right-pill">Browser-only · Local</span>
          </div>

          <div className="source-subheader">
            <span className="source-eyebrow">Original client message</span>
            <div className="source-meta">
              <span className="offset-tag">{charCount} chars</span>
              <span>·</span>
              <span>{wordCount} words</span>
              <span>·</span>
              <span>verbatim source</span>
            </div>
          </div>

          <div className="input-textarea-wrap">
            <label htmlFor="client-request-input" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
              Paste client project request
            </label>
            <textarea
              id="client-request-input"
              className="source-textarea"
              value={text}
              onChange={(e) => onChangeText(e.target.value)}
              placeholder="Paste a client email, WhatsApp message, or Slack request here…&#10;&#10;Example: “Hi, we need a modern website for our bakery quickly. Customers should be able to see our menu and contact us. We’ll send the photos.”"
              spellCheck={false}
              disabled={isScanning}
            />

            {isScanning && (
              <div className="scan-overlay" aria-live="polite" aria-label="Scanning source offsets">
                <div className="scan-beam" />
              </div>
            )}
          </div>

          <div className="input-footer-bar">
            <div className="input-stats-left">
              <span className="mono" style={{ fontSize: '0.73rem', color: '#46e3a8', fontWeight: 600 }}>
                originalText.slice(start, end) === quote
              </span>
              {text.length > 0 && !isScanning && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onClear}
                  style={{ padding: '3px 8px', fontSize: '0.75rem' }}
                >
                  Clear text
                </button>
              )}
            </div>

            <button
              type="button"
              className="btn btn-teal"
              data-cursor="scan"
              onClick={onAnalyze}
              disabled={!text.trim() || isScanning}
            >
              <ScanSearch size={17} aria-hidden="true" />
              <span>{isScanning ? 'Locking exact offsets…' : 'Run X-Ray View'}</span>
              {!isScanning && <ArrowRight size={16} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="trust-pill-row" aria-label="Core product guarantees">
          <span className="trust-pill">
            <Lock size={13} color="#46e3a8" aria-hidden="true" />
            Raw wording preserved
          </span>
          <span className="trust-pill">
            <UserCheck size={13} color="#46e3a8" aria-hidden="true" />
            No account needed
          </span>
          <span className="trust-pill">
            <ShieldCheck size={13} color="#ffb547" aria-hidden="true" />
            Zero invented details
          </span>
          <span className="trust-pill">
            <Sparkles size={13} color="#a7a6ad" aria-hidden="true" />
            Pure rule-based TypeScript
          </span>
        </div>

        <div className="pipeline-strip" aria-label="How X-Ray View processes your request">
          <div className="pipeline-step">
            <div className="pipeline-step-num">01 · PASTE</div>
            <h2 className="pipeline-step-title">Preserve verbatim text</h2>
            <p className="pipeline-step-desc">
              Exact punctuation and line breaks stay intact as UTF-16 code units.
            </p>
          </div>
          <div className="pipeline-step">
            <div className="pipeline-step-num">02 · VERIFY</div>
            <h2 className="pipeline-step-title">Lock exact offsets</h2>
            <p className="pipeline-step-desc">
              Every Confirmed item passes the strict substring equality gate.
            </p>
          </div>
          <div className="pipeline-step">
            <div className="pipeline-step-num">03 · CLASSIFY</div>
            <h2 className="pipeline-step-title">Separate honest gaps</h2>
            <p className="pipeline-step-desc">
              Negations and vague words go to Unclear; unstated fields stay Missing.
            </p>
          </div>
          <div className="pipeline-step">
            <div className="pipeline-step-num">04 · SHARE</div>
            <h2 className="pipeline-step-title">Copy &amp; confirm</h2>
            <p className="pipeline-step-desc">
              Export the editable brief, checklist, and prioritized client questions.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

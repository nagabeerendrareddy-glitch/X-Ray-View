import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { MagneticButton } from './MagneticButton';

interface IntroBumperProps {
  onComplete: () => void;
}

/**
 * Cinematic letterbox opening sequence inspired by beerendra.bnbreddy860.workers.dev:
 * "AN IMPOSSIBLE ORIGINAL" -> "X-RAY VIEW" shimmer title -> crimson bloom pulse -> PLAY / SKIP.
 */
export function IntroBumper({ onComplete }: IntroBumperProps) {
  const [exiting, setExiting] = useState(false);

  const finish = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onComplete, 620);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className={`cine-intro-overlay ${exiting ? 'exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Opening titles"
    >
      <div className="cine-letterbox-top" aria-hidden="true" />
      <div className="cine-letterbox-bottom" aria-hidden="true" />
      <div className="cine-intro-bloom" aria-hidden="true" />

      <button
        type="button"
        className="cine-skip-btn"
        data-cursor="close"
        onClick={finish}
      >
        Skip Intro
      </button>

      <div className="cine-intro-kicker">An Impossible Original</div>
      <h1 className="cine-intro-title shimmer-text">X-Ray View</h1>
      <p className="cine-intro-sub">Verified Evidence · Clear Questions · Human Approval</p>

      <div className="cine-intro-actions">
        <MagneticButton strength={0.34}>
          <button
            type="button"
            className="cine-intro-play-btn"
            data-cursor="scan"
            onClick={finish}
          >
            <Play size={16} fill="currentColor" aria-hidden="true" />
            <span>Enter Studio</span>
          </button>
        </MagneticButton>
      </div>
    </div>
  );
}

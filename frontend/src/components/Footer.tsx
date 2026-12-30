import { ShieldCheck } from 'lucide-react';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="app-footer">
      <div className="footer-accent-bar" aria-hidden="true" />
      <div className="app-footer-inner">
        <div className="footer-team">
          <Logo size={20} showWordmark />
          <span>·</span>
          <span>
            Team <strong>Impossible</strong> (Bysani Naga Beerendra Reddy &amp; Sasanapuri Rohith)
          </span>
          <span>·</span>
          <span>Annamacharya University</span>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ShieldCheck size={14} color="#46e3a8" aria-hidden="true" />
          <span>Browser-only rule engine · Zero external AI · No data leaves your device</span>
        </div>
      </div>
    </footer>
  );
}

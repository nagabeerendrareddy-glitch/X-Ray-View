import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Copy,
  Edit3,
  FolderOpen,
  Plus,
  ScanSearch,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  formatRelativeTime,
  getBriefStatusLabel,
  isBriefReady,
  type BriefRecord,
} from '@engine/workspace';
import { MagneticButton } from '../effects/MagneticButton';
import { TiltCard } from '../effects/TiltCard';

interface DashboardOverviewProps {
  briefs: BriefRecord[];
  searchQuery: string;
  onNewBrief: () => void;
  onOpenBrief: (id: string) => void;
  onOverrideBrief: (id: string) => void;
  onDuplicateBrief: (id: string) => void;
  onDeleteBrief: (id: string) => void;
  onNavigateBriefs: (filter: 'all' | 'review' | 'ready') => void;
  onOpenGuide: () => void;
}

export function DashboardOverview({
  briefs,
  searchQuery,
  onNewBrief,
  onOpenBrief,
  onOverrideBrief,
  onDuplicateBrief,
  onDeleteBrief,
  onNavigateBriefs,
  onOpenGuide,
}: DashboardOverviewProps) {
  const readyCount = briefs.filter(isBriefReady).length;
  const reviewCount = briefs.filter((b) => !isBriefReady(b) && b.analysis.records.length > 0).length;

  const q = searchQuery.trim().toLowerCase();
  const filteredBriefs = q
    ? briefs.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.clientName.toLowerCase().includes(q) ||
          b.originalText.toLowerCase().includes(q) ||
          b.tags.some((t) => t.toLowerCase().includes(q)),
      )
    : briefs;

  const recentBriefs = [...filteredBriefs]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  return (
    <section className="stage-enter" aria-labelledby="ws-overview-heading">
      <div className="ws-page-head">
        <div>
          <h1 id="ws-overview-heading" className="ws-page-title">
            Overview
          </h1>
          <p className="ws-page-sub">
            A snapshot of your briefs, overrides, and what needs a closer look.
          </p>
        </div>

        <MagneticButton strength={0.3}>
          <button type="button" className="btn btn-teal" data-cursor="scan" onClick={onNewBrief}>
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>New Brief</span>
          </button>
        </MagneticButton>
      </div>

      {/* Hero Banner — Obsidian Cinema + Crimson Bloom + 3D Tilt & Specular Glare */}
      <TiltCard className="ws-hero-banner" maxTilt={2.2}>
        <div className="ws-hero-copy">
          <span className="ws-hero-eyebrow">
            <Sparkles size={12} aria-hidden="true" />
            The X-Ray View Principle
          </span>
          <h2 className="ws-hero-title">
            Evidence Before <span className="shimmer-text">Assumption</span>
          </h2>
          <p className="ws-hero-desc">
            Ground every requirement in what the client actually said. Flag what’s unclear, leave
            what’s missing open, and override messages cleanly whenever scope evolves.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <MagneticButton strength={0.3}>
              <button
                type="button"
                className="btn btn-teal"
                data-cursor="scan"
                style={{ borderRadius: '9999px', padding: '10px 20px', minHeight: 44 }}
                onClick={() => {
                  const target = recentBriefs[0];
                  if (target) onOpenBrief(target.id);
                  else onNewBrief();
                }}
              >
                <ScanSearch size={16} aria-hidden="true" />
                <span>Run X-Ray View</span>
              </button>
            </MagneticButton>

            <MagneticButton strength={0.26}>
              <button type="button" className="ws-hero-cta" data-cursor="view" onClick={onOpenGuide}>
                <span>Explore the evidence guide</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </button>
            </MagneticButton>
          </div>
        </div>

        {/* Layered glass document SVG in Crimson + Bone + Emerald + Amber */}
        <div className="ws-hero-visual" aria-hidden="true">
          <svg width="268" height="176" viewBox="0 0 268 176" fill="none">
            <defs>
              <linearGradient id="xrCardGlass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#06182f" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#0E0E13" stopOpacity="0.65" />
              </linearGradient>
              <linearGradient id="xrBadgeCrimson" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#3b6ea5" />
                <stop offset="100%" stopColor="#06182f" />
              </linearGradient>
              <linearGradient id="xrLineGlow" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#46E3A8" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FFB547" stopOpacity="0.78" />
              </linearGradient>
            </defs>

            <ellipse
              cx="134"
              cy="92"
              rx="116"
              ry="44"
              transform="rotate(-12 134 92)"
              stroke="#3b6ea5"
              strokeOpacity="0.28"
              strokeWidth="1.2"
            />
            <circle cx="34" cy="44" r="2.5" fill="#3b6ea5" fillOpacity="0.85" />
            <circle cx="242" cy="134" r="3" fill="#FFB547" fillOpacity="0.9" />
            <path d="M52 136v8M48 140h8" stroke="#46E3A8" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M222 30v8M218 34h8" stroke="#8cb4de" strokeOpacity="0.72" strokeWidth="1.5" strokeLinecap="round" />

            <rect
              x="44"
              y="62"
              width="148"
              height="90"
              rx="16"
              transform="rotate(-8 44 62)"
              fill="#07070A"
              fillOpacity="0.82"
              stroke="#3b6ea5"
              strokeOpacity="0.24"
            />
            <rect
              x="50"
              y="48"
              width="148"
              height="90"
              rx="16"
              transform="rotate(-8 50 48)"
              fill="#091b33"
              fillOpacity="0.62"
              stroke="#8cb4de"
              strokeOpacity="0.28"
            />
            <rect
              x="56"
              y="32"
              width="148"
              height="92"
              rx="16"
              transform="rotate(-8 56 32)"
              fill="url(#xrCardGlass)"
              stroke="rgba(244,241,236,0.34)"
              strokeWidth="1.3"
            />
            <rect
              x="76"
              y="52"
              width="20"
              height="20"
              rx="6"
              transform="rotate(-8 76 52)"
              fill="rgba(244,241,236,0.16)"
              stroke="rgba(244,241,236,0.4)"
            />
            <rect x="82" y="59" width="8" height="2" rx="1" transform="rotate(-8 82 59)" fill="#F4F1EC" />
            <rect x="82" y="63" width="6" height="2" rx="1" transform="rotate(-8 82 63)" fill="#46E3A8" />

            <rect x="108" y="54" width="68" height="7" rx="3.5" transform="rotate(-8 108 54)" fill="url(#xrLineGlow)" />
            <rect x="110" y="68" width="52" height="6" rx="3" transform="rotate(-8 110 68)" fill="#FFB547" fillOpacity="0.88" />
            <rect x="78" y="88" width="98" height="6" rx="3" transform="rotate(-8 78 88)" fill="#F4F1EC" fillOpacity="0.34" />
            <rect x="80" y="101" width="68" height="6" rx="3" transform="rotate(-8 80 101)" fill="#6D6C75" fillOpacity="0.6" />

            <rect
              x="182"
              y="56"
              width="58"
              height="58"
              rx="16"
              transform="rotate(-6 182 56)"
              fill="url(#xrBadgeCrimson)"
              stroke="#8cb4de"
              strokeOpacity="0.72"
              strokeWidth="1.4"
            />
            <circle cx="213" cy="83" r="15" stroke="#FFFFFF" strokeWidth="2.2" fill="rgba(255,255,255,0.12)" />
            <path
              d="M206.5 83.2l4.4 4.4 8.6-9"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </TiltCard>

      {/* 3 KPI Stat Cards with 3D Tilt + Glare + Stagger */}
      <div className="ws-kpi-grid cine-stagger">
        <TiltCard cursor="view">
          <button
            type="button"
            className="ws-kpi-card"
            onClick={() => onNavigateBriefs('all')}
          >
            <div className="ws-kpi-top">
              <div>
                <p className="ws-kpi-label">Total briefs</p>
                <div className="ws-kpi-value">{briefs.length}</div>
              </div>
              <span className="ws-kpi-icon total" aria-hidden="true">
                <FolderOpen size={18} />
              </span>
            </div>
            <div className="ws-kpi-foot">
              <span>Manage project briefs</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
          </button>
        </TiltCard>

        <TiltCard cursor="view">
          <button
            type="button"
            className="ws-kpi-card"
            onClick={() => onNavigateBriefs('review')}
          >
            <div className="ws-kpi-top">
              <div>
                <p className="ws-kpi-label">Needs review</p>
                <div className="ws-kpi-value">{reviewCount}</div>
              </div>
              <span className="ws-kpi-icon review" aria-hidden="true">
                <Clock3 size={18} />
              </span>
            </div>
            <div className="ws-kpi-foot">
              <span>Unclear or missing information</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
          </button>
        </TiltCard>

        <TiltCard cursor="view">
          <button
            type="button"
            className="ws-kpi-card"
            onClick={() => onNavigateBriefs('ready')}
          >
            <div className="ws-kpi-top">
              <div>
                <p className="ws-kpi-label">Ready to share</p>
                <div className="ws-kpi-value">{readyCount}</div>
              </div>
              <span className="ws-kpi-icon ready" aria-hidden="true">
                <CheckCircle2 size={18} />
              </span>
            </div>
            <div className="ws-kpi-foot">
              <span>All requirements confirmed</span>
              <ArrowRight size={15} aria-hidden="true" />
            </div>
          </button>
        </TiltCard>
      </div>

      {/* Recent briefs list */}
      <div className="ws-section-head">
        <h2 className="ws-section-title">
          {q ? `Matching briefs (${filteredBriefs.length})` : 'Recent briefs'}
        </h2>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => onNavigateBriefs('all')}
        >
          <span>View all briefs</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>

      {recentBriefs.length === 0 ? (
        <div className="ws-empty-state">
          <p style={{ margin: '0 0 12px', color: '#a7a6ad', fontWeight: 600 }}>
            {q ? `No briefs match “${searchQuery}”.` : 'No briefs in your workspace yet.'}
          </p>
          <button type="button" className="btn btn-teal btn-sm" onClick={onNewBrief}>
            <Plus size={14} />
            Create your first brief
          </button>
        </div>
      ) : (
        <div className="ws-brief-list cine-stagger">
          {recentBriefs.map((brief) => {
            const status = getBriefStatusLabel(brief);
            const ready = status === 'Ready to share';
            const { confirmedCount, unclearCount, missingCount, teamCount } =
              brief.analysis.summary;

            return (
              <div
                key={brief.id}
                className={`ws-brief-card ${ready ? '' : 'needs-review'}`}
              >
                <div className="ws-brief-info">
                  <div className="ws-brief-title-row">
                    <button
                      type="button"
                      className="ws-brief-title-btn"
                      data-cursor="trace"
                      onClick={() => onOpenBrief(brief.id)}
                    >
                      {brief.title}
                    </button>
                    <span className={`status-badge ${ready ? 'confirmed' : 'unclear'}`}>
                      {ready ? (
                        <CheckCircle2 size={11} aria-hidden="true" />
                      ) : (
                        <Clock3 size={11} aria-hidden="true" />
                      )}
                      {status}
                    </span>
                    {brief.wasOverridden && (
                      <span className="ws-overridden-badge">Overridden source</span>
                    )}
                  </div>

                  <p className="ws-brief-excerpt">{brief.originalText.replace(/\s+/g, ' ').trim()}</p>

                  <div className="ws-brief-meta">
                    <span>
                      Client: <strong style={{ color: '#f4f1ec' }}>{brief.clientName}</strong>
                    </span>
                    <span>·</span>
                    <span>{brief.sourceType}</span>
                    <span>·</span>
                    <span style={{ color: '#46e3a8', fontWeight: 600 }}>
                      {confirmedCount} confirmed
                    </span>
                    <span style={{ color: '#ffb547', fontWeight: 600 }}>
                      {unclearCount} unclear
                    </span>
                    <span style={{ color: '#a7a6ad', fontWeight: 600 }}>
                      {missingCount} missing
                    </span>
                    {teamCount > 0 && (
                      <span style={{ color: '#4cc9ff', fontWeight: 600 }}>
                        {teamCount} team
                      </span>
                    )}
                    <span>·</span>
                    <span>{formatRelativeTime(brief.updatedAt)}</span>
                  </div>
                </div>

                <div className="ws-brief-actions">
                  <MagneticButton strength={0.22}>
                    <button
                      type="button"
                      className="btn btn-teal btn-sm"
                      data-cursor="scan"
                      onClick={() => onOpenBrief(brief.id)}
                    >
                      <ScanSearch size={14} aria-hidden="true" />
                      <span>Run X-Ray View</span>
                    </button>
                  </MagneticButton>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    data-cursor="edit"
                    onClick={() => onOverrideBrief(brief.id)}
                    title="Edit or override the original client message"
                  >
                    <Edit3 size={13} aria-hidden="true" />
                    <span>Override</span>
                  </button>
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

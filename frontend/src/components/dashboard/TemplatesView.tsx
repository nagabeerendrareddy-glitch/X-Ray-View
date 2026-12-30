import { ArrowRight, Layers, Plus } from 'lucide-react';
import { BRIEF_TEMPLATES, type BriefTemplate } from '@engine/workspace';
import { TiltCard } from '../effects/TiltCard';

interface TemplatesViewProps {
  onUseTemplate: (tpl: BriefTemplate) => void;
  onNewCustom: () => void;
}

export function TemplatesView({ onUseTemplate, onNewCustom }: TemplatesViewProps) {
  return (
    <section className="stage-enter" aria-labelledby="ws-templates-heading">
      <div className="ws-page-head">
        <div>
          <h1 id="ws-templates-heading" className="ws-page-title">
            Templates
          </h1>
          <p className="ws-page-sub">
            Start from fictional sample client requests to test rules or onboard teammates fast.
          </p>
        </div>

        <button type="button" className="btn btn-teal" data-cursor="scan" onClick={onNewCustom}>
          <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
          <span>Blank Brief</span>
        </button>
      </div>

      <div className="ws-template-grid cine-stagger">
        {BRIEF_TEMPLATES.map((tpl) => (
          <TiltCard key={tpl.id} className="ws-template-card" maxTilt={4} cursor="view">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
              <span className="status-badge confirmed">
                <Layers size={11} aria-hidden="true" />
                {tpl.category}
              </span>
              <span className="offset-tag">{tpl.sourceType}</span>
            </div>

            <h2 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 800, color: '#f4f1ec' }}>
              {tpl.title}
            </h2>
            <p style={{ margin: 0, fontSize: '0.8rem', color: '#a7a6ad', lineHeight: 1.45 }}>
              {tpl.description}
            </p>

            <div className="ws-template-excerpt">
              <span className="ws-template-excerpt-text">“{tpl.starterText}”</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 'auto' }}>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {tpl.tags.map((t) => (
                  <span key={t} className="offset-tag">{t}</span>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-teal btn-sm"
                data-cursor="scan"
                style={{ width: '100%' }}
                onClick={() => onUseTemplate(tpl)}
              >
                <span>Run X-Ray View</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </TiltCard>
        ))}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Edit3,
  HelpCircle,
  LayoutGrid,
  Menu,
  RotateCcw,
  ScanSearch,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { ClassificationBoard } from './components/ClassificationBoard';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { DashboardSidebar } from './components/dashboard/DashboardSidebar';
import { EvidenceGuideView } from './components/dashboard/EvidenceGuideView';
import { MyBriefsView, type BriefFilter } from './components/dashboard/MyBriefsView';
import { NewBriefModal } from './components/dashboard/NewBriefModal';
import { OverrideMessageModal } from './components/dashboard/OverrideMessageModal';
import { SettingsView } from './components/dashboard/SettingsView';
import { TemplatesView } from './components/dashboard/TemplatesView';
import { CinemaBackdrop } from './components/effects/CinemaBackdrop';
import { CustomCursor } from './components/effects/CustomCursor';
import { IntroBumper } from './components/effects/IntroBumper';
import { Footer } from './components/Footer';
import { type AppStage } from './components/Header';
import { LandingInputStage } from './components/LandingInputStage';
import { OutputsPanel } from './components/OutputsPanel';
import { RulesDrawer } from './components/RulesDrawer';
import { XRayWorkspace } from './components/XRayWorkspace';
import { analyzeRequest, recalculateSummary, verifyEvidence } from '@engine/analyzer';
import type {
  RequirementCategory,
  RequirementRecord,
  RuleConfig,
  SampleRequest,
  UnusedSegment,
} from '@engine/types';
import {
  createBriefRecord,
  createSeedBriefs,
  getBriefStatusLabel,
  overrideBriefMessage,
  STORAGE_KEY,
  type BriefRecord,
  type BriefSourceType,
  type BriefTemplate,
  type PersistedWorkspace,
  type WorkspaceSection,
} from '@engine/workspace';

const DEFAULT_RULES: RuleConfig = {
  customVagueTerms: [],
  disabledVagueTerms: [],
};

function loadInitialWorkspace(): PersistedWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      if (parsed.persistEnabled === false) {
        return {
          briefs: createSeedBriefs(DEFAULT_RULES),
          ruleConfig: DEFAULT_RULES,
          persistEnabled: false,
        };
      }
      if (Array.isArray(parsed.briefs) && parsed.ruleConfig) {
        return {
          briefs: parsed.briefs,
          ruleConfig: parsed.ruleConfig,
          persistEnabled: parsed.persistEnabled ?? true,
        };
      }
    }
  } catch {
    // Fallback cleanly to demo seed workspace
  }
  return {
    briefs: createSeedBriefs(DEFAULT_RULES),
    ruleConfig: DEFAULT_RULES,
    persistEnabled: true,
  };
}

const REVIEW_STAGES: Array<{ id: AppStage; num: string; label: string }> = [
  { id: 'input', num: '01', label: 'Request' },
  { id: 'xray', num: '02', label: 'X-Ray View' },
  { id: 'classification', num: '03', label: 'Classify' },
  { id: 'outputs', num: '04', label: 'Outputs' },
];

export function App() {
  const [initial] = useState<PersistedWorkspace>(() => loadInitialWorkspace());

  const [section, setSection] = useState<WorkspaceSection>('overview');
  const [briefs, setBriefs] = useState<BriefRecord[]>(initial.briefs);
  const [ruleConfig, setRuleConfig] = useState<RuleConfig>(initial.ruleConfig);
  const [persistEnabled, setPersistEnabled] = useState<boolean>(initial.persistEnabled);

  const [activeBriefId, setActiveBriefId] = useState<string | null>(initial.briefs[0]?.id ?? null);
  const [stage, setStage] = useState<AppStage>('xray');
  const [activeReqId, setActiveReqId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [briefFilter, setBriefFilter] = useState<BriefFilter>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [newBriefOpen, setNewBriefOpen] = useState(false);
  const [newBriefPrefill, setNewBriefPrefill] = useState<{
    title?: string;
    text?: string;
    sourceType?: BriefSourceType;
    tags?: string[];
  }>({});
  const [overrideTargetId, setOverrideTargetId] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      return window.sessionStorage.getItem('xray.intro.seen') !== '1';
    } catch {
      return false;
    }
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const activeBrief = briefs.find((b) => b.id === activeBriefId) ?? null;
  const overrideTargetBrief = briefs.find((b) => b.id === overrideTargetId) ?? null;

  // Persist locally only when user toggle is ON (strictly browser localStorage)
  useEffect(() => {
    try {
      if (!persistEnabled) {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ persistEnabled: false }),
        );
        return;
      }
      const payload: PersistedWorkspace = { briefs, ruleConfig, persistEnabled: true };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [briefs, ruleConfig, persistEnabled]);

  // Ctrl+K / Cmd+K focuses global workspace search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current !== null) window.clearTimeout(scanTimerRef.current);
    };
  }, []);

  const pickFirstHighlight = (brief: BriefRecord): string | null => {
    const first =
      brief.analysis.records.find((r) => r.safeguardTag === 'negation') ??
      brief.analysis.records.find((r) => r.status === 'confirmed' && r.origin === 'client') ??
      null;
    return first?.id ?? null;
  };

  const openBriefInReview = useCallback(
    (id: string, targetStage: AppStage = 'xray') => {
      const target = briefs.find((b) => b.id === id);
      if (!target) return;
      setActiveBriefId(id);
      setActiveReqId(pickFirstHighlight(target));
      setStage(targetStage);
      setSection('review');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [briefs],
  );

  const openNewBriefModal = (prefill: typeof newBriefPrefill = {}) => {
    setNewBriefPrefill(prefill);
    setNewBriefOpen(true);
  };

  const handleCreateBrief = (data: {
    title: string;
    clientName: string;
    sourceType: BriefSourceType;
    text: string;
    tags: string[];
    customNotes: string;
  }) => {
    const created = createBriefRecord(data, ruleConfig);
    setBriefs((prev) => [created, ...prev]);
    setNewBriefOpen(false);
    setActiveBriefId(created.id);
    setActiveReqId(pickFirstHighlight(created));
    setStage('xray');
    setSection('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUseTemplate = (tpl: BriefTemplate) => {
    openNewBriefModal({
      title: tpl.title,
      text: tpl.starterText,
      sourceType: tpl.sourceType,
      tags: tpl.tags,
    });
  };

  const handleDuplicateBrief = (id: string) => {
    const orig = briefs.find((b) => b.id === id);
    if (!orig) return;
    const copy = createBriefRecord(
      {
        title: `${orig.title} (Copy)`,
        clientName: orig.clientName,
        sourceType: orig.sourceType,
        text: orig.originalText,
        tags: [...orig.tags],
        customNotes: orig.customNotes,
      },
      ruleConfig,
    );
    setBriefs((prev) => [copy, ...prev]);
  };

  const handleDeleteBrief = (id: string) => {
    setBriefs((prev) => prev.filter((b) => b.id !== id));
    if (activeBriefId === id) {
      setActiveBriefId(null);
      if (section === 'review') setSection('briefs');
    }
  };

  const handleToggleReady = (id: string) => {
    setBriefs((prev) =>
      prev.map((b) =>
        b.id === id
          ? { ...b, markedReady: !b.markedReady, updatedAt: new Date().toISOString() }
          : b,
      ),
    );
  };

  const handleSaveOverride = (
    newText: string,
    options: { overrideNote: string; preserveTeamNotes: boolean },
  ) => {
    if (!overrideTargetId) return;
    let updatedBrief: BriefRecord | null = null;
    setBriefs((prev) =>
      prev.map((b) => {
        if (b.id !== overrideTargetId) return b;
        updatedBrief = overrideBriefMessage(b, newText, {
          ...options,
          ruleConfig,
        });
        return updatedBrief;
      }),
    );
    setOverrideTargetId(null);
    if (updatedBrief) {
      const target = updatedBrief as BriefRecord;
      setActiveBriefId(target.id);
      setActiveReqId(pickFirstHighlight(target));
      setStage('xray');
      setSection('review');
      showToast(`Override saved & re-scanned — ${target.title}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRevertOverride = (id: string) => {
    setBriefs((prev) =>
      prev.map((b) => {
        if (b.id !== id || !b.wasOverridden) return b;
        return overrideBriefMessage(b, b.initialText, {
          overrideNote: '',
          preserveTeamNotes: true,
          ruleConfig,
        });
      }),
    );
  };

  // Rule config updates transparently re-run across all briefs while preserving manual team notes
  const handleUpdateConfig = (nextConfig: RuleConfig) => {
    setRuleConfig(nextConfig);
    setBriefs((prev) =>
      prev.map((b) => {
        const fresh = analyzeRequest(b.originalText, nextConfig);
        const manualNotes = b.analysis.records.filter((r) => r.origin === 'team');
        const merged = [...fresh.records, ...manualNotes];
        return {
          ...b,
          analysis: {
            ...fresh,
            records: merged,
            summary: recalculateSummary(b.originalText, merged),
          },
        };
      }),
    );
  };

  // Update active brief's analysis records helper
  const updateActiveRecords = (
    updater: (records: RequirementRecord[]) => RequirementRecord[],
  ) => {
    if (!activeBriefId) return;
    setBriefs((prev) =>
      prev.map((b) => {
        if (b.id !== activeBriefId) return b;
        const nextRecords = updater(b.analysis.records);
        return {
          ...b,
          updatedAt: new Date().toISOString(),
          analysis: {
            ...b.analysis,
            records: nextRecords,
            summary: recalculateSummary(b.originalText, nextRecords),
          },
        };
      }),
    );
  };

  const handleChangeRawTextInReview = (val: string) => {
    if (!activeBriefId) return;
    setBriefs((prev) =>
      prev.map((b) => {
        if (b.id !== activeBriefId) return b;
        return {
          ...b,
          originalText: val,
          wasOverridden: val !== b.initialText,
          updatedAt: new Date().toISOString(),
        };
      }),
    );
  };

  const handleRunScanInReview = () => {
    if (!activeBrief || !activeBrief.originalText.trim()) return;
    const execute = () => {
      const updated = overrideBriefMessage(activeBrief, activeBrief.originalText, {
        preserveTeamNotes: true,
        ruleConfig,
      });
      setBriefs((prev) => prev.map((b) => (b.id === activeBrief.id ? updated : b)));
      setActiveReqId(pickFirstHighlight(updated));
      setIsScanning(false);
      setStage('xray');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReduced) {
      setIsScanning(true);
      if (scanTimerRef.current !== null) window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = window.setTimeout(execute, 820);
    } else {
      execute();
    }
  };

  const handleAddTeamNote = (text: string, category: RequirementCategory) => {
    const note: RequirementRecord = {
      id: `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text,
      category,
      status: 'unclear',
      sourceQuote: null,
      startOffset: null,
      endOffset: null,
      explanation: 'Manual team addition — clearly separated from client text.',
      priority: 'med',
      impactArea: 'Scope',
      origin: 'team',
      safeguardTag: 'manual_team',
      evidenceVerified: false,
      includeQuestion: false,
      checked: false,
    };
    updateActiveRecords((records) => [...records, note]);
    setActiveReqId(note.id);
  };

  const handleRecoverUnused = (seg: UnusedSegment, asStatus: 'confirmed' | 'unclear') => {
    if (!activeBriefId) return;
    setBriefs((prev) =>
      prev.map((b) => {
        if (b.id !== activeBriefId) return b;
        const verified = verifyEvidence(b.originalText, seg.text, seg.startOffset, seg.endOffset);
        const finalStatus = asStatus === 'confirmed' && verified ? 'confirmed' : 'unclear';
        const newRec: RequirementRecord = {
          id: `recov-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          text: seg.text.length > 64 ? `${seg.text.slice(0, 61)}…` : seg.text,
          category: 'feature',
          status: finalStatus,
          sourceQuote: seg.text,
          startOffset: seg.startOffset,
          endOffset: seg.endOffset,
          explanation:
            finalStatus === 'confirmed'
              ? 'Recovered from unused source text with verified offsets.'
              : 'Recovered from unused source text — review and refine wording.',
          priority: 'med',
          impactArea: 'Scope',
          origin: 'client',
          safeguardTag: 'user_recovered',
          evidenceVerified: verified,
          question:
            finalStatus === 'unclear' ? `Please clarify this requirement: "${seg.text}"` : undefined,
          includeQuestion: finalStatus === 'unclear',
          checked: false,
        };
        const nextRecords = [...b.analysis.records, newRec].sort(
          (a, c) => (a.startOffset ?? Number.MAX_SAFE_INTEGER) - (c.startOffset ?? Number.MAX_SAFE_INTEGER),
        );
        setActiveReqId(newRec.id);
        return {
          ...b,
          updatedAt: new Date().toISOString(),
          analysis: {
            ...b.analysis,
            records: nextRecords,
            unusedSegments: b.analysis.unusedSegments.filter((u) => u.id !== seg.id),
            summary: recalculateSummary(b.originalText, nextRecords),
          },
        };
      }),
    );
  };

  const breadcrumbLabel =
    section === 'overview'
      ? 'Overview'
      : section === 'briefs'
        ? 'My Briefs'
        : section === 'templates'
          ? 'Templates'
          : section === 'settings'
            ? 'Settings'
            : section === 'guide'
              ? 'Evidence Guide'
              : activeBrief?.title ?? 'Brief Review';

  return (
    <>
      <CinemaBackdrop />
      <CustomCursor />

      {showIntro && (
        <IntroBumper
          onComplete={() => {
            setShowIntro(false);
            try {
              window.sessionStorage.setItem('xray.intro.seen', '1');
            } catch {
              // ignore
            }
          }}
        />
      )}

      <div className="ws-shell">
      <DashboardSidebar
        activeSection={section}
        briefCount={briefs.length}
        mobileOpen={mobileMenuOpen}
        onSelect={(next) => {
          setSection(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNewBrief={() => openNewBriefModal()}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="ws-main-col">
        {/* Floating Workspace Top Bar */}
        <div className="ws-topbar-wrap">
          <header className="ws-topbar">
            <div className="ws-topbar-left">
              <button
                type="button"
                className="ws-mobile-menu-btn"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open workspace menu"
              >
                <Menu size={18} />
              </button>

              <div className="ws-breadcrumb" aria-label="Breadcrumb">
                <LayoutGrid size={14} color="#3b6ea5" aria-hidden="true" />
                <button
                  type="button"
                  style={{ border: 'none', background: 'transparent', padding: 0, color: '#a7a6ad', fontWeight: 500 }}
                  onClick={() => setSection('overview')}
                >
                  Workspace
                </button>
                <ChevronRight size={13} color="#6d6c75" aria-hidden="true" />
                <strong>{breadcrumbLabel}</strong>
              </div>
            </div>

            <div className="ws-topbar-right">
              <div className="ws-search">
                <Search size={14} className="ws-search-icon" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="search"
                  className="ws-search-input"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (section !== 'overview' && section !== 'briefs') {
                      setSection('briefs');
                    }
                  }}
                  placeholder="Search workspace"
                  aria-label="Search workspace briefs"
                />
                <span className="ws-search-kbd" aria-hidden="true">Ctrl K</span>
              </div>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                title="Replay cinematic intro"
                onClick={() => setShowIntro(true)}
                style={{ fontSize: '0.74rem' }}
              >
                Intro
              </button>

              <button
                type="button"
                className="icon-btn"
                title="Evidence guide & self-tests"
                aria-label="Open Evidence guide"
                onClick={() => setSection('guide')}
              >
                <HelpCircle size={18} />
              </button>
            </div>
          </header>
        </div>

        <main className="ws-content">
          {section === 'overview' && (
            <DashboardOverview
              briefs={briefs}
              searchQuery={searchQuery}
              onNewBrief={() => openNewBriefModal()}
              onOpenBrief={(id) => openBriefInReview(id, 'xray')}
              onOverrideBrief={(id) => setOverrideTargetId(id)}
              onDuplicateBrief={handleDuplicateBrief}
              onDeleteBrief={handleDeleteBrief}
              onNavigateBriefs={(filter) => {
                setBriefFilter(filter);
                setSection('briefs');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenGuide={() => setSection('guide')}
            />
          )}

          {section === 'briefs' && (
            <MyBriefsView
              briefs={briefs}
              filter={briefFilter}
              searchQuery={searchQuery}
              onChangeFilter={setBriefFilter}
              onNewBrief={() => openNewBriefModal()}
              onOpenBrief={(id) => openBriefInReview(id, 'xray')}
              onOverrideBrief={(id) => setOverrideTargetId(id)}
              onToggleReady={handleToggleReady}
              onDuplicateBrief={handleDuplicateBrief}
              onDeleteBrief={handleDeleteBrief}
              onRevertOverride={handleRevertOverride}
            />
          )}

          {section === 'templates' && (
            <TemplatesView
              onUseTemplate={handleUseTemplate}
              onNewCustom={() => openNewBriefModal()}
            />
          )}

          {section === 'settings' && (
            <SettingsView
              briefs={briefs}
              ruleConfig={ruleConfig}
              persistEnabled={persistEnabled}
              onTogglePersist={() => setPersistEnabled((v) => !v)}
              onUpdateRuleConfig={handleUpdateConfig}
              onResetDemoWorkspace={() => {
                const seeded = createSeedBriefs(ruleConfig);
                setBriefs(seeded);
                setActiveBriefId(seeded[0]?.id ?? null);
                setSection('overview');
              }}
              onClearAllBriefs={() => {
                setBriefs([]);
                setActiveBriefId(null);
              }}
            />
          )}

          {section === 'guide' && <EvidenceGuideView />}

          {section === 'review' && activeBrief && (
            <div>
              {/* Review Control Bar inside workspace — preserves exact 4-stage BriefReady experience */}
              <div className="ws-review-bar">
                <div className="ws-review-bar-left">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setSection('briefs')}
                  >
                    <ArrowLeft size={14} aria-hidden="true" />
                    <span>All Briefs</span>
                  </button>
                  <span style={{ color: '#6d6c75' }}>|</span>
                  <strong style={{ fontSize: '0.88rem', color: '#f4f1ec' }}>
                    {activeBrief.title}
                  </strong>
                  <span
                    className={`status-badge ${getBriefStatusLabel(activeBrief) === 'Ready to share' ? 'confirmed' : 'unclear'}`}
                  >
                    {getBriefStatusLabel(activeBrief)}
                  </span>
                  {activeBrief.wasOverridden && (
                    <span className="ws-overridden-badge">Overridden source</span>
                  )}
                </div>

                <div className="ws-review-bar-right">
                  <button
                    type="button"
                    className="btn btn-teal btn-sm"
                    data-cursor="scan"
                    onClick={handleRunScanInReview}
                    title="Re-run the rule engine and lock fresh UTF-16 offsets"
                  >
                    <ScanSearch size={13} aria-hidden="true" />
                    <span>Run X-Ray View</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    data-cursor="edit"
                    onClick={() => setOverrideTargetId(activeBrief.id)}
                  >
                    <Edit3 size={13} aria-hidden="true" />
                    <span>Override message</span>
                  </button>
                  {activeBrief.wasOverridden && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleRevertOverride(activeBrief.id)}
                      title="Revert to initial message"
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Revert</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleToggleReady(activeBrief.id)}
                  >
                    <CheckCircle2
                      size={14}
                      color={activeBrief.markedReady ? '#46e3a8' : '#a7a6ad'}
                      aria-hidden="true"
                    />
                    <span>{activeBrief.markedReady ? 'Ready ✓' : 'Mark Ready'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRulesOpen(true)}
                  >
                    <SlidersHorizontal size={13} aria-hidden="true" />
                    <span>Rules</span>
                  </button>
                </div>
              </div>

              {/* Original 4-Stage Navigation Pills (unchanged colors & styling!) */}
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 22 }}>
                <nav className="stage-nav" aria-label="X-Ray View workflow stages">
                  {REVIEW_STAGES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`stage-tab ${stage === s.id ? 'active' : ''}`}
                      aria-current={stage === s.id ? 'step' : undefined}
                      onClick={() => setStage(s.id)}
                    >
                      <span className="stage-num">{s.num}</span>
                      <span>{s.label}</span>
                    </button>
                  ))}
                </nav>
              </div>

              {stage === 'input' && (
                <LandingInputStage
                  text={activeBrief.originalText}
                  activeSampleId={null}
                  isScanning={isScanning}
                  onChangeText={handleChangeRawTextInReview}
                  onPickSample={(sample: SampleRequest) => {
                    handleChangeRawTextInReview(sample.text);
                  }}
                  onAnalyze={handleRunScanInReview}
                  onClear={() => handleChangeRawTextInReview('')}
                />
              )}

              {stage === 'xray' && (
                <XRayWorkspace
                  analysis={activeBrief.analysis}
                  activeId={activeReqId}
                  onSelectId={setActiveReqId}
                  onUpdateRecord={(id, patch) =>
                    updateActiveRecords((records) =>
                      records.map((r) => (r.id === id ? { ...r, ...patch } : r)),
                    )
                  }
                  onDeleteRecord={(id) => {
                    if (activeReqId === id) setActiveReqId(null);
                    updateActiveRecords((records) => records.filter((r) => r.id !== id));
                  }}
                  onAddTeamNote={handleAddTeamNote}
                  onRecoverUnused={handleRecoverUnused}
                  onNextStage={() => {
                    setStage('classification');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {stage === 'classification' && (
                <ClassificationBoard
                  analysis={activeBrief.analysis}
                  onInspectInXRay={(id) => {
                    setActiveReqId(id);
                    setStage('xray');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onNextStage={() => {
                    setStage('outputs');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {stage === 'outputs' && (
                <OutputsPanel
                  analysis={activeBrief.analysis}
                  onToggleChecked={(id) =>
                    updateActiveRecords((records) =>
                      records.map((r) => (r.id === id ? { ...r, checked: !r.checked } : r)),
                    )
                  }
                  onToggleQuestion={(id) =>
                    updateActiveRecords((records) =>
                      records.map((r) =>
                        r.id === id
                          ? { ...r, includeQuestion: r.includeQuestion === false ? true : false }
                          : r,
                      ),
                    )
                  }
                  onUpdateQuestion={(id, question) =>
                    updateActiveRecords((records) =>
                      records.map((r) => (r.id === id ? { ...r, question } : r)),
                    )
                  }
                />
              )}
            </div>
          )}
        </main>

        <Footer />
      </div>

      {/* Modals & Drawers */}
      {newBriefOpen && (
        <NewBriefModal
          initialTitle={newBriefPrefill.title}
          initialText={newBriefPrefill.text}
          initialSourceType={newBriefPrefill.sourceType}
          initialTags={newBriefPrefill.tags}
          onCreate={handleCreateBrief}
          onClose={() => setNewBriefOpen(false)}
        />
      )}

      {overrideTargetBrief && (
        <OverrideMessageModal
          brief={overrideTargetBrief}
          onSaveOverride={handleSaveOverride}
          onClose={() => setOverrideTargetId(null)}
        />
      )}

      <RulesDrawer
        open={rulesOpen}
        config={ruleConfig}
        onUpdateConfig={handleUpdateConfig}
        onClose={() => setRulesOpen(false)}
      />

      {toastMsg && (
        <div className="cine-toast" role="status" aria-live="polite">
          <span className="cine-toast-dot" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
    </>
  );
}

export default App;

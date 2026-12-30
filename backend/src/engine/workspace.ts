import { analyzeRequest, recalculateSummary } from './analyzer.ts';
import { SAMPLE_REQUESTS } from './samples.ts';
import type { AnalysisResult, RuleConfig } from './types.ts';

export type BriefSourceType = 'Email' | 'Chat' | 'WhatsApp' | 'Custom';

export interface BriefRecord {
  id: string;
  title: string;
  clientName: string;
  sourceType: BriefSourceType;
  originalText: string;
  initialText: string;
  wasOverridden: boolean;
  overrideNote?: string;
  overriddenAt?: string;
  customNotes: string;
  tags: string[];
  markedReady: boolean;
  analysis: AnalysisResult;
  createdAt: string;
  updatedAt: string;
}

export interface BriefTemplate {
  id: string;
  title: string;
  category: string;
  sourceType: BriefSourceType;
  description: string;
  tags: string[];
  starterText: string;
}

export type WorkspaceSection =
  | 'overview'
  | 'new-brief'
  | 'briefs'
  | 'templates'
  | 'settings'
  | 'guide'
  | 'review';

export const BRIEF_TEMPLATES: BriefTemplate[] = [
  {
    id: 'tpl-bakery',
    title: 'Small Business Website',
    category: 'Web',
    sourceType: 'Email',
    description: 'Starter brief for local shops with menu/services, contact flow, and vague terms.',
    tags: ['Website', 'Local business'],
    starterText: SAMPLE_REQUESTS[1].text,
  },
  {
    id: 'tpl-landing',
    title: 'Product Landing Page Sprint',
    category: 'Marketing',
    sourceType: 'Chat',
    description: 'Single-page launch site with explicit scope, deadline, copy ownership, and revisions.',
    tags: ['Landing page', 'Sprint'],
    starterText:
      'Hi team, we need a 1 page landing page for our app launch. Include a newsletter signup, contact form, and customer reviews. Budget is $1,200 and launch is by May 18. We will provide the photos and copy. Final approval by Rohan with 2 rounds of revisions.',
  },
  {
    id: 'tpl-event',
    title: 'Campus Event Portal',
    category: 'Student',
    sourceType: 'Chat',
    description: 'Multi-page event registration portal with QR passes, budget cap, and negation guard.',
    tags: ['Event', 'Portal'],
    starterText: SAMPLE_REQUESTS[2].text,
  },
  {
    id: 'tpl-ecommerce',
    title: 'Online Store MVP',
    category: 'Commerce',
    sourceType: 'Email',
    description: 'Storefront request capturing product search, cart, online payments, and delivery gaps.',
    tags: ['E-commerce', 'Payments'],
    starterText:
      'Hello, we want an online store for handmade ceramics with product search, product filters, shopping cart, and online payments via Stripe. Keep the layout clean and launch soon. We already have the photos.',
  },
  {
    id: 'tpl-mobile',
    title: 'Mobile App Prototype',
    category: 'App',
    sourceType: 'WhatsApp',
    description: 'Early mobile app brief featuring user login, push notifications, and missing budget.',
    tags: ['Mobile app', 'MVP'],
    starterText:
      'Hey! Looking for a mobile app with 6 screens, user login, table booking, and email notifications. No dark mode needed right now. Ideally simple and ready in 4 weeks.',
  },
  {
    id: 'tpl-repeated',
    title: 'Repeated Phrase Audit',
    category: 'QA Test',
    sourceType: 'Custom',
    description: 'Stress-test sample verifying exact UTF-16 offset locking on repeated wording.',
    tags: ['Offsets', 'QA'],
    starterText: SAMPLE_REQUESTS[3].text,
  },
];

export function isBriefReady(brief: BriefRecord): boolean {
  if (brief.markedReady) return true;
  const { unclearCount, missingCount, confirmedCount } = brief.analysis.summary;
  return confirmedCount > 0 && unclearCount === 0 && missingCount === 0;
}

export function getBriefStatusLabel(brief: BriefRecord): 'Ready to share' | 'Needs review' | 'Draft' {
  if (brief.analysis.records.length === 0) return 'Draft';
  return isBriefReady(brief) ? 'Ready to share' : 'Needs review';
}

export function createBriefRecord(
  params: {
    id?: string;
    title: string;
    clientName: string;
    sourceType: BriefSourceType;
    text: string;
    tags?: string[];
    customNotes?: string;
    markedReady?: boolean;
  },
  ruleConfig: RuleConfig,
): BriefRecord {
  const now = new Date().toISOString();
  const analysis = analyzeRequest(params.text, ruleConfig);
  return {
    id: params.id ?? `brief-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: params.title.trim() || 'Untitled Project Brief',
    clientName: params.clientName.trim() || 'Client',
    sourceType: params.sourceType,
    originalText: params.text,
    initialText: params.text,
    wasOverridden: false,
    customNotes: params.customNotes ?? '',
    tags: params.tags ?? [],
    markedReady: params.markedReady ?? false,
    analysis,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Overrides a brief's original client message cleanly while recording provenance
 * so the team can either preserve manual team notes or revert to the initial text.
 */
export function overrideBriefMessage(
  brief: BriefRecord,
  newText: string,
  options: {
    overrideNote?: string;
    preserveTeamNotes: boolean;
    ruleConfig: RuleConfig;
  },
): BriefRecord {
  const fresh = analyzeRequest(newText, options.ruleConfig);
  const preservedTeam = options.preserveTeamNotes
    ? brief.analysis.records.filter((r) => r.origin === 'team')
    : [];
  const mergedRecords = [...fresh.records, ...preservedTeam];
  const now = new Date().toISOString();

  return {
    ...brief,
    originalText: newText,
    wasOverridden: newText !== brief.initialText,
    overrideNote: options.overrideNote?.trim() || brief.overrideNote,
    overriddenAt: newText !== brief.initialText ? now : undefined,
    markedReady: false,
    analysis: {
      ...fresh,
      records: mergedRecords,
      summary: recalculateSummary(newText, mergedRecords),
    },
    updatedAt: now,
  };
}

export function createSeedBriefs(ruleConfig: RuleConfig): BriefRecord[] {
  const readyMessage = `Hi team,

We need a 4 pages portfolio website refresh with a home page, services page, about page, and a contact form. Budget is $1,800 and launch is by May 12. We will send the photos and we will send the copy. Approval by Aarav Mehta. Include 2 rounds of revisions.

Thanks,
Aarav`;

  const now = Date.now();
  const maya = createBriefRecord(
    {
      id: 'brief-maya-bakery',
      title: 'Maya’s Bakery Website',
      clientName: 'Maya',
      sourceType: 'Email',
      text: SAMPLE_REQUESTS[0].text,
      tags: ['Website', 'Negation guard'],
      customNotes: 'Clarify exact menu item count before quoting.',
    },
    ruleConfig,
  );
  maya.updatedAt = new Date(now - 1000 * 60 * 18).toISOString();

  const campus = createBriefRecord(
    {
      id: 'brief-campus-portal',
      title: 'Campus Event Portal',
      clientName: 'Ananya',
      sourceType: 'Chat',
      text: SAMPLE_REQUESTS[2].text,
      tags: ['Portal', 'Student team'],
      customNotes: 'Check if QR pass scanning happens offline or via camera web app.',
    },
    ruleConfig,
  );
  campus.updatedAt = new Date(now - 1000 * 60 * 60 * 3).toISOString();

  const portfolio = createBriefRecord(
    {
      id: 'brief-aarav-portfolio',
      title: 'Cornerstone Portfolio Refresh',
      clientName: 'Aarav Mehta',
      sourceType: 'Email',
      text: readyMessage,
      tags: ['Portfolio', 'Approved scope'],
      customNotes: 'All baseline fields explicitly stated by client and verified.',
    },
    ruleConfig,
  );
  portfolio.updatedAt = new Date(now - 1000 * 60 * 60 * 24).toISOString();

  return [maya, campus, portfolio];
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.max(1, Math.round(diffMs / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  return `${diffDay}d ago`;
}

export const STORAGE_KEY = 'briefready.workspace.v2';

export interface PersistedWorkspace {
  briefs: BriefRecord[];
  ruleConfig: RuleConfig;
  persistEnabled: boolean;
}

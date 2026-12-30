export type RequirementStatus = 'confirmed' | 'unclear' | 'missing';

export type Origin = 'client' | 'team';

export type RequirementCategory =
  | 'deliverable'
  | 'feature'
  | 'responsibility'
  | 'style'
  | 'timeline'
  | 'constraint'
  | 'budget'
  | 'scope'
  | 'approval'
  | 'completion'
  | 'content'
  | 'contact'
  | 'team_note';

export type SafeguardTag =
  | 'vague_term'
  | 'vague_timeline'
  | 'negation'
  | 'evidence_failed'
  | 'ambiguous_context'
  | 'missing_field'
  | 'repeated_phrase'
  | 'user_recovered'
  | 'manual_team';

export type Priority = 'high' | 'med' | 'low';

export type ImpactArea =
  | 'Scope'
  | 'Schedule'
  | 'Budget'
  | 'Delivery'
  | 'Content'
  | 'Approval';

export interface RequirementRecord {
  id: string;
  text: string;
  category: RequirementCategory;
  status: RequirementStatus;
  sourceQuote: string | null;
  startOffset: number | null;
  endOffset: number | null;
  explanation: string;
  priority: Priority;
  impactArea: ImpactArea;
  origin: Origin;
  safeguardTag?: SafeguardTag;
  evidenceVerified: boolean;
  question?: string;
  includeQuestion?: boolean;
  checked?: boolean;
}

export interface UnusedSegment {
  id: string;
  text: string;
  startOffset: number;
  endOffset: number;
}

export interface AnalysisSummary {
  totalChars: number;
  coveredChars: number;
  coveragePercent: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  teamCount: number;
  verifiedCount: number;
  checkedEvidenceTotal: number;
  negationCount: number;
  vagueCount: number;
  readinessLabel: 'Needs clarification' | 'Partially scoped' | 'Well defined';
  readinessNote: string;
}

export interface AnalysisResult {
  originalText: string;
  records: RequirementRecord[];
  unusedSegments: UnusedSegment[];
  summary: AnalysisSummary;
  analyzedAt: string;
}

export interface SampleRequest {
  id: string;
  label: string;
  tag: string;
  description: string;
  text: string;
}

export interface RuleConfig {
  customVagueTerms: string[];
  disabledVagueTerms: string[];
}

export interface TestCaseResult {
  id: string;
  name: string;
  category: 'Positive' | 'Negation' | 'Vague' | 'Repeated' | 'Missing';
  input: string;
  expectation: string;
  passed: boolean;
  detail: string;
}

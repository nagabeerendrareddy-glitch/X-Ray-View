import {
  GREETING_OR_SIGNOFF_RE,
  NEGATION_PATTERNS,
  NON_NEGATION_EXCEPTIONS,
  PHRASE_RULES,
  VAGUE_RULES,
} from './rules.ts';
import type {
  AnalysisResult,
  AnalysisSummary,
  RequirementCategory,
  RequirementRecord,
  RuleConfig,
  TestCaseResult,
  UnusedSegment,
} from './types.ts';

interface SpanRange {
  start: number;
  end: number;
}

/**
 * Strict Evidence Gate required by BriefReady specification:
 * Before any item may be classified as Confirmed, verify that
 * originalText.slice(startOffset, endOffset) === sourceQuote
 * using JavaScript UTF-16 code unit offsets.
 */
export function verifyEvidence(
  originalText: string,
  sourceQuote: string | null,
  startOffset: number | null,
  endOffset: number | null,
): boolean {
  if (
    sourceQuote === null ||
    startOffset === null ||
    endOffset === null ||
    !Number.isInteger(startOffset) ||
    !Number.isInteger(endOffset)
  ) {
    return false;
  }
  if (startOffset < 0 || endOffset <= startOffset || endOffset > originalText.length) {
    return false;
  }
  return originalText.slice(startOffset, endOffset) === sourceQuote;
}

function overlapsAny(range: SpanRange, existing: SpanRange[]): boolean {
  return existing.some((r) => range.start < r.end && range.end > r.start);
}

function containsRange(outer: SpanRange, inner: SpanRange): boolean {
  return outer.start <= inner.start && outer.end >= inner.end;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

const TRAILING_NEGATION_RE =
  /^(?:[^.,;!\n]{0,36},\s*)?(?:is\s+|are\s+|was\s+|were\s+|would be\s+)?(?:not\s+(?:required|needed|included|necessary|wanted|in scope)|isn't\s+(?:required|needed|included)|aren't\s+(?:required|needed|included)|won't\s+be\s+(?:needed|required|included)|out of scope|excluded|optional|nice to have|not for v1|for v2|later phase)\b/i;

const CONDITIONAL_CONTEXT_RE =
  /\b(?:might(?:\s+also)?|maybe|possibly|perhaps|could(?:\s+also)?|if\s+possible|if\s+time\s+permits|if\s+budget\s+allows|nice[- ]to[- ]have|optional(?:ly)?|depending on|tentative(?:ly)?|not sure(?: about)?)\b/i;

function getContextRisk(
  sentence: string,
  localStart: number,
  localEnd: number,
): 'negation' | 'conditional' | null {
  const beforeFull = sentence.slice(Math.max(0, localStart - 40), localStart);
  // Stop leading negation scan at a hard clause break (comma/semicolon) so
  // "no logo, we need a contact form" doesn't falsely negate "contact form".
  const beforeClause = beforeFull.split(/[,;]/).pop() ?? beforeFull;

  if (/\b(?:no|without|not|don't|do not|doesn't|skip|exclude|omit|avoid)\b/i.test(beforeClause)) {
    const snippet = sentence.slice(Math.max(0, localStart - 40), localEnd);
    if (!NON_NEGATION_EXCEPTIONS.some((ex) => ex.test(snippet))) {
      return 'negation';
    }
  }

  // Trailing negation within the same sentence (e.g. "contact form in the portal, not required for v1")
  const after = sentence.slice(localEnd, Math.min(sentence.length, localEnd + 58));
  if (TRAILING_NEGATION_RE.test(after.trimStart())) {
    return 'negation';
  }

  // Conditional / uncertain wording (PDF Sec 7/8: prefer Unclear over Confirmed)
  if (CONDITIONAL_CONTEXT_RE.test(beforeClause)) {
    return 'conditional';
  }
  const afterClause = after.split(/[.!?]/)[0] ?? after;
  if (/^(?:[^,]{0,28},\s*)?(?:optional|nice[- ]to[- ]have|if\s+possible|if\s+time\s+permits|if\s+budget\s+allows)\b/i.test(afterClause.trimStart())) {
    return 'conditional';
  }

  return null;
}

const FILLER_WORDS = new Set([
  'hi', 'hello', 'hey', 'team', 'there', 'all', 'we', 'i', 'our', 'my', 'us', 'you', 'your',
  'need', 'needs', 'want', 'wants', 'like', 'would', 'should', 'could', 'can', 'will', 'shall',
  'able', 'customers', 'customer', 'users', 'user', 'visitors', 'people', 'clients', 'client',
  'please', 'also', 'just', 'that', 'this', 'with', 'for', 'and', 'the', 'a', 'an', 'to', 'of',
  'in', 'on', 'at', 'by', 'from', 'be', 'is', 'are', 'have', 'has', 'it', 'right', 'now',
  'thanks', 'thank', 'regards', 'make', 'build', 'create', 'get', 'let', 'know', 'add', 'see',
  'look', 'use', 'keep', 'share', 'send', 'inside', 'about', 'very', 'really', 'so', 'as', 'or',
  'but', 'if', 'later', 'maybe', 'might', 'may', 'include', 'including', 'currently', 'sure',
  'we’ll', "we'll", 'i’ll', "i'll", 'looking', 'wanting', 'trying', 'hoping',
]);

function countMeaningfulRemainingWords(
  seg: { start: number; end: number },
  originalText: string,
  overlapping: SpanRange[],
): number {
  const sorted = [...overlapping].sort((a, b) => a.start - b.start);
  let cursor = seg.start;
  let leftover = '';
  for (const r of sorted) {
    if (r.start > cursor) {
      leftover += ' ' + originalText.slice(cursor, r.start);
    }
    cursor = Math.max(cursor, r.end);
  }
  if (cursor < seg.end) {
    leftover += ' ' + originalText.slice(cursor, seg.end);
  }
  const words = leftover
    .toLowerCase()
    .replace(/[^a-z0-9'’\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !FILLER_WORDS.has(w));
  return words.length;
}

function prettyNegatedLabel(rawPhrase: string): string {
  const cleaned = rawPhrase
    .replace(/^(?:do not|don't|does not|doesn't)\s+(?:need|want|require|include)\s+/i, '')
    .replace(/^(?:no|without|skip|exclude|omit|avoid)\s+/i, '')
    .replace(/^(?:any|an?|the)\s+/i, '')
    .replace(/\s+(?:please|thanks|thank you|right now|for now|at launch|in v1)$/i, '')
    .trim();
  const title = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return `${title} excluded?`;
}

/**
 * Split text into exact clause/sentence segments preserving UTF-16 offsets.
 */
function splitIntoSegments(text: string): Array<{ text: string; start: number; end: number }> {
  const segments: Array<{ text: string; start: number; end: number }> = [];
  const re = /[^\n.!?]+(?:[.!?]+|\n|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const raw = m[0];
    const leadMatch = raw.match(/^\s*/);
    const trailMatch = raw.match(/\s*$/);
    const lead = leadMatch ? leadMatch[0].length : 0;
    const trail = trailMatch ? trailMatch[0].length : 0;
    const start = m.index + lead;
    const end = m.index + raw.length - trail;
    if (end > start) {
      segments.push({ text: text.slice(start, end), start, end });
    }
  }
  return segments;
}

function computeSummary(originalText: string, records: RequirementRecord[]): AnalysisSummary {
  const activeSpans: SpanRange[] = records
    .filter((r) => r.origin === 'client' && r.startOffset !== null && r.endOffset !== null)
    .map((r) => ({ start: r.startOffset!, end: r.endOffset! }))
    .sort((a, b) => a.start - b.start);

  // Merge overlapping spans for honest character coverage
  const merged: SpanRange[] = [];
  for (const s of activeSpans) {
    const last = merged[merged.length - 1];
    if (last && s.start <= last.end) {
      last.end = Math.max(last.end, s.end);
    } else {
      merged.push({ ...s });
    }
  }

  const coveredChars = merged.reduce((acc, s) => acc + (s.end - s.start), 0);
  const meaningfulChars = originalText.replace(/\s+/g, '').length || 1;
  const rawPct = Math.round((coveredChars / meaningfulChars) * 100);
  const coveragePercent = Math.min(100, Math.max(0, rawPct));

  const confirmedCount = records.filter((r) => r.status === 'confirmed' && r.origin === 'client').length;
  const unclearCount = records.filter((r) => r.status === 'unclear' && r.origin === 'client').length;
  const missingCount = records.filter((r) => r.status === 'missing').length;
  const teamCount = records.filter((r) => r.origin === 'team').length;

  const clientLinked = records.filter((r) => r.origin === 'client' && r.status !== 'missing');
  const verifiedCount = clientLinked.filter((r) => r.evidenceVerified).length;
  const negationCount = records.filter((r) => r.safeguardTag === 'negation').length;
  const vagueCount = records.filter(
    (r) => r.safeguardTag === 'vague_term' || r.safeguardTag === 'vague_timeline',
  ).length;

  let readinessLabel: AnalysisSummary['readinessLabel'] = 'Needs clarification';
  let readinessNote = 'Unresolved wording and missing decisions remain before work begins.';
  if (missingCount === 0 && unclearCount === 0 && confirmedCount > 0) {
    readinessLabel = 'Well defined';
    readinessNote = 'All baseline fields are present. Human client confirmation is still required.';
  } else if (confirmedCount >= 4 && unclearCount <= 1 && missingCount <= 3) {
    readinessLabel = 'Partially scoped';
    readinessNote = 'Core deliverables are clear; confirm the remaining open items before starting.';
  }

  return {
    totalChars: originalText.length,
    coveredChars,
    coveragePercent,
    confirmedCount,
    unclearCount,
    missingCount,
    teamCount,
    verifiedCount,
    checkedEvidenceTotal: clientLinked.length,
    negationCount,
    vagueCount,
    readinessLabel,
    readinessNote,
  };
}

export function recalculateSummary(originalText: string, records: RequirementRecord[]): AnalysisSummary {
  return computeSummary(originalText, records);
}

/**
 * Pure client-side rule-based analyzer pipeline:
 * 1. Text store (preserves exact originalText)
 * 2. Negation extraction (highest safety priority)
 * 3. Vague term detection (style & timeline)
 * 4. Explicit phrase extraction (deliverables, features, responsibilities, dates, budgets)
 * 5. Evidence Gate verification (originalText.slice(start, end) === quote)
 * 6. Conservative missing-field review (never invents quotes or defaults)
 * 7. Unused text recovery
 */
export function analyzeRequest(
  originalText: string,
  config: RuleConfig = { customVagueTerms: [], disabledVagueTerms: [] },
): AnalysisResult {
  const records: RequirementRecord[] = [];
  const claimedSpans: SpanRange[] = [];
  let seq = 1;

  if (!originalText.trim()) {
    return {
      originalText,
      records: [],
      unusedSegments: [],
      summary: computeSummary(originalText, []),
      analyzedAt: new Date().toISOString(),
    };
  }

  const segments = splitIntoSegments(originalText);

  // Track if a phrase appears more than once so we can note repeated wording precision
  const quoteOccurrences = new Map<string, number>();

  const pushVerifiedRecord = (
    data: Omit<RequirementRecord, 'id' | 'evidenceVerified' | 'includeQuestion' | 'checked'>,
  ) => {
    const isMissing = data.status === 'missing' || data.origin === 'team';
    const verified = isMissing
      ? false
      : verifyEvidence(originalText, data.sourceQuote, data.startOffset, data.endOffset);

    let finalStatus = data.status;
    let finalTag = data.safeguardTag;
    let finalExplanation = data.explanation;

    // Evidence Gate: refuse to mark Confirmed if slice !== quote
    if (finalStatus === 'confirmed' && data.origin === 'client' && !verified) {
      finalStatus = 'unclear';
      finalTag = 'evidence_failed';
      finalExplanation =
        'Evidence gate downgraded this item: stored substring did not match source offsets.';
    }

    if (data.sourceQuote && finalStatus !== 'missing') {
      const key = data.sourceQuote.toLowerCase();
      quoteOccurrences.set(key, (quoteOccurrences.get(key) ?? 0) + 1);
    }

    records.push({
      ...data,
      id: makeId(finalStatus === 'missing' ? 'miss' : 'req', seq++),
      status: finalStatus,
      safeguardTag: finalTag,
      explanation: finalExplanation,
      evidenceVerified: verified,
      includeQuestion: finalStatus !== 'confirmed',
      checked: false,
    });
  };

  // --- STAGE 1: Negation safeguard scan (sentence-level so exact offsets lock!) ---
  for (const seg of segments) {
    for (const baseRe of NEGATION_PATTERNS) {
      const re = new RegExp(baseRe.source, baseRe.flags);
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg.text)) !== null) {
        const quoteRaw = m[0].trim();
        if (!quoteRaw || quoteRaw.length < 4) continue;
        if (NON_NEGATION_EXCEPTIONS.some((ex) => ex.test(quoteRaw))) continue;

        const leadWs = m[0].length - m[0].trimStart().length;
        const startOffset = seg.start + m.index + leadWs;
        const endOffset = startOffset + quoteRaw.length;
        const range = { start: startOffset, end: endOffset };

        // Avoid tiny "no " noise or duplicate overlapping negations
        if (overlapsAny(range, claimedSpans)) continue;

        // Only treat negation as meaningful if it negates a feature/action word or is >= 2 words
        if (quoteRaw.split(/\s+/).length < 2) continue;

        claimedSpans.push(range);
        const exactQuote = originalText.slice(startOffset, endOffset);
        pushVerifiedRecord({
          text: prettyNegatedLabel(exactQuote),
          category: 'constraint',
          status: 'unclear',
          sourceQuote: exactQuote,
          startOffset,
          endOffset,
          explanation: `Negation safeguard triggered — never misread "${exactQuote}" as a requested feature.`,
          priority: 'high',
          impactArea: 'Scope',
          origin: 'client',
          safeguardTag: 'negation',
          question: `Confirm whether "${exactQuote.replace(/^(?:do not|don't|does not|doesn't)\s+(?:need|want|require|include)\s+/i, '').replace(/^(?:no|without|skip|exclude|omit|avoid)\s+/i, '')}" should be excluded from v1.`,
        });
      }
    }
  }

  // --- STAGE 2: Vague terms (built-in + custom user rules) ---
  const disabledSet = new Set(config.disabledVagueTerms.map((t) => t.toLowerCase()));
  const activeVagueRules = [
    ...VAGUE_RULES.filter((v) => !disabledSet.has(v.term.toLowerCase())),
    ...config.customVagueTerms
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && !disabledSet.has(t.toLowerCase()))
      .map((term) => ({
        term,
        kind: 'style' as const,
        question: (matched: string) => `What specifically do you mean by "${matched}"?`,
        explanation: 'Custom vague-term rule flagged this wording for clarification.',
        priority: 'med' as const,
        impactArea: 'Scope' as const,
      })),
  ].sort((a, b) => b.term.length - a.term.length);

  for (const seg of segments) {
    for (const rule of activeVagueRules) {
      const re = new RegExp(`\\b${escapeRegExp(rule.term)}\\b`, 'gi');
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg.text)) !== null) {
        const startOffset = seg.start + m.index;
        const endOffset = startOffset + m[0].length;
        const range = { start: startOffset, end: endOffset };
        if (overlapsAny(range, claimedSpans)) continue;

        claimedSpans.push(range);
        const exactQuote = originalText.slice(startOffset, endOffset);
        pushVerifiedRecord({
          text:
            rule.kind === 'timeline'
              ? `Timeline: "${exactQuote}"`
              : `Style/scope: "${exactQuote}"`,
          category: rule.kind === 'timeline' ? 'timeline' : 'style',
          status: 'unclear',
          sourceQuote: exactQuote,
          startOffset,
          endOffset,
          explanation: rule.explanation,
          priority: rule.priority,
          impactArea: rule.impactArea,
          origin: 'client',
          safeguardTag: rule.kind === 'timeline' ? 'vague_timeline' : 'vague_term',
          question: rule.question(exactQuote),
        });
      }
    }
  }

  // --- STAGE 3: Explicit deliverables, features, responsibilities, quantities, dates ---
  for (const seg of segments) {
    for (const rule of PHRASE_RULES) {
      const re = new RegExp(rule.pattern, rule.flags ?? 'gi');
      let m: RegExpExecArray | null;
      while ((m = re.exec(seg.text)) !== null) {
        const matched = m[0].trim();
        if (!matched) continue;
        const leadWs = m[0].length - m[0].trimStart().length;
        const startOffset = seg.start + m.index + leadWs;
        const endOffset = startOffset + matched.length;
        const range = { start: startOffset, end: endOffset };

        // Skip if already claimed (e.g. inside a negation span or more specific deliverable)
        if (overlapsAny(range, claimedSpans)) continue;

        // Secondary negation & conditional context guard (PDF Sec 7/8: prefer Unclear over Confirmed)
        const contextRisk = getContextRisk(
          seg.text,
          m.index + leadWs,
          m.index + leadWs + matched.length,
        );
        if (contextRisk !== null) {
          claimedSpans.push(range);
          const exactQuote = originalText.slice(startOffset, endOffset);
          const isNeg = contextRisk === 'negation';
          pushVerifiedRecord({
            text: isNeg ? `Possible exclusion: "${exactQuote}"` : `Tentative / conditional: "${exactQuote}"`,
            category: rule.category,
            status: 'unclear',
            sourceQuote: exactQuote,
            startOffset,
            endOffset,
            explanation: isNeg
              ? 'Negative context detected nearby (before or after phrase) — routed to Unclear instead of Confirmed.'
              : 'Conditional or tentative wording detected — confirm whether this is required for v1.',
            priority: isNeg ? 'high' : 'med',
            impactArea: 'Scope',
            origin: 'client',
            safeguardTag: isNeg ? 'negation' : 'ambiguous_context',
            question: isNeg
              ? `Please confirm whether "${exactQuote}" is excluded or required for v1.`
              : `Should "${exactQuote}" be included in v1, or treated as optional / phase 2?`,
          });
          continue;
        }

        claimedSpans.push(range);
        const exactQuote = originalText.slice(startOffset, endOffset);
        pushVerifiedRecord({
          text: rule.label(m),
          category: rule.category,
          status: 'confirmed',
          sourceQuote: exactQuote,
          startOffset,
          endOffset,
          explanation: rule.explanation ?? 'Exact span verified inside source message.',
          priority: rule.priority,
          impactArea: rule.impactArea,
          origin: 'client',
        });
      }
    }
  }

  // Flag repeated-phrase records cleanly (keeps exact locked offsets!)
  for (const r of records) {
    if (r.sourceQuote && r.origin === 'client') {
      const count = quoteOccurrences.get(r.sourceQuote.toLowerCase()) ?? 0;
      if (count > 1 && r.status === 'confirmed') {
        r.safeguardTag = 'repeated_phrase';
        r.explanation = `Repeated wording detected (${count}×) — locked to exact span [${r.startOffset}:${r.endOffset}].`;
      }
    }
  }

  // Sort client-extracted items by position in source message for intuitive reading
  records.sort((a, b) => (a.startOffset ?? 0) - (b.startOffset ?? 0));

  // --- STAGE 4: Conservative missing-field review (never fabricate source quotes!) ---
  const lower = originalText.toLowerCase();
  const hasExplicitDate = records.some(
    (r) => r.status === 'confirmed' && r.category === 'timeline',
  );
  const hasBudget = records.some((r) => r.category === 'budget');
  const hasPageCount = /\b\d{1,2}\s+(?:pages?|screens?|sections?|views?)\b/i.test(originalText);
  const hasPhotosOwner = /\b(?:photos|images|pictures|logo|brand assets)\b/i.test(lower);
  const hasCopyOwner = /\b(?:copy|written content|text|descriptions)\b/i.test(lower);
  const hasContactMention = /\bcontact(?:\s+us|\s+page|\s+section)?\b/i.test(lower);
  const hasContactMethod = /\b(?:contact form|email|phone|whatsapp|booking form|chat)\b/i.test(lower);
  const hasApproval = records.some((r) => r.category === 'approval') || /\bapprov(?:al|e|er)|sign[- ]?off\b/i.test(lower);
  const hasDoneCriteria = /\b(?:definition of done|revisions?|acceptance criteria|launch checklist|handover)\b/i.test(lower);

  const missingQueue: Array<{
    text: string;
    category: RequirementCategory;
    explanation: string;
    priority: 'high' | 'med' | 'low';
    impactArea: 'Scope' | 'Schedule' | 'Budget' | 'Delivery' | 'Content' | 'Approval';
    question: string;
  }> = [];

  if (!hasExplicitDate) {
    missingQueue.push({
      text: 'Target launch date',
      category: 'timeline',
      explanation: 'No concrete calendar deadline or timeframe was provided.',
      priority: 'high',
      impactArea: 'Schedule',
      question: 'What is the target launch date (or firm deadline) for v1?',
    });
  }
  if (!hasBudget) {
    missingQueue.push({
      text: 'Project budget',
      category: 'budget',
      explanation: 'No budget figure or range appears in the request.',
      priority: 'high',
      impactArea: 'Budget',
      question: 'What budget range has been allocated for this project?',
    });
  }
  if (!hasPageCount) {
    missingQueue.push({
      text: 'Number of pages / screens',
      category: 'scope',
      explanation: 'Total page or screen count was not specified — never assumed.',
      priority: 'high',
      impactArea: 'Scope',
      question: 'How many total pages or screens should be included in v1?',
    });
  }
  if (!hasPhotosOwner || !hasCopyOwner) {
    const missingAssets =
      !hasPhotosOwner && !hasCopyOwner
        ? 'written copy & photos/branding'
        : !hasCopyOwner
          ? 'written copy/text'
          : 'photos/images & branding';
    missingQueue.push({
      text: `Content owner (${missingAssets})`,
      category: 'content',
      explanation: `No source text specifies who provides ${missingAssets}.`,
      priority: 'med',
      impactArea: 'Content',
      question: `Who will supply the ${missingAssets} before build starts?`,
    });
  }
  if (hasContactMention && !hasContactMethod) {
    missingQueue.push({
      text: 'Exact contact method',
      category: 'contact',
      explanation: 'Client asked visitors to contact them without specifying form, email, phone, or WhatsApp.',
      priority: 'med',
      impactArea: 'Scope',
      question: 'How should visitors contact you (contact form, email link, phone, or WhatsApp)?',
    });
  }
  if (!hasApproval) {
    missingQueue.push({
      text: 'Approval owner & sign-off',
      category: 'approval',
      explanation: 'No stakeholder is named to review drafts and give final approval.',
      priority: 'low',
      impactArea: 'Approval',
      question: 'Who is the single decision maker for design and final launch approval?',
    });
  }
  if (!hasDoneCriteria) {
    missingQueue.push({
      text: 'Definition of done & revisions',
      category: 'completion',
      explanation: 'Completion criteria, handover expectations, and revision rounds are unstated.',
      priority: 'low',
      impactArea: 'Delivery',
      question: 'How many revision rounds are included, and what counts as launch-ready?',
    });
  }

  for (const m of missingQueue) {
    pushVerifiedRecord({
      text: m.text,
      category: m.category,
      status: 'missing',
      sourceQuote: null,
      startOffset: null,
      endOffset: null,
      explanation: m.explanation,
      priority: m.priority,
      impactArea: m.impactArea,
      origin: 'client',
      safeguardTag: 'missing_field',
      question: m.question,
    });
  }

  // --- STAGE 5: Unused text detection (allow user to recover unassigned wording!) ---
  const unusedSegments: UnusedSegment[] = [];
  for (const seg of segments) {
    const trimmed = seg.text.trim();
    if (!trimmed || trimmed.length < 4) continue;
    if (GREETING_OR_SIGNOFF_RE.test(trimmed)) continue;

    // Skip single-line names right after "Thanks,"
    if (/^[A-Z][a-z]{1,18}$/.test(trimmed)) continue;

    const segRange = { start: seg.start, end: seg.end };
    const fullyCovered = claimedSpans.some((c) => containsRange(c, segRange));
    if (fullyCovered) continue;

    // Check remaining uncovered portion length — avoid flagging already-mapped
    // sentences whose only uncovered words are filler/stop words (FR-08 fix).
    const overlapping = claimedSpans.filter((c) => c.start < seg.end && c.end > seg.start);
    if (overlapping.length === 0) {
      if (trimmed.length >= 12) {
        unusedSegments.push({
          id: makeId('unused', seq++),
          text: originalText.slice(seg.start, seg.end),
          startOffset: seg.start,
          endOffset: seg.end,
        });
      }
      continue;
    }

    const meaningfulLeftoverWords = countMeaningfulRemainingWords(seg, originalText, overlapping);
    if (meaningfulLeftoverWords >= 4) {
      unusedSegments.push({
        id: makeId('unused', seq++),
        text: originalText.slice(seg.start, seg.end),
        startOffset: seg.start,
        endOffset: seg.end,
      });
    }
  }

  return {
    originalText,
    records,
    unusedSegments,
    summary: computeSummary(originalText, records),
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Formatters for independent Copy & Download actions (FR-12)
 */
export function formatBriefText(analysis: AnalysisResult): string {
  const confirmed = analysis.records.filter((r) => r.status === 'confirmed' && r.origin === 'client');
  const unclear = analysis.records.filter((r) => r.status === 'unclear' && r.origin === 'client');
  const missing = analysis.records.filter((r) => r.status === 'missing');
  const team = analysis.records.filter((r) => r.origin === 'team');

  const lines: string[] = [
    '# Project Brief Draft (X-Ray View)',
    '',
    '> Evidence-first draft. Please review and confirm all items with the client before treating this as agreed scope.',
    '',
    '## Original Client Request (preserved verbatim)',
    analysis.originalText,
    '',
    `## Confirmed Requirements (${confirmed.length})`,
    ...(confirmed.length
      ? confirmed.map(
          (r) =>
            `- [Confirmed] ${r.text}${r.sourceQuote ? ` — "${r.sourceQuote}" [${r.startOffset}:${r.endOffset}]` : ''}`,
        )
      : ['- None verified yet.']),
    '',
    `## Unclear — Needs Clarification (${unclear.length})`,
    ...(unclear.length
      ? unclear.map(
          (r) =>
            `- [Unclear${r.safeguardTag === 'negation' ? ' · Negation' : ''}] ${r.text}${r.sourceQuote ? ` — "${r.sourceQuote}" [${r.startOffset}:${r.endOffset}]` : ''}`,
        )
      : ['- None flagged.']),
    '',
    `## Missing — To Be Confirmed (${missing.length})`,
    ...(missing.length
      ? missing.map((r) => `- [To be confirmed] ${r.text} (no source text in message)`)
      : ['- All baseline fields present.']),
  ];

  if (team.length > 0) {
    lines.push(
      '',
      `## Added by Team (${team.length})`,
      ...team.map((r) => `- [Added by team] ${r.text} (manual team note — no client quote)`),
    );
  }

  return lines.join('\n');
}

export function formatChecklistText(analysis: AnalysisResult): string {
  const confirmed = analysis.records.filter((r) => r.status === 'confirmed' && r.origin === 'client');
  const open = analysis.records.filter(
    (r) => r.status !== 'confirmed' || r.origin === 'team',
  );

  const lines: string[] = [
    '# Project Deliverables Checklist',
    '',
    `## Confirmed Deliverables (${confirmed.length})`,
    ...(confirmed.length
      ? confirmed.map(
          (r) =>
            `- [${r.checked ? 'x' : ' '}] ${r.text}${r.startOffset !== null ? ` [${r.startOffset}:${r.endOffset}]` : ''}`,
        )
      : ['- No confirmed deliverables yet.']),
    '',
    `## Open Items — Confirm Before Start (${open.length})`,
    ...(open.length
      ? open.map((r) => {
          const badge =
            r.origin === 'team'
              ? 'Added by team'
              : r.status === 'missing'
                ? 'To be confirmed'
                : 'Unclear';
          return `- [ ] ${r.text} (${badge})`;
        })
      : ['- No open items.']),
  ];

  return lines.join('\n');
}

export function getPrioritizedQuestions(analysis: AnalysisResult): RequirementRecord[] {
  const priorityOrder = { high: 0, med: 1, low: 2 };
  return analysis.records
    .filter(
      (r) =>
        (r.status === 'unclear' || r.status === 'missing') &&
        r.includeQuestion !== false &&
        Boolean(r.question?.trim()),
    )
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
}

export function formatQuestionsText(analysis: AnalysisResult): string {
  const qs = getPrioritizedQuestions(analysis);
  if (qs.length === 0) {
    return 'No open clarification questions selected.';
  }
  const lines = [
    'Hi! Thanks for sharing the project details. Before we lock scope and timeline, could you confirm these quick points?',
    '',
    ...qs.map(
      (q, i) =>
        `${i + 1}. [${q.priority.toUpperCase()} · ${q.impactArea}] ${q.question}`,
    ),
    '',
    'Once confirmed, we can send over the final scope and schedule.',
  ];
  return lines.join('\n');
}

/**
 * Built-in Round 3 verification suite demonstrating safeguards in real time.
 */
export function runSelfTests(): TestCaseResult[] {
  const tests: TestCaseResult[] = [];

  // 1. Positive + exact offset verification
  const posInput = 'We need a website for our bakery with a menu page and a contact form.';
  const posRes = analyzeRequest(posInput);
  const posConfirmed = posRes.records.filter((r) => r.status === 'confirmed');
  const allVerified = posConfirmed.every((r) =>
    verifyEvidence(posInput, r.sourceQuote, r.startOffset, r.endOffset),
  );
  tests.push({
    id: 't-pos',
    name: 'Positive extraction & offset gate',
    category: 'Positive',
    input: posInput,
    expectation: 'Every Confirmed item matches originalText.slice(start, end) === sourceQuote.',
    passed: posConfirmed.length >= 3 && allVerified,
    detail: `${posConfirmed.length} confirmed items · ${allVerified ? '100% exact offset match' : 'offset mismatch'}`,
  });

  // 2. Negation safeguard
  const negInput = 'We do not need online payments right now.';
  const negRes = analyzeRequest(negInput);
  const wronglyConfirmed = negRes.records.some(
    (r) => r.status === 'confirmed' && /payment/i.test(r.text),
  );
  const caughtNegation = negRes.records.some(
    (r) => r.status === 'unclear' && r.safeguardTag === 'negation',
  );
  tests.push({
    id: 't-neg',
    name: 'Negation safeguard ("do not need online payments")',
    category: 'Negation',
    input: negInput,
    expectation: 'Must NOT confirm online payments as requested; route to Unclear.',
    passed: !wronglyConfirmed && caughtNegation,
    detail: !wronglyConfirmed && caughtNegation
      ? 'Routed to Unclear with negation flag.'
      : 'Failed to guard negated feature.',
  });

  // 3. Vague terms
  const vagueInput = 'Build a modern website quickly and launch ASAP.';
  const vagueRes = analyzeRequest(vagueInput);
  const flaggedModern = vagueRes.records.some(
    (r) => r.status === 'unclear' && /modern/i.test(r.sourceQuote ?? ''),
  );
  const flaggedQuickly = vagueRes.records.some(
    (r) => r.status === 'unclear' && /quickly/i.test(r.sourceQuote ?? ''),
  );
  const flaggedAsap = vagueRes.records.some(
    (r) => r.status === 'unclear' && /asap/i.test(r.sourceQuote ?? ''),
  );
  tests.push({
    id: 't-vague',
    name: 'Vague wording detection',
    category: 'Vague',
    input: vagueInput,
    expectation: 'Flags "modern", "quickly", and "ASAP" as Unclear.',
    passed: flaggedModern && flaggedQuickly && flaggedAsap,
    detail: `modern=${flaggedModern ? 'flagged' : 'miss'}, quickly=${flaggedQuickly ? 'flagged' : 'miss'}, ASAP=${flaggedAsap ? 'flagged' : 'miss'}`,
  });

  // 4. Repeated phrase offset locking
  const repInput = 'Add a contact form on home. Later maybe a contact form in portal.';
  const repRes = analyzeRequest(repInput);
  const contactItems = repRes.records.filter(
    (r) => (r.sourceQuote ?? '').toLowerCase() === 'contact form',
  );
  const distinctOffsets =
    contactItems.length === 2 &&
    contactItems[0].startOffset !== contactItems[1].startOffset &&
    contactItems.every((r) => verifyEvidence(repInput, r.sourceQuote, r.startOffset, r.endOffset));
  tests.push({
    id: 't-rep',
    name: 'Repeated phrase offset precision',
    category: 'Repeated',
    input: repInput,
    expectation: 'Locks two separate verified occurrences with distinct UTF-16 offsets.',
    passed: distinctOffsets,
    detail: distinctOffsets
      ? `Spans [${contactItems[0].startOffset}:${contactItems[0].endOffset}] and [${contactItems[1].startOffset}:${contactItems[1].endOffset}]`
      : `Found ${contactItems.length} contact form items`,
  });

  // 5. Missing fields never invent source quotes
  const missInput = 'Need a website.';
  const missRes = analyzeRequest(missInput);
  const missItems = missRes.records.filter((r) => r.status === 'missing');
  const noFakeQuotes = missItems.every(
    (r) => r.sourceQuote === null && r.startOffset === null && r.endOffset === null,
  );
  tests.push({
    id: 't-miss',
    name: 'Missing fields carry no invented highlights',
    category: 'Missing',
    input: missInput,
    expectation: 'Unstated budget/deadline/pages stay Missing with null quotes & offsets.',
    passed: missItems.length >= 4 && noFakeQuotes,
    detail: `${missItems.length} missing fields · ${noFakeQuotes ? '0 fabricated quotes' : 'ERROR: quote found'}`,
  });

  // 6. Evidence gate rejects bad spans
  const gatePass = verifyEvidence('hello world', 'world', 6, 11) === true;
  const gateReject = verifyEvidence('hello world', 'world', 0, 5) === false;
  tests.push({
    id: 't-gate',
    name: 'Evidence gate rejects invalid spans',
    category: 'Positive',
    input: 'hello world [0:5] vs [6:11]',
    expectation: 'Accepts matching slice; rejects mismatched slice.',
    passed: gatePass && gateReject,
    detail: `match=${gatePass}, mismatchRejected=${gateReject}`,
  });

  return tests;
}

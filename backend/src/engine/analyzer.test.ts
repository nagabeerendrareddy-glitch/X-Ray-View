import { describe, expect, it } from 'vitest';
import {
  analyzeRequest,
  formatBriefText,
  formatChecklistText,
  formatQuestionsText,
  recalculateSummary,
  runSelfTests,
  verifyEvidence,
} from './analyzer.ts';
import { SAMPLE_REQUESTS } from './samples.ts';

describe('BriefReady rule-based engine', () => {
  it('passes all built-in Round 3 self tests', () => {
    const results = runSelfTests();
    for (const t of results) {
      expect(t.passed, `${t.name}: ${t.detail}`).toBe(true);
    }
  });

  it('analyzes the Maya Bakery video example accurately with exact UTF-16 offsets', () => {
    const maya = SAMPLE_REQUESTS[0].text;
    const res = analyzeRequest(maya);

    const confirmed = res.records.filter((r) => r.status === 'confirmed');
    const unclear = res.records.filter((r) => r.status === 'unclear');
    const missing = res.records.filter((r) => r.status === 'missing');

    // Exact source quotes verified
    for (const r of [...confirmed, ...unclear]) {
      expect(verifyEvidence(maya, r.sourceQuote, r.startOffset, r.endOffset)).toBe(true);
    }

    // Confirmed deliverables
    expect(confirmed.some((r) => r.sourceQuote === 'website for our bakery')).toBe(true);
    expect(confirmed.some((r) => r.sourceQuote === 'menu page')).toBe(true);
    expect(confirmed.some((r) => r.sourceQuote === 'contact form')).toBe(true);

    // Negation MUST NOT be confirmed
    expect(confirmed.some((r) => /payment/i.test(r.sourceQuote ?? ''))).toBe(false);
    expect(unclear.some((r) => r.safeguardTag === 'negation' && /online payments/i.test(r.sourceQuote ?? ''))).toBe(true);

    // Vague terms caught
    expect(unclear.some((r) => r.sourceQuote === 'modern')).toBe(true);
    expect(unclear.some((r) => r.sourceQuote === 'ASAP')).toBe(true);

    // Missing items never carry fabricated quotes
    expect(missing.length).toBeGreaterThanOrEqual(4);
    for (const m of missing) {
      expect(m.sourceQuote).toBeNull();
      expect(m.startOffset).toBeNull();
      expect(m.endOffset).toBeNull();
    }

    // Formatters produce clean separate outputs
    expect(formatBriefText(res)).toContain('Confirmed Requirements');
    expect(formatChecklistText(res)).toContain('Open Items — Confirm Before Start');
    expect(formatQuestionsText(res)).toContain('[HIGH');
  });

  it('handles PDF worked bakery example and client photo responsibility', () => {
    const pdfSample = SAMPLE_REQUESTS[1].text;
    const res = analyzeRequest(pdfSample);
    expect(res.records.some((r) => r.status === 'confirmed' && /photos/i.test(r.sourceQuote ?? ''))).toBe(true);
    expect(res.records.some((r) => r.status === 'unclear' && r.sourceQuote === 'modern')).toBe(true);
    expect(res.records.some((r) => r.status === 'unclear' && r.sourceQuote === 'quickly')).toBe(true);
    expect(res.records.some((r) => r.status === 'missing' && /budget/i.test(r.text))).toBe(true);
    expect(res.records.some((r) => r.status === 'missing' && /contact method/i.test(r.text))).toBe(true);
  });

  it('supports custom vague terms via rule config', () => {
    const res = analyzeRequest('We want a futuristic dashboard.', {
      customVagueTerms: ['futuristic'],
      disabledVagueTerms: [],
    });
    expect(res.records.some((r) => r.status === 'unclear' && r.sourceQuote === 'futuristic')).toBe(true);
  });

  it('captures explicit date, budget, and page count in Campus Event Portal', () => {
    const campus = SAMPLE_REQUESTS[2].text;
    const res = analyzeRequest(campus);
    expect(res.records.some((r) => r.status === 'confirmed' && r.category === 'scope' && /5 pages/i.test(r.sourceQuote ?? ''))).toBe(true);
    expect(res.records.some((r) => r.status === 'confirmed' && r.category === 'budget')).toBe(true);
    expect(res.records.some((r) => r.status === 'confirmed' && r.category === 'timeline' && /March 20/i.test(r.sourceQuote ?? ''))).toBe(true);
    expect(res.records.some((r) => r.status === 'missing' && /budget/i.test(r.text))).toBe(false);
    expect(res.records.some((r) => r.status === 'missing' && /launch date/i.test(r.text))).toBe(false);
  });

  it('rejects invalid offsets in verifyEvidence', () => {
    expect(verifyEvidence('abc', 'a', -1, 1)).toBe(false);
    expect(verifyEvidence('abc', 'a', 0, 0)).toBe(false);
    expect(verifyEvidence('abc', 'a', 0, 10)).toBe(false);
    expect(verifyEvidence('abc', 'b', 0, 1)).toBe(false);
    expect(verifyEvidence('abc', 'b', 1, 2)).toBe(true);
  });

  it('keeps manual team additions separate from client Unclear counts', () => {
    const res = analyzeRequest(SAMPLE_REQUESTS[0].text);
    const beforeUnclear = res.summary.unclearCount;
    const withTeam = [
      ...res.records,
      {
        id: 'team-1',
        text: 'Mobile-first layout',
        category: 'team_note' as const,
        status: 'unclear' as const,
        sourceQuote: null,
        startOffset: null,
        endOffset: null,
        explanation: 'Manual team note',
        priority: 'med' as const,
        impactArea: 'Scope' as const,
        origin: 'team' as const,
        safeguardTag: 'manual_team' as const,
        evidenceVerified: false,
      },
    ];
    const nextSummary = recalculateSummary(res.originalText, withTeam);
    expect(nextSummary.unclearCount).toBe(beforeUnclear);
    expect(nextSummary.teamCount).toBe(1);
  });

  it('routes trailing negation and conditional wording to Unclear instead of Confirmed', () => {
    const rep =
      'We need a contact form on the landing page. Later we might also add a contact form inside the partner portal, not required for v1.';
    const res = analyzeRequest(rep);
    const contactItems = res.records.filter(
      (r) => (r.sourceQuote ?? '').toLowerCase() === 'contact form',
    );
    expect(contactItems).toHaveLength(2);
    expect(contactItems[0].status).toBe('confirmed');
    expect(contactItems[1].status).toBe('unclear');
    expect(contactItems[1].safeguardTag).toBe('negation');

    // Pure conditional hedging
    const cond = analyzeRequest('We might add a newsletter signup if budget allows.');
    const nl = cond.records.find((r) => (r.sourceQuote ?? '').toLowerCase().includes('newsletter'));
    expect(nl?.status).toBe('unclear');
  });

  it('avoids false-positive unused text on mapped sentences while keeping truly unmapped ones', () => {
    const bakery = SAMPLE_REQUESTS[1].text;
    const resBakery = analyzeRequest(bakery);
    expect(resBakery.unusedSegments).toHaveLength(0);

    const mixed =
      'We need a website for our bakery. Please also integrate with our Tally ERP warehouse sync before Friday.';
    const resMixed = analyzeRequest(mixed);
    expect(resMixed.unusedSegments.length).toBe(1);
    expect(resMixed.unusedSegments[0].text).toContain('Tally ERP warehouse sync');
  });

  it('strips trailing polite words like "please" from negation labels', () => {
    const res = analyzeRequest('No online payments please.');
    const neg = res.records.find((r) => r.safeguardTag === 'negation');
    expect(neg?.text).toBe('Online payments excluded?');
    expect(neg?.sourceQuote).toBe('No online payments');
  });
});

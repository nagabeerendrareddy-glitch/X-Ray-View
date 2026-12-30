import { describe, expect, it } from 'vitest';
import {
  createSeedBriefs,
  isBriefReady,
  overrideBriefMessage,
} from './workspace.ts';

const DEFAULT_CFG = { customVagueTerms: [], disabledVagueTerms: [] };

describe('BriefReady workspace state & override provenance', () => {
  it('seeds 3 demo briefs matching 2 needs review and 1 ready to share', () => {
    const briefs = createSeedBriefs(DEFAULT_CFG);
    expect(briefs).toHaveLength(3);
    const ready = briefs.filter(isBriefReady);
    const review = briefs.filter((b) => !isBriefReady(b));
    expect(ready).toHaveLength(1);
    expect(review).toHaveLength(2);
    expect(ready[0].title).toContain('Cornerstone');
  });

  it('overrides original message cleanly while flagging provenance and preserving team notes', () => {
    const briefs = createSeedBriefs(DEFAULT_CFG);
    const maya = briefs[0];
    const withTeam = {
      ...maya,
      analysis: {
        ...maya.analysis,
        records: [
          ...maya.analysis.records,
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
        ],
      },
    };

    const nextText = 'We need a 3 pages website for our bakery with a contact form. Budget is $900.';
    const overridden = overrideBriefMessage(withTeam, nextText, {
      overrideNote: 'Updated after client call',
      preserveTeamNotes: true,
      ruleConfig: DEFAULT_CFG,
    });

    expect(overridden.wasOverridden).toBe(true);
    expect(overridden.initialText).toBe(maya.initialText);
    expect(overridden.originalText).toBe(nextText);
    expect(overridden.overrideNote).toBe('Updated after client call');
    expect(overridden.analysis.records.some((r) => r.origin === 'team' && r.text === 'Mobile-first layout')).toBe(true);
    expect(overridden.analysis.records.some((r) => r.status === 'confirmed' && r.category === 'budget')).toBe(true);

    // Reverting back to initial text clears wasOverridden flag
    const reverted = overrideBriefMessage(overridden, overridden.initialText, {
      preserveTeamNotes: true,
      ruleConfig: DEFAULT_CFG,
    });
    expect(reverted.wasOverridden).toBe(false);
  });
});

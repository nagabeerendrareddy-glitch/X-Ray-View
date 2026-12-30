import type { ImpactArea, Priority, RequirementCategory } from './types.ts';

export interface PhraseRule {
  pattern: string;
  flags?: string;
  label: (match: RegExpExecArray) => string;
  category: RequirementCategory;
  priority: Priority;
  impactArea: ImpactArea;
  /** Optional explanation template */
  explanation?: string;
}

export interface VagueRule {
  term: string;
  kind: 'style' | 'timeline';
  question: (term: string) => string;
  explanation: string;
  priority: Priority;
  impactArea: ImpactArea;
}

export const NEGATION_PATTERNS: RegExp[] = [
  /\b(?:do not|don't|does not|doesn't)\s+(?:need|want|require|include)\s+(?:any\s+|an?\s+|the\s+)?([^.,;!\n]{2,42}?)(?=\s+(?:right now|for now|yet|at launch|in v1|initially|please|thanks|though|however|but)\b|[.,;!\n]|$)/gi,
  /\b(?:no|without)\s+([^.,;!\n]{2,36}?)(?=\s+(?:right now|for now|yet|at launch|in v1|initially|needed|required|please|thanks|though|however|but)\b|[.,;!\n]|$)/gi,
  /\b(?:skip|exclude|omit|avoid)\s+(?:the\s+|an?\s+|any\s+)?([^.,;!\n]{2,34}?)(?=\s+(?:right now|for now|yet|at launch|in v1|initially|please|thanks|though|however|but)\b|[.,;!\n]|$)/gi,
];

/** Negative context phrases that shouldn't trigger false-positive feature negation */
export const NON_NEGATION_EXCEPTIONS = [
  /\bno\s+(?:problem|worries|rush|issue|issues|doubt|idea)\b/i,
  /\bwithout\s+(?:fail|delay|hesitation|doubt)\b/i,
  /\bno\s+more\s+than\b/i,
];

export const VAGUE_RULES: VagueRule[] = [
  // Timeline vagueness
  {
    term: 'as soon as possible',
    kind: 'timeline',
    question: () => 'What exact launch date matches "as soon as possible"?',
    explanation: 'Vague timeline detected — no calendar date stated.',
    priority: 'high',
    impactArea: 'Schedule',
  },
  {
    term: 'ASAP',
    kind: 'timeline',
    question: (t) => `What exact launch date matches "${t}"?`,
    explanation: 'Vague timeline detected — no calendar date stated.',
    priority: 'high',
    impactArea: 'Schedule',
  },
  {
    term: 'quickly',
    kind: 'timeline',
    question: (t) => `What target delivery date or timeframe do you mean by "${t}"?`,
    explanation: 'Vague timeline detected — urgency is not a deadline.',
    priority: 'high',
    impactArea: 'Schedule',
  },
  {
    term: 'soon',
    kind: 'timeline',
    question: (t) => `What specific date or week do you mean by "${t}"?`,
    explanation: 'Vague timeline detected — no calendar milestone given.',
    priority: 'high',
    impactArea: 'Schedule',
  },
  {
    term: 'urgent',
    kind: 'timeline',
    question: () => 'What is the hard deadline driving this urgency?',
    explanation: 'Vague urgency marker — requires a confirmed target date.',
    priority: 'high',
    impactArea: 'Schedule',
  },
  {
    term: 'urgently',
    kind: 'timeline',
    question: () => 'What is the hard deadline driving this urgency?',
    explanation: 'Vague urgency marker — requires a confirmed target date.',
    priority: 'high',
    impactArea: 'Schedule',
  },
  {
    term: 'right away',
    kind: 'timeline',
    question: () => 'When specifically should kickoff and final launch happen?',
    explanation: 'Vague timeline detected — needs concrete start and end dates.',
    priority: 'high',
    impactArea: 'Schedule',
  },
  {
    term: 'fast',
    kind: 'timeline',
    question: (t) => `Does "${t}" refer to delivery speed or page-load performance?`,
    explanation: 'Ambiguous speed term — could mean timeline or performance target.',
    priority: 'med',
    impactArea: 'Schedule',
  },

  // Style / quality / scope vagueness
  {
    term: 'modern',
    kind: 'style',
    question: (t) => `Can you share 2–3 examples of what a "${t}" look means to you?`,
    explanation: 'Subjective style term — needs visual references.',
    priority: 'med',
    impactArea: 'Scope',
  },
  {
    term: 'simple',
    kind: 'style',
    question: (t) => `Which features are essential so we keep it "${t}" without cutting what matters?`,
    explanation: 'Subjective scope term — can hide page count or feature expectations.',
    priority: 'med',
    impactArea: 'Scope',
  },
  {
    term: 'clean',
    kind: 'style',
    question: (t) => `Can you share brand or layout examples showing the "${t}" style you prefer?`,
    explanation: 'Subjective design term — requires reference examples.',
    priority: 'low',
    impactArea: 'Scope',
  },
  {
    term: 'minimal',
    kind: 'style',
    question: (t) => `What should be left out versus included in a "${t}" design?`,
    explanation: 'Subjective visual term — needs concrete references.',
    priority: 'low',
    impactArea: 'Scope',
  },
  {
    term: 'sleek',
    kind: 'style',
    question: (t) => `Can you share reference sites that feel "${t}" to your team?`,
    explanation: 'Subjective aesthetic term — needs visual direction.',
    priority: 'low',
    impactArea: 'Scope',
  },
  {
    term: 'professional',
    kind: 'style',
    question: (t) => `What tone, colors, or reference websites feel "${t}" for your audience?`,
    explanation: 'Subjective style term — different stakeholders define it differently.',
    priority: 'med',
    impactArea: 'Scope',
  },
  {
    term: 'nice',
    kind: 'style',
    question: (t) => `Can you share concrete examples of what looks "${t}" to you?`,
    explanation: 'Non-measurable adjective — clarify visual expectations.',
    priority: 'low',
    impactArea: 'Scope',
  },
  {
    term: 'cool',
    kind: 'style',
    question: (t) => `What design references capture the "${t}" feel you want?`,
    explanation: 'Non-measurable style adjective — clarify with examples.',
    priority: 'low',
    impactArea: 'Scope',
  },
  {
    term: 'user-friendly',
    kind: 'style',
    question: () => 'Which key user tasks must be easiest to complete on desktop and mobile?',
    explanation: 'Broad usability goal — define measurable flows or target devices.',
    priority: 'med',
    impactArea: 'Scope',
  },
  {
    term: 'easy to use',
    kind: 'style',
    question: () => 'Who are the primary users, and which actions should take the fewest clicks?',
    explanation: 'Broad usability phrase — needs specific user flow criteria.',
    priority: 'med',
    impactArea: 'Scope',
  },
  {
    term: 'scalable',
    kind: 'style',
    question: () => 'What expected user count or future growth should the architecture support?',
    explanation: 'Undefined non-functional requirement — quantify expected traffic/data.',
    priority: 'med',
    impactArea: 'Delivery',
  },
  {
    term: 'affordable',
    kind: 'style',
    question: () => 'What specific budget range do you consider affordable for this project?',
    explanation: 'Relative cost term — needs a stated numeric budget range.',
    priority: 'high',
    impactArea: 'Budget',
  },
  {
    term: 'budget-friendly',
    kind: 'style',
    question: () => 'What is your target budget range or cap for v1?',
    explanation: 'Relative cost term — needs a numeric budget range.',
    priority: 'high',
    impactArea: 'Budget',
  },
  {
    term: 'basic',
    kind: 'style',
    question: (t) => `Can you list the exact pages/features expected inside a "${t}" version?`,
    explanation: 'Subjective scope term — needs explicit deliverable boundaries.',
    priority: 'med',
    impactArea: 'Scope',
  },
  {
    term: 'standard',
    kind: 'style',
    question: () => 'Which exact features do you expect to be included as standard?',
    explanation: 'Unbounded expectation — spell out specific deliverables.',
    priority: 'med',
    impactArea: 'Scope',
  },
  {
    term: 'flexible',
    kind: 'style',
    question: () => 'Which areas need to be editable or flexible after launch?',
    explanation: 'Ambiguous requirement — clarify whether CMS or admin controls are needed.',
    priority: 'med',
    impactArea: 'Scope',
  },
  {
    term: 'seamless',
    kind: 'style',
    question: () => 'Which specific systems or user flows need to connect seamlessly?',
    explanation: 'Subjective quality phrase — identify concrete integration points.',
    priority: 'low',
    impactArea: 'Delivery',
  },
  {
    term: 'mobile-friendly',
    kind: 'style',
    question: () => 'Do you expect responsive mobile web only, or dedicated mobile layouts/apps?',
    explanation: 'Check target devices and breakpoints before committing.',
    priority: 'low',
    impactArea: 'Delivery',
  },
];

export const PHRASE_RULES: PhraseRule[] = [
  // Core deliverables (order longer/more specific patterns before shorter ones!)
  {
    pattern: '\\bwebsite for (?:our|my|the|a) [a-z][a-z\\s]{1,24}?\\b(?=\\s+(?:with|that|and|by|in|quickly|soon|asap|for)\\b|[.,;!\n]|$)',
    label: (m) => `Deliverable: ${m[0].trim()}`,
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit core deliverable stated in client request.',
  },
  {
    pattern: '\\blanding page(?: for [a-z][a-z\\s]{1,20})?\\b',
    label: (m) => `Deliverable: ${m[0].trim()}`,
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit landing page deliverable requested.',
  },
  {
    pattern: '\\bmenu page\\b',
    label: () => 'Menu page',
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit page deliverable requested.',
  },
  {
    pattern: '\\b(?:e-?commerce|online) store\\b',
    label: (m) => `Deliverable: ${m[0].trim()}`,
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit store deliverable stated.',
  },
  {
    pattern: '\\b(?:mobile|ios|android|web) app(?:lication)?\\b',
    label: (m) => `Deliverable: ${m[0].trim()}`,
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit application deliverable stated.',
  },
  {
    pattern: '\\b(?:event|student|client|member|booking) portal\\b',
    label: (m) => `Deliverable: ${m[0].trim()}`,
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit portal deliverable stated.',
  },
  {
    pattern: '\\b(?:portfolio|brochure|blog) (?:site|website)\\b',
    label: (m) => `Deliverable: ${m[0].trim()}`,
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit website type requested.',
  },
  {
    pattern: '\\b(?:admin )?dashboard\\b',
    label: (m) => `Deliverable: ${m[0].trim()}`,
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit dashboard deliverable stated.',
  },
  {
    pattern: '\\b(?:about|pricing|faq|schedule|speakers|gallery|home|services) page\\b',
    label: (m) => {
      const s = m[0].trim();
      return s.charAt(0).toUpperCase() + s.slice(1);
    },
    category: 'deliverable',
    priority: 'med',
    impactArea: 'Scope',
    explanation: 'Specific page explicitly named in message.',
  },
  {
    pattern: '\\bwebsite redesign\\b|\\bredesign (?:our|my|the) website\\b',
    label: () => 'Website redesign',
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit redesign deliverable stated.',
  },
  {
    pattern: '\\bwebsite\\b',
    label: () => 'Website deliverable',
    category: 'deliverable',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Core website deliverable stated.',
  },
  {
    pattern: '\\blogo(?: design)?\\b',
    label: () => 'Logo design',
    category: 'deliverable',
    priority: 'med',
    impactArea: 'Scope',
    explanation: 'Explicit branding deliverable requested.',
  },

  // Specific features
  {
    pattern: '\\bsee (?:our|the) menu\\b|\\bmenu display\\b|\\bview (?:our|the) menu\\b',
    label: () => 'Menu viewing feature',
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Customers need to view the menu.',
  },
  {
    pattern: '\\bcontact form\\b',
    label: () => 'Contact form',
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit contact form feature stated.',
  },
  {
    pattern: '\\bcontact us\\b|\\bcontact section\\b|\\bcontact page\\b',
    label: () => 'Contact option for visitors',
    category: 'contact',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Visitors should be able to reach out (confirm exact method).',
  },
  {
    pattern: '\\bonline payments?\\b|\\bpayment gateway\\b|\\bcheckout\\b|\\bstripe\\b|\\brazorpay\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Payment functionality mentioned in request.',
  },
  {
    pattern: '\\bregistration form\\b|\\bevent registration\\b|\\bsign[- ]?up form\\b',
    label: (m) => {
      const s = m[0].trim();
      return s.charAt(0).toUpperCase() + s.slice(1);
    },
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit registration flow requested.',
  },
  {
    pattern: '\\buser (?:login|accounts?|authentication)\\b|\\blogin(?: page| system)?\\b|\\bsign[- ]?in\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Account/authentication feature mentioned.',
  },
  {
    pattern: '\\b(?:table |online )?(?:booking|reservation)(?:s| system| form)?\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Booking capability stated.',
  },
  {
    pattern: '\\b(?:shopping )?cart\\b',
    label: () => 'Shopping cart',
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Cart feature stated.',
  },
  {
    pattern: '\\bproduct (?:search|filters?|catalog|pages?)\\b|\\bsearch(?: bar)?\\b|\\bfilters?\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'med',
    impactArea: 'Scope',
    explanation: 'Discovery/search feature explicitly named.',
  },
  {
    pattern: '\\bnewsletter(?: signup| form)?\\b',
    label: () => 'Newsletter signup',
    category: 'feature',
    priority: 'med',
    impactArea: 'Scope',
    explanation: 'Newsletter capture feature stated.',
  },
  {
    pattern: '\\bphoto gallery\\b|\\bgallery\\b',
    label: () => 'Photo gallery',
    category: 'feature',
    priority: 'med',
    impactArea: 'Scope',
    explanation: 'Gallery feature requested.',
  },
  {
    pattern: '\\b(?:google )?maps?(?: embed)?\\b|\\blocation map\\b',
    label: () => 'Location map',
    category: 'feature',
    priority: 'low',
    impactArea: 'Scope',
    explanation: 'Map/directions feature stated.',
  },
  {
    pattern: '\\b(?:customer )?(?:reviews?|testimonials?)\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'low',
    impactArea: 'Scope',
    explanation: 'Social proof section mentioned.',
  },
  {
    pattern: '\\b(?:live )?chat(?: widget|bot)?\\b|\\bwhatsapp (?:button|chat|link)\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'med',
    impactArea: 'Scope',
    explanation: 'Direct messaging feature mentioned.',
  },
  {
    pattern: '\\bqr (?:code|pass(?:es)?|tickets?)\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'QR ticket/pass feature stated.',
  },
  {
    pattern: '\\b(?:email|sms|push) notifications?\\b|\\bconfirmation emails?\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'med',
    impactArea: 'Scope',
    explanation: 'Notification capability stated.',
  },
  {
    pattern: '\\bdark mode\\b',
    label: () => 'Dark mode theme',
    category: 'feature',
    priority: 'low',
    impactArea: 'Scope',
    explanation: 'Explicit theme preference stated.',
  },
  {
    pattern: '\\bmulti-?lingual\\b|\\btwo languages\\b|\\b(?:spanish|french|hindi|telugu) translation\\b',
    label: (m) => `Feature: ${m[0].trim()}`,
    category: 'feature',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Multi-language support requested.',
  },
  {
    pattern: '\\bseo\\b|\\banalytics\\b|\\bcms\\b',
    label: (m) => `Requirement: ${m[0].toUpperCase()}`,
    category: 'feature',
    priority: 'med',
    impactArea: 'Delivery',
    explanation: 'Explicit technical capability named.',
  },

  // Responsibilities / Content ownership
  {
    pattern: "\\b(?:we['’]ll|we will|i['’]ll|i will|client will)\\s+(?:send|provide|supply|share)\\s+(?:the\\s+|our\\s+|all\\s+)?(?:photos|images|pictures|logo|branding|brand assets|copy|text|content|menu items|menu pdf|data|videos)\\b",
    label: (m) => `Client provides: ${m[0].replace(/^(?:we['’]ll|we will|i['’]ll|i will|client will)\s+(?:send|provide|supply|share)\s+/i, '').trim()}`,
    category: 'responsibility',
    priority: 'med',
    impactArea: 'Content',
    explanation: 'Explicit asset or content ownership assigned to the client.',
  },
  {
    pattern: '\\b(?:we already have|we have)\\s+(?:a\\s+|the\\s+|our\\s+)?(?:logo|brand guidelines|photos|images|copy|text|content|domain|hosting)\\b',
    label: (m) => `Existing asset: ${m[0].replace(/^(?:we already have|we have)\s+/i, '').trim()}`,
    category: 'responsibility',
    priority: 'low',
    impactArea: 'Content',
    explanation: 'Client indicates asset already exists.',
  },
  {
    pattern: '\\bplease (?:write|draft|create)\\s+(?:the\\s+)?(?:copy|text|content|descriptions)\\b',
    label: () => 'Team to write copy/content',
    category: 'responsibility',
    priority: 'med',
    impactArea: 'Content',
    explanation: 'Copywriting responsibility assigned to the delivery team.',
  },

  // Explicit quantities, budgets, dates
  {
    pattern: '\\b\\d{1,2}\\s+(?:pages?|screens?|sections?|views?)\\b',
    label: (m) => `Page/screen count: ${m[0].trim()}`,
    category: 'scope',
    priority: 'high',
    impactArea: 'Scope',
    explanation: 'Explicit numeric scope count stated.',
  },
  {
    pattern: '(?:\\$|₹|€|£)\\s?[\\d,]+(?:\\.\\d{2})?(?:\\s?[kK])?(?:\\s*[-–to]+\\s*(?:\\$|₹|€|£)?\\s?[\\d,]+(?:\\s?[kK])?)?',
    label: (m) => `Budget stated: ${m[0].trim()}`,
    category: 'budget',
    priority: 'high',
    impactArea: 'Budget',
    explanation: 'Explicit numeric budget figure stated.',
  },
  {
    pattern: '\\b(?:budget|cap|max(?:imum)? spend)\\s+(?:is|of|:|around|under|up to)\\s+(?:\\$|₹|€|£)?\\s?[\\d,]+(?:\\s?[kK]|\\s?(?:usd|inr|rupees|dollars))?\\b',
    label: (m) => `Budget constraint: ${m[0].trim()}`,
    category: 'budget',
    priority: 'high',
    impactArea: 'Budget',
    explanation: 'Explicit budget constraint stated.',
  },
  {
    pattern: '\\b(?:by|before|on|launch(?:ing)? on|due)\\s+(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?)\\b',
    label: (m) => `Target date: ${m[0].trim()}`,
    category: 'timeline',
    priority: 'high',
    impactArea: 'Schedule',
    explanation: 'Explicit calendar date stated.',
  },
  {
    pattern: '\\b(?:in|within)\\s+\\d{1,2}\\s+(?:days?|weeks?|months?)\\b',
    label: (m) => `Timeframe: ${m[0].trim()}`,
    category: 'timeline',
    priority: 'high',
    impactArea: 'Schedule',
    explanation: 'Explicit relative timeframe stated.',
  },
  {
    pattern: '\\b(?:approved? by|approval from|final sign[- ]?off by)\\s+[A-Z][a-z]+(?:\\s+[A-Z][a-z]+)?\\b',
    label: (m) => `Approval owner: ${m[0].trim()}`,
    category: 'approval',
    priority: 'med',
    impactArea: 'Approval',
    explanation: 'Explicit approval stakeholder named.',
  },
  {
    pattern: '\\b\\d\\s+rounds? of revisions?\\b|\\b\\d\\s+revisions?\\b',
    label: (m) => `Revision limit: ${m[0].trim()}`,
    category: 'completion',
    priority: 'med',
    impactArea: 'Delivery',
    explanation: 'Explicit revision allowance stated.',
  },
];

export const GREETING_OR_SIGNOFF_RE =
  /^(?:hi(?: team| there| all)?|hello(?: team| there| all)?|hey(?: team| there)?|dear\s+\w+|good\s+(?:morning|afternoon|evening)|thanks(?: a lot| so much)?|thank you|best(?: regards)?|regards|cheers|warm regards|sincerely|maya|alex|sam|rohan|ananya|team)[,!.:\s]*$/i;

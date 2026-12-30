import type { SampleRequest } from './types.ts';

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'maya-bakery',
    label: 'Maya’s Bakery',
    tag: 'Video demo',
    description: 'Includes vague style, negation safeguard, and ASAP timeline.',
    text: `Hi team,

We need a modern website for our bakery with a menu page and a contact form. We also do not need online payments right now. Please launch ASAP!

Thanks,
Maya`,
  },
  {
    id: 'pdf-bakery',
    label: 'Bakery (PDF Worked Example)',
    tag: 'Spec example',
    description: 'From Round 1 submission Section 16 — includes client photo ownership.',
    text: `Hi, we need a modern website for our bakery quickly. Customers should be able to see our menu and contact us. We’ll send the photos.`,
  },
  {
    id: 'event-portal',
    label: 'Campus Event Portal',
    tag: 'Mixed scope',
    description: 'Explicit date, budget, QR passes, and copy ambiguity.',
    text: `Hello team,

We are building a student event portal with 5 pages: home page, schedule page, speakers page, registration form, and QR passes. Budget is under $1,500 and launch is by March 20. We do not need online payments since registration is free. Make it clean and user-friendly. We will send the logo and photos.

Thanks,
Ananya`,
  },
  {
    id: 'repeated-stress',
    label: 'Repeated Phrase Check',
    tag: 'Offset test',
    description: 'Verifies exact UTF-16 offset locking when phrases appear twice.',
    text: `We need a contact form on the landing page. Later we might also add a contact form inside the partner portal, not required for v1. Keep it simple and share a draft soon.`,
  },
];

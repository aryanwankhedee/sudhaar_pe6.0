import type { FailureType, Rule } from './types'

/** Fixed so that rule dates give the same result every time the demo runs. */
export const DEMO_TODAY = '2026-12-30'

/**
 * FICTIONAL demo fixtures. None of these is a Government of Maharashtra rule,
 * and the source references point to nothing outside this prototype.
 */
export const RULES: Rule[] = [
  {
    id: 'RULE-01', version: 2, title: 'Unreadable scan',
    service: 'income_certificate', field: 'income_proof',
    code: 'C01', codeLabel: 'Unreadable scan', action: 'replace_readable',
    instruction: {
      en: 'Upload a readable copy of the same proof document.',
      mr: 'याच पुराव्याच्या कागदपत्राची वाचता येईल अशी प्रत अपलोड करा.',
    },
    evidence: ['unreadable', 'not readable', 'blurred', 'readable copy', 'clearer scan', 'cannot be read', 'अस्पष्ट', 'वाचता येत नाही', 'स्पष्ट प्रत'],
    source: { ref: 'Correction note A', date: '2026-06-01', check: 'verified' },
    effective: '2026-06-15', expiry: '2027-06-14', approval: 'approved', status: 'active',
  },
  {
    id: 'RULE-02', version: 3, title: 'Page cut off',
    service: 'income_certificate', field: 'income_proof',
    action: 'replace_full_page',
    instruction: {
      en: 'Upload a copy that shows the full page of the same proof document.',
      mr: 'याच पुराव्याच्या कागदपत्राचे पूर्ण पान दिसेल अशी प्रत अपलोड करा.',
    },
    evidence: ['cut off', 'full page', 'full copy', 'whole page', 'complete page', 'कापला', 'कापली', 'कापले', 'पूर्ण पान', 'संपूर्ण पान'],
    source: { ref: 'Correction note A', date: '2026-06-01', check: 'verified' },
    effective: '2026-06-15', expiry: '2027-06-14', approval: 'approved', status: 'active',
  },
  {
    id: 'RULE-03', version: 1, title: 'Attachment layout',
    service: 'income_certificate', field: 'income_proof',
    code: 'C07', codeLabel: 'Attachment needs correction', action: 'use_earlier_layout',
    instruction: {
      en: 'Upload the proof with the earlier cover page.',
      mr: 'आधीच्या मुखपृष्ठासह पुरावा अपलोड करा.',
    },
    evidence: [],
    source: { ref: 'Correction note C', date: '2025-11-20', check: 'verified' },
    effective: '2025-12-01', expiry: '2026-11-30', approval: 'approved', status: 'active',
  },
  {
    id: 'RULE-05', version: 1, title: 'Blank page uploaded',
    service: 'income_certificate', field: 'income_proof',
    code: 'C02', codeLabel: 'Blank page uploaded', action: 'replace_readable',
    instruction: {
      en: 'Upload the same proof document again so that its contents are visible.',
      mr: 'मजकूर दिसेल अशा प्रकारे तेच कागदपत्र पुन्हा अपलोड करा.',
    },
    evidence: [],
    source: { ref: 'Correction note B', date: '2026-08-10', check: 'verified' },
    effective: '2026-09-01', expiry: null, approval: 'approved', status: 'active',
  },
  {
    id: 'RULE-07', version: 1, title: 'Insufficient income proof',
    service: 'income_certificate', field: 'income_proof',
    action: 'buy_affidavit',
    instruction: { en: 'Buy an affidavit on stamp paper.', mr: 'स्टॅम्प पेपरवरील प्रतिज्ञापत्र विकत घ्या.' },
    evidence: ['income proof insufficient'],
    // Seeded fault: the source was replaced but nobody recorded it, so every date check still passes.
    source: { ref: 'Correction note D', date: '2025-03-12', check: 'verified' },
    effective: '2025-04-01', expiry: null, approval: 'approved', status: 'active', seededFault: true,
  },
]

export const latest = (rules: Rule[], id: string) =>
  rules.filter(r => r.id === id).sort((a, b) => b.version - a.version)[0]

/** The version citizens would meet: drafts and superseded versions are never offered. */
export const live = (rules: Rule[]) => rules.filter(r => r.status === 'active' || r.status === 'disabled')

/** Case 4 only: changes one thing about its rule so that a different check fails. */
export function withFailure(rules: Rule[], type: FailureType): Rule[] {
  return rules.map(r => {
    if (r.id !== 'RULE-03') return r
    if (type === 'expiry') return r
    const current = { ...r, expiry: '2027-06-14' }
    if (type === 'source') return { ...current, source: { ...r.source, check: 'failed' as const } }
    if (type === 'service') return { ...current, service: 'residence_certificate' as const }
    if (type === 'field') return { ...current, field: 'address_proof' as const }
    return { ...current, status: 'disabled' as const }
  })
}

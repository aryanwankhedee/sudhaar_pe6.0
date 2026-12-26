import type { Application, CaseId, L, OfficerText } from './types'

/** Fictional cases. No name, number, amount or document here belongs to a real person. */

const PROOF: L = { en: 'Income proof', mr: 'उत्पन्नाचा पुरावा' }
const UNCLEAR: OfficerText = {
  text: 'Income proof insufficient.',
  reading: { en: 'Income proof insufficient.', mr: 'उत्पन्नाचा पुरावा अपुरा आहे.' },
}
const REPLY: OfficerText = {
  text: 'The bottom of the page is cut off. Upload a full copy of the same page.',
  reading: { en: '', mr: 'पानाचा खालचा भाग कापला गेला आहे. त्याच पानाची पूर्ण प्रत अपलोड करा.' },
}

const make = (id: CaseId, ref: string, remark: OfficerText, scriptedReply = REPLY): Application => ({
  id, ref, remark, scriptedReply,
  service: 'income_certificate', field: 'income_proof', proofType: PROOF,
  returnedOn: '28 Dec 2026',
  stage: 'returned', viewed: false, draft: {}, earlier: [], usualRoute: false,
  timeline: [
    { at: '28 Dec, 11:20', by: 'officer', text: { en: 'Returned for correction with a remark', mr: 'शेऱ्यासह दुरुस्तीसाठी परत आला' } },
  ],
})

export const CASES = (): Record<CaseId, Application> => ({
  unclear: make('unclear', 'IC-103', UNCLEAR),
  code: make('code', 'IC-101', {
    code: 'C01', text: 'C01: Unreadable scan',
    reading: { en: '', mr: 'स्कॅन वाचता येत नाही.' },
  }),
  clear: make('clear', 'IC-102', {
    text: 'Bottom edge cut off. Send the full page.',
    reading: { en: '', mr: 'खालची कडा कापली आहे. पूर्ण पान पाठवा.' },
  }),
  expired: make('expired', 'IC-104', {
    code: 'C07', text: 'C07: Attachment needs correction',
    reading: { en: '', mr: 'जोडलेल्या कागदपत्रात दुरुस्ती हवी आहे.' },
  }, {
    text: 'The scan is blurred. Upload a readable copy.',
    reading: { en: '', mr: 'स्कॅन अस्पष्ट आहे. वाचता येईल अशी प्रत अपलोड करा.' },
  }),
  seeded: make('seeded', 'IC-105', UNCLEAR),
  assist: make('assist', 'IC-206', UNCLEAR),
  assistSeeded: make('assistSeeded', 'IC-207', UNCLEAR),
})

export const isSeeded = (id: CaseId) => id === 'seeded' || id === 'assistSeeded'

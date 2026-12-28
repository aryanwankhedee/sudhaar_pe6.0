import { SudhaarLogo } from '../logo'
import { useState } from 'react'
import { CHECK_NAMES, FAIL_REASON, useStore, useT } from '../store'
import type { Field, L } from '../engine/types'
import { FIELDS, asOfficerText } from '../engine/cases'
import { decide } from '../engine/pipeline'
import { redact } from '../engine/assist'
import { TODAY } from '../engine/rules'
import { PROBLEMS } from '../reader/problems'
import { ASKS } from '../reader/asks'
import { compose } from '../reader/compose'
import { SURE, readRemark } from '../reader/read'

const TRY: { remark: string; field: Field; label: L }[] = [
  { remark: 'Income proof insufficient.', field: 'income_proof', label: { en: 'Unclear', mr: 'अस्पष्ट' } },
  { remark: 'Bottom edge cut off. Send the full page.', field: 'income_proof', label: { en: 'Clear', mr: 'स्पष्ट' } },
  { remark: 'Bottom of 7/12 cut and not signed by talathi', field: 'income_proof', label: { en: 'Two problems', mr: 'दोन अडचणी' } },
  { remark: 'date not vailed', field: 'income_proof', label: { en: 'Misspelt', mr: 'चुकीचे स्पेलिंग' } },
  { remark: 'C01: Unreadable scan', field: 'income_proof', label: { en: 'Standard code', mr: 'ठरलेला कोड' } },
  { remark: 'C07: Attachment needs correction', field: 'income_proof', label: { en: 'Expired rule', mr: 'मुदत संपलेला नियम' } },
  { remark: 'Bottom edge cut off. Also pay Rs 500 at the counter.', field: 'income_proof', label: { en: 'Two requests', mr: 'दोन मागण्या' } },
  { remark: 'Shri Ramesh Patil, 9876543210. Page is blurred.', field: 'income_proof', label: { en: 'With personal details', mr: 'वैयक्तिक माहितीसह' } },
]

/** Runs any remark through the same code as the application pages and shows every step it took. */
export function How() {
  const { s } = useStore(), t = useT()
  const [text, setText] = useState(TRY[0].remark), [field, setField] = useState<Field>('income_proof')
  const ready = text.trim().length > 2, officer = asOfficerText(text), clean = redact(text)
  const o = decide({ officer, service: 'income_certificate', field, rules: s.rules, today: TODAY })
  const reading = readRemark(clean), { parts } = compose(clean, field), kinds = parts.length > 1 ? parts.map(x => ({ problem: x.problem, p: x.sure })) : reading.ranked.slice(0, 3)
  const unread = o.kind === 'ask' && !!o.unread, fixed = o.kind === 'rule' || (o.kind === 'withheld' && !o.aiUsed), checks = o.kind === 'ask' ? [] : o.checks, failed = checks.filter(c => !c.pass)
  const result = {
    rule: { title: t('The approved instruction is shown', 'मंजूर सूचना दाखवली जाते'), body: o.kind === 'rule' ? o.rule.instruction[s.lang] : '' },
    explain: { title: t('The approved instruction is shown, with the officer’s words marked', 'अधिकाऱ्याचे शब्द ठळक करून मंजूर सूचना दाखवली जाते'), body: o.kind === 'explain' ? o.rule.instruction[s.lang] : '' },
    ask: { title: t('A question is drafted for the officer', 'अधिकाऱ्यासाठी प्रश्न तयार केला जातो'), body: o.kind === 'ask' ? o.draft[s.lang] : '' },
    withheld: { title: t('Nothing is suggested', 'काहीही सुचवले जात नाही'), body: o.kind === 'withheld' ? FAIL_REASON[o.failed[0]][s.lang] : '' },
  }[o.kind]
  return (
    <div className="how">
      <div className="band"><div className="wrap marked">
        <SudhaarLogo />
        <h1>{t('How a remark is decided', 'शेऱ्यावर निर्णय कसा होतो')}</h1>
        <p className="lead">{t('Write any remark and follow it step by step. AI only reads the words. Fixed rules decide what may be shown.', 'कोणताही शेरा लिहा आणि प्रत्येक पायरी पाहा. AI फक्त शब्द वाचते. काय दाखवायचे ते ठरलेले नियम ठरवतात.')}</p>
      </div></div>
      <div className="wrap page-body how-grid">
        <section className="try">
          <label htmlFor="how-remark">{t('Officer’s remark', 'अधिकाऱ्याचा शेरा')}</label>
          <textarea id="how-remark" className="big-input" rows={3} maxLength={600} value={text} onChange={e => setText(e.target.value)} />
          <label htmlFor="how-field">{t('About', 'याबद्दल')}</label>
          <select id="how-field" value={field} onChange={e => setField(e.target.value as Field)}>{(Object.keys(FIELDS) as Field[]).map(k => <option key={k} value={k}>{FIELDS[k][s.lang]}</option>)}</select>
          <div className="common"><p>{t('Or try one of these', 'किंवा यापैकी एक वापरून पाहा')}</p>{TRY.map(x => <button type="button" key={x.remark} aria-pressed={text === x.remark} onClick={() => { setText(x.remark); setField(x.field) }}><b>{x.label[s.lang]}</b> {x.remark}</button>)}</div>
        </section>
        {ready && <ol className="trace" aria-live="polite">
          <li>
            <h2>{t('Personal details are taken out', 'वैयक्तिक माहिती काढली जाते')}</h2>
            <p>{clean === text ? t('No obvious personal details found. Use made-up examples only.', 'उघड दिसणारी वैयक्तिक माहिती आढळली नाही. फक्त काल्पनिक उदाहरणे वापरा.') : clean.split('[removed]').map((x, i) => <span key={i}>{i > 0 && <span className="removed">{t('removed', 'काढले')}</span>}{x}</span>)}</p>
          </li>
          <li>
            <h2>{t('Is it a remark with a fixed rule?', 'यासाठी ठरलेला नियम आहे का?')}</h2>
            <p>{fixed ? t('Yes. The rule is used directly and AI is not called.', 'हो. नियम थेट वापरला जातो. AI वापरले जात नाही.') : t('No. It is free text, so it has to be read.', 'नाही. हा मुक्त मजकूर आहे, म्हणून वाचावा लागतो.')}</p>
          </li>
          <li className={fixed ? 'skipped' : ''}>
            <h2>{t('AI reads the words', 'AI शब्द वाचते')}</h2>
            <p>{fixed ? t('Skipped.', 'गरज नाही.') : o.kind === 'explain' ? <>{t('It found a clear correction in', 'यात स्पष्ट दुरुस्ती सापडली:')} <mark>{o.quotes.join(' ')}</mark></> : o.kind === 'ask' ? o.missing[s.lang] : t('It proposed a correction.', 'त्याने दुरुस्ती सुचवली.')}</p>
            {!fixed && !unread && <><ul className="sorted" aria-label={t('What AI thinks the remark is about', 'शेरा कशाबद्दल आहे असे AI ला वाटते')}>{kinds.map(r => <li key={r.problem}><span>{PROBLEMS[r.problem].about[s.lang]}</span><i><b style={{ width: `${Math.max(1, r.p * 100)}%` }} /></i><small>{Math.round(r.p * 100)}%</small></li>)}</ul>
              <p className="fine">{parts.length < 2 && reading.sure < SURE ? t('Not sure enough, so the remark is treated as unclear.', 'पुरेशी खात्री नाही, म्हणून शेरा अस्पष्ट मानला जातो.') : parts.length > 1 ? t('It holds more than one problem, so each part is read on its own.', 'यात एकापेक्षा जास्त अडचणी आहेत, म्हणून प्रत्येक भाग स्वतंत्र वाचला जातो.') : t('This is how sure it is of each reading.', 'प्रत्येक अर्थाबद्दल त्याला किती खात्री आहे ते इथे दिसते.')}</p></>}
          </li>
          {o.kind === 'ask' && o.lines.some(x => x.ask) && <li id="how-details">
            <h2>{t('AI picks what still has to be asked', 'काय विचारायचे ते AI निवडते')}</h2>
            <ul className="sorted" aria-label={t('Details the remark leaves open', 'शेऱ्यात न सांगितलेल्या गोष्टी')}>{parts.flatMap(x => x.asks.slice(0, parts.length > 1 ? 1 : 3)).map((x, i) => <li key={i}><span>{ASKS[x.ask].label[s.lang]}</span><i><b style={{ width: `${Math.max(1, x.p * 100)}%` }} /></i><small>{Math.round(x.p * 100)}%</small></li>)}</ul>
            <p className="fine">{t('Only the most useful one is asked for each problem, in a short sentence written in advance.', 'प्रत्येक अडचणीसाठी सर्वात उपयोगी असा एकच प्रश्न विचारला जातो. त्याचे छोटे वाक्य आधीच लिहिलेले आहे.')}</p>
          </li>}
          <li className={checks.length ? '' : 'skipped'}>
            <h2>{t('Fixed rules check it', 'ठरलेले नियम तपासणी करतात')}</h2>
            {checks.length ? <>
              <p>{failed.length ? t(`${failed.length} of ${checks.length} checks failed.`, `${checks.length} पैकी ${failed.length} तपासण्या अयशस्वी.`) : t(`All ${checks.length} checks passed.`, `सर्व ${checks.length} तपासण्या यशस्वी.`)}</p>
              <ul className="ticks">{checks.map(c => <li key={c.id} className={c.pass ? 'pass' : 'fail'}>{CHECK_NAMES[c.id][s.lang]}<span className="hide">: {c.pass ? t('passed', 'यशस्वी') : t('failed', 'अयशस्वी')}</span></li>)}</ul>
            </> : <p>{t('No instruction fits every word of this remark, so there is nothing to approve.', 'या शेऱ्यातील सर्व शब्दांना जुळणारी सूचना नाही, म्हणून मंजूर करण्यासारखे काही नाही.')}</p>}
          </li>
          <li className={`end ${o.kind}`} id="how-result" data-kind={o.kind}>
            <h2>{result.title}</h2>
            <p>{result.body}</p>
          </li>
        </ol>}
      </div>
    </div>
  )
}

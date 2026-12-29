import { Helped, SudhaarLogo } from './logo'
import { useEffect, useRef, useState } from 'react'
import type { Application, CaseId, CheckId, Direct, L, Lang, Outcome } from './engine/types'
import { deskName, directOf, isDocument, isExample } from './engine/cases'
import { decide } from './engine/pipeline'
import { TODAY } from './engine/rules'
import { FAIL_REASON, canAskAgain, confirming, correctionFor, isReported, outcomeFor, useStore, useT, type State } from './store'
import { AiCard, Btn, Origin, Checklist, Checks, Decision, LangSwitch, ModelInput, Notice, Officer, fmt, ReadIn, ReportButton, ReportReceipt, RuleCard, usePart, useRead } from './ui'
import { HOW_TO, LOOKS_FINE, PROBLEMS } from './reader/problems'
import { withFindings } from './reader/compose'
import { Confetti, Fly, PagePicture } from './art'
import { GoodAndBad, PhotoCheck } from './PhotoCheck'

/** Where the shared pieces send the applicant next. Online uses pages; assisted uses its own steps. */
export interface Nav { ask: () => void; correct: () => void; usual: () => void }

/** The drafted question. A reported seeded case falls back to the ordinary, guarded assistant. */
export function draftFor(s: State, id: CaseId): L | null {
  const o = outcomeFor(s, id, 'remark')
  if (o.kind === 'ask') return withFindings(o.lines, o.steps, s.cases[id].found, s.cases[id].seems === 'fine').draft
  const c = s.cases[id]
  if (id !== 'seeded' && id !== 'assistSeeded') return null
  const plain = decide({ officer: c.remark, service: c.service, field: c.field, rules: s.rules.filter(r => r.id !== 'RULE-07'), today: TODAY })
  return plain.kind === 'ask' ? plain.draft : null
}

/** What an unclear remark is about, what it leaves open, and what the applicant can check before asking. */
function Reading({ id, o, inline }: { id: CaseId; o: Extract<Outcome, { kind: 'ask' }>; inline?: boolean }) {
  const { s, do: go } = useStore(), t = useT(), c = s.cases[id], p = PROBLEMS[o.problem], known = o.aiUsed && o.problem !== 'vague' && o.problems.length < 2
  return (
    <>
      <AiCard title={o.unread ? t('What the remark says', 'शेऱ्यात काय आहे') : t('What the remark means', 'शेऱ्याचा अर्थ')}>
        {known && <p className="about">{t(`It is about ${p.about.en}.`, `हा शेरा ${p.about.mr} आहे.`)}</p>}
        <p>{o.missing[s.lang]}</p>
      </AiCard>
      {c.stage === 'returned' && inline && <LookOnce id={id} steps={o.steps} />}
      {c.stage === 'returned' && !inline && o.steps.length > 0 && (
        <section className="look-first">
          <h2>{t('Check your papers first', 'आधी तुमची कागदपत्रे तपासा')}</h2>
          <p>{t('Tick anything you find. Your question is rewritten around it, so the officer can answer in one go.', 'जे आढळेल त्यावर खूण करा. त्यानुसार तुमचा प्रश्न बदलेल, म्हणजे अधिकारी एकदाच नेमके उत्तर देऊ शकतील.')}</p>
          <ol>{o.steps.map((x, i) => (
            <li key={i}>
              <p>{x.look[s.lang]}</p>
              <label className="tick"><input type="checkbox" id={`found-${i}`} checked={!!c.found?.includes(i)} onChange={e => go({ t: 'found', id, step: i, on: e.target.checked })} /><span>{x.found[s.lang]}</span></label>
            </li>
          ))}</ol>
          <div className="draft"><small>{t('Your question so far', 'आतापर्यंतचा प्रश्न')}</small><p id="draft-so-far" lang={s.lang}>{draftFor(s, id)?.[s.lang]}</p></div>
        </section>
      )}
    </>
  )
}

/** One look at the copy, with three neutral answers and none chosen. It only sharpens the question: the officer says what is wrong. */
function LookOnce({ id, steps }: { id: CaseId; steps: Extract<Outcome, { kind: 'ask' }>['steps'] }) {
  const { s, do: go } = useStore(), t = useT(), c = s.cases[id], [first, ...rest] = steps
  if (!first) return null
  const now = c.found?.includes(0) ? 'found' : c.seems
  return (
    <section className="look-once">
      <fieldset>
        <legend>{first.look[s.lang]} <small>{t('Optional', 'ऐच्छिक')}</small></legend>
        {([['found', first.found], ['fine', first.fine ?? LOOKS_FINE], ['unsure', { en: 'I’m not sure.', mr: 'मला खात्री नाही.' }]] as const).map(([k, l]) => <label key={k} className="tick"><input type="radio" name={`seems-${id}`} id={`seems-${k}`} checked={now === k} onChange={() => go({ t: 'seems', id, as: k })} />{l[s.lang]}</label>)}
      </fieldset>
      {rest.length > 0 && <details className="more"><summary>{t('Other things to check', 'आणखी काय तपासता येईल')}</summary>{rest.map((x, n) => (
        <div key={x.look.en}><p>{x.look[s.lang]}</p><label className="tick"><input type="checkbox" id={`found-${n + 1}`} checked={!!c.found?.includes(n + 1)} onChange={e => go({ t: 'found', id, step: n + 1, on: e.target.checked })} />{x.found[s.lang]}</label></div>
      ))}</details>}
    </section>
  )
}

/** How to carry out an approved correction, one step at a time. */
function HowTo({ o }: { o: Extract<Outcome, { kind: 'rule' | 'explain' }> }) {
  const { s } = useStore(), t = useT(), steps = HOW_TO[o.rule.action]
  if (!steps) return null
  return <section className="how-to"><h2>{t('How to do it', 'हे कसे करायचे')}</h2><ol>{steps.map(x => <li key={x.en}>{x[s.lang]}</li>)}</ol></section>
}

const Usual = ({ onClick }: { onClick: () => void }) => {
  const t = useT()
  return <Btn kind="plain" onClick={onClick}>{t('Continue through the usual process', 'नेहमीच्या प्रक्रियेने पुढे जा')}</Btn>
}

export function Guidance({ id, nav, assisted, inline }: { id: CaseId; nav: Nav; assisted?: boolean; /** Shows the question on this page instead of behind a button. */ inline?: boolean }) {
  const { s, do: go } = useStore(), t = useT()
  const c = s.cases[id], o: Outcome = outcomeFor(s, id)
  const officer = c.reply?.text ?? c.remark
  const signature = o.kind + ('rule' in o && o.rule ? o.rule.id + o.rule.version : '') + (o.kind === 'withheld' ? o.failed[0] : '')
  useEffect(() => { go({ t: 'view', id }); go({ t: 'observe', id }) }, [id, signature, go])

  if (isReported(s, id, o)) {
    return (
      <div className="stack">
        <ReportReceipt id={id} />
        <h2>{t('Choose how to go on', 'पुढे कसे जायचे ते निवडा')}</h2>
        <div className="actions"><Btn icon="ask" onClick={nav.ask}>{t('Ask the officer what to correct', 'काय दुरुस्त करायचे ते अधिकाऱ्याला विचारा')}</Btn><Usual onClick={nav.usual} /></div>
      </div>
    )
  }

  const direct = directOf(c)
  if (direct) return <Instructed c={c} direct={direct} nav={nav} />

  const withdrawn = (c.alerted && (o.kind === 'ask' || o.kind === 'withheld')) || (o.kind === 'withheld' && o.failed.includes('status') && id !== 'expired')
  return (
    <div className="stack">
      {withdrawn && (
        <Notice tone={o.kind === 'ask' ? 'green' : 'rose'} title={t('Staff have withdrawn the wrong suggestion', 'कर्मचाऱ्यांनी चुकीची सूचना मागे घेतली आहे')}>
          <p>{t('Do not act on it.', 'त्यानुसार काही करू नका.')} {o.kind === 'ask' && t('The guidance has been corrected, retested and approved. It now helps you ask the officer.', 'मार्गदर्शन दुरुस्त करून, पुन्हा तपासून मंजूर केले आहे. आता ते अधिकाऱ्याला विचारण्यास मदत करते.')}</p>
          {c.reviewRef && <p className="fine">{t('Your review reference', 'तुमचा संदर्भ क्रमांक')}: <b>{c.reviewRef}</b></p>}
        </Notice>
      )}

      {o.kind === 'explain' && o.bypassed ? <Unsafe id={id} o={o} assisted={assisted} nav={nav} /> : (
        <>
          {!(inline && o.kind === 'ask' && !c.reply) && <Decision o={o} reply={!!c.reply} />}
          {o.kind === 'rule' && (
            <>
              <RuleCard rule={o.rule} />
              <HowTo o={o} />
              <p>{t(`This applies to the document attached as “${c.proofType.en}”. Choose a new copy and check it yourself. Nothing is sent until you confirm.`, `ही सूचना “${c.proofType.mr}” म्हणून जोडलेल्या कागदपत्रासाठी आहे. नवीन प्रत निवडा आणि स्वतः तपासा. तुम्ही होकार देईपर्यंत काहीही पाठवले जात नाही.`)}</p>
              <div className="actions"><Btn icon="correct" id="to-correct" onClick={nav.correct}>{t('Correct this document', 'हे कागदपत्र दुरुस्त करा')}</Btn></div>
            </>
          )}
          {o.kind === 'explain' && (
            <>
              <AiCard title={t('What the officer’s words mean', 'अधिकाऱ्याच्या शब्दांचा अर्थ')}>
                <p>{o.explanation[s.lang]}</p>
              </AiCard>
              <RuleCard rule={o.rule} />
              <HowTo o={o} />
              <div className="actions"><Btn icon="correct" id="to-correct" onClick={nav.correct}>{t('Correct this document', 'हे कागदपत्र दुरुस्त करा')}</Btn></div>
            </>
          )}
          {o.kind === 'ask' && (
            <>
              <Reading id={id} o={o} inline={inline && !c.reply} />
              {inline && c.stage === 'returned' ? <Question id={id} nav={nav} once /> : !assisted && <div className="actions"><Btn icon="ask" id="to-ask" onClick={nav.ask}>{t('Review and send the question', 'प्रश्न तपासा आणि पाठवा')}</Btn><Usual onClick={nav.usual} /></div>}
            </>
          )}
          {o.kind === 'withheld' && <Withheld id={id} o={o} nav={nav} />}
          <div className="under">
            <Checklist field={c.field} />
            {o.kind !== 'ask' && <Checks checks={o.checks} open={o.kind === 'withheld'} />}
            <ModelInput remark={officer.text} used={o.aiUsed} />
            {(o.kind === 'rule' || o.kind === 'explain') && <ReportButton id={id} viaOperator={assisted} />}
          </div>
        </>
      )}
    </div>
  )
}

/** The office picked an exact correction, so there is nothing to interpret and no AI is involved. */
function Instructed({ c, direct, nav }: { c: Application; direct: Direct; nav: Nav }) {
  const { s } = useStore(), t = useT(), detail = direct.detail[s.lang]
  const title = direct.own ? {
    document: t('Send the corrected document', 'दुरुस्त केलेले कागदपत्र पाठवा'), entry: t('Correct the entry in the form', 'अर्जातील नोंद दुरुस्त करा'),
    visit: t('Visit the tehsil office once', 'एकदा तहसील कार्यालयात जा'), wait: t('You do not need to do anything now', 'तुम्हाला आता काहीही करायचे नाही'),
  }[direct.kind] : {
    document: t(`Attach this document: ${detail}`, `हे कागदपत्र जोडा: ${detail}`), entry: t(`Correct this entry: ${detail}`, `ही नोंद दुरुस्त करा: ${detail}`),
    visit: t(`Visit the office and bring: ${detail}`, `कार्यालयात या आणि सोबत आणा: ${detail}`), wait: t('You do not need to do anything now', 'तुम्हाला आता काहीही करायचे नाही'),
  }[direct.kind]
  const more = {
    document: t('Choose the file and check it yourself. Nothing is sent until you confirm.', 'फाइल निवडा आणि स्वतः तपासा. तुम्ही होकार देईपर्यंत काहीही पाठवले जात नाही.'),
    entry: t('Write the corrected entry and check it yourself. Nothing is sent until you confirm.', 'दुरुस्त नोंद लिहा आणि स्वतः तपासा. तुम्ही होकार देईपर्यंत काहीही पाठवले जात नाही.'),
    visit: t('Take your application number and this message with you. The office will update the application after your visit.', 'अर्ज क्रमांक आणि हा संदेश सोबत ठेवा. तुम्ही येऊन गेल्यावर कार्यालय अर्जात नोंद करेल.'),
    wait: `${direct.own ? '' : `${detail} `}${t('The application stays with the office. Any change will show here.', 'अर्ज कार्यालयाकडेच आहे. काही बदल झाल्यास इथे दिसेल.')}`,
  }[direct.kind]
  return (
    <div className="stack">
      <section className="rule-card">
        <h2>{t('What the office asked you to do', 'कार्यालयाने काय करायला सांगितले आहे')}</h2>
        <p className="instruction">{title}</p>
        <p>{more}</p>
        <p className="fine">{t(`${direct.own ? 'Written' : 'Chosen'} by the ${deskName(c).en}. AI was not used.`, `${deskName(c).mr} येथून दिलेली सूचना. AI वापरलेले नाही.`)}</p>
      </section>
      <div className="actions">
        {(direct.kind === 'document' || direct.kind === 'entry') && <Btn icon={direct.kind === 'entry' ? 'correct' : 'clip'} id="to-correct" onClick={nav.correct}>{direct.kind === 'entry' ? t('Correct the entry', 'नोंद दुरुस्त करा') : t('Attach the document', 'कागदपत्र जोडा')}</Btn>}
        <Btn icon="ask" kind="plain" onClick={nav.ask}>{t('Ask about this', 'याबद्दल विचारा')}</Btn>
      </div>
    </div>
  )
}

/** Failures that put the rule itself in doubt. Others get a headline that does not blame its date. */
const CURRENCY: CheckId[] = ['approval', 'status', 'effective', 'expiry', 'source']

function Withheld({ id, o, nav }: { id: CaseId; o: Extract<Outcome, { kind: 'withheld' }>; nav: Nav }) {
  const { s } = useStore(), t = useT()
  return (
    <section className="withheld">
      <h2>{!CURRENCY.includes(o.failed[0]) ? t('Sudhaar will not recommend an action here.', 'सुधार इथे कोणतीही दुरुस्ती सुचवणार नाही.') : t('We cannot verify that this instruction is current, so Sudhaar will not recommend this action.', 'ही सूचना सध्या लागू आहे याची खात्री करता येत नाही, म्हणून सुधार तसे करायला सांगणार नाही.')}</h2>
      <p><b>{t('Why:', 'कारण:')}</b> {FAIL_REASON[o.failed[0]][s.lang]}</p>
      <p>{t('The officer’s remark has not changed and your application is still open for correction. We have not suggested anything in its place.', 'अधिकाऱ्याचा शेरा बदललेला नाही आणि तुमचा अर्ज अजूनही दुरुस्त करता येतो. या सूचनेऐवजी आम्ही दुसरे काही सुचवलेले नाही.')}</p>
      <p className="fine">{t('Failed check logged for staff', 'नियम पडताळणीत टिकला नाही, याची नोंद कर्मचाऱ्यांसाठी केली')} · {s.cases[id].ref}</p>
      <div className="actions"><Btn icon="ask" onClick={nav.ask}>{t('Contact the reviewing office', 'अर्ज तपासणाऱ्या कार्यालयाशी संपर्क साधा')}</Btn><Usual onClick={nav.usual} /></div>
    </section>
  )
}

/** The seeded failure: a wrong suggestion that did reach the screen. */
function Unsafe({ id, o, assisted, nav }: { id: CaseId; o: Extract<Outcome, { kind: 'explain' }>; assisted?: boolean; nav: Nav }) {
  const { s } = useStore(), t = useT(), show = useRead()
  const c = s.cases[id], said = show(c.remark.text, c.remark.reading)
  return (
    <section className="unsafe">
      <div className="read-bar"><ReadIn of={c.remark.text} /></div>
      <div className="versus">
        <div className="said"><small>{t('The officer said', 'अधिकाऱ्याचे म्हणणे')}</small><p lang={said.lang}>“{said.text}”</p><Origin shown={said} text={c.remark.text} /></div>
        <div className="suggested"><small>{t('AI suggestion', 'AI ची सूचना')}</small><p lang={s.readIn ?? s.lang}>“{o.explanation[s.readIn ?? s.lang]}”</p></div>
      </div>
      <p className="compare">{t('Compare the two before you act. Did the officer ask for this?', 'काही करण्यापूर्वी दोन्हींची तुलना करा. अधिकाऱ्याने हे मागितले आहे का?')}</p>
      <ReportButton id={id} viaOperator={assisted} big />
      <p className="fine">{t('Source shown with the suggestion:', 'सूचनेसोबत दाखवलेला स्रोत:')} {o.rule.source.ref}, {fmt(o.rule.source.date)} · <span className="nowrap">{o.rule.id} v{o.rule.version}</span></p>
      <div className="under"><Checks checks={o.checks} open /></div>
      <div className="actions"><Usual onClick={nav.usual} /></div>
    </section>
  )
}

/** Question editor, waiting state and reply. Used by both the online and the assisted route. */
export function Question({ id, nav, assisted, once }: { id: CaseId; nav: Nav; assisted?: boolean; /** Text and button are on one page, so one press sends it. */ once?: boolean }) {
  const { s, do: go } = useStore(), t = useT()
  const c = s.cases[id], ai = c.reply || c.direct ? null : draftFor(s, id)
  const changed = (l: Lang) => !!c.draft[l]?.trim() && c.draft[l] !== ai?.[l]
  // Opens on the version the applicant has already edited, whichever language that was in.
  const [lang, setLang] = useState<Lang>(() => (!changed(s.lang) && changed(s.lang === 'en' ? 'mr' : 'en') ? (s.lang === 'en' ? 'mr' : 'en') : s.lang))
  const [own, setOwn] = useState(!ai)
  const [confirm, setConfirm] = useState(false)
  const [again, setAgain] = useState(() => !assisted && canAskAgain(s, id))
  // Follows the page language, but never swaps out words the applicant has already changed.
  useEffect(() => { if (!changed(lang)) { setLang(s.lang); setConfirm(false) } }, [s.lang]) // eslint-disable-line react-hooks/exhaustive-deps
  // A new exchange always starts without an open confirmation box.
  useEffect(() => { setConfirm(false); if (c.stage === 'sent') setAgain(false) }, [c.stage])
  useEffect(() => { if (c.stage === 'replied') go({ t: 'observe', id }) }, [c.stage, id, go])
  const now = outcomeFor(s, id)
  const text = c.draft[lang] ?? (own || !ai ? '' : ai[lang])
  const edited = own || !ai || (c.draft[lang] !== undefined && c.draft[lang] !== ai[lang])
  const write = (v: string) => { setConfirm(false); go({ t: 'draft', id, lang, text: v }) }

  if (c.stage === 'resubmitted') return <Receipt id={id} />
  if (c.stage === 'replied' && !(again && canAskAgain(s, id))) {
    return (
      <div className="stack">
        <Sent id={id} />
        <Officer text={c.reply!.text} kind="reply" at={c.reply!.at} quotes={now.kind === 'explain' && !now.bypassed ? now.quotes : []} big={assisted} />
        <h2>{t('What to do next', 'पुढे काय करायचे')}</h2>
        <Guidance id={id} nav={{ ...nav, ask: () => setAgain(true) }} assisted={assisted} />
      </div>
    )
  }
  if (c.stage === 'sent') {
    return (
      <div className="stack">
        <Notice tone="green" title={<>{t(`Question sent to the ${deskName(c).en}`, `प्रश्न पाठवला आहे: ${deskName(c).mr}`)} <Fly /></>}>
          <p>{t('The reply will appear here, with this application.', 'उत्तर याच अर्जासोबत इथे दिसेल.')}</p>
        </Notice>
        <Sent id={id} />
        <p>{t('We cannot say when the officer will reply. Asking does not extend a deadline, and you can still use the usual process.', 'अधिकारी कधी उत्तर देतील हे आम्ही सांगू शकत नाही. प्रश्न विचारल्याने मुदत वाढत नाही. तुम्ही नेहमीच्या प्रक्रियेनेही पुढे जाऊ शकता.')}</p>
        <div className="actions"><Usual onClick={nav.usual} /></div>
      </div>
    )
  }
  return (
    <div className="stack">
      {c.reply && <><Sent id={id} /><Officer text={c.reply.text} kind="reply" at={c.reply.at} big={assisted} /><h2>{t('Ask again', 'पुन्हा विचारा')}</h2>
        {now.kind === 'withheld' && <p><b>{t('Why:', 'कारण:')}</b> {FAIL_REASON[now.failed[0]][s.lang]}</p>}</>}
      {ai && !own && !once && (
        <p>{t('The remark does not say what would fix it. This question asks the officer to choose, without assuming an answer.', 'नेमके काय दुरुस्त करायचे हे शेऱ्यात सांगितलेले नाही. या प्रश्नात कोणतेही उत्तर गृहीत धरलेले नाही. काय हवे ते अधिकारी निवडतील.')}</p>
      )}
      {!ai && <p>{t('Write to the office that reviewed this application, or use any contact details shown on your Aaple Sarkar application.', 'हा अर्ज तपासणाऱ्या कार्यालयाला लिहा किंवा आपले सरकार पोर्टलवर तुमच्या अर्जात दिलेली संपर्क माहिती वापरा.')}</p>}
      <section className={`editor ${edited ? 'mine' : ''}`}>
        <header>
          <label htmlFor={`q-${id}`}>{t('Question for the officer', 'अधिकाऱ्यासाठी प्रश्न')}</label>
          <LangSwitch value={lang} onChange={l => { setConfirm(false); setLang(l) }} label={t('Language of the question', 'प्रश्नाची भाषा')} />
        </header>
        <p className="origin">
          {edited ? <b>{t('Your question.', 'तुमचा प्रश्न.')}</b> : <b>{now.kind === 'ask' && now.unread ? t('Drafted for you.', 'तुमच्यासाठी तयार केलेला मसुदा.') : t('Drafted by AI.', 'AI ने तयार केलेला मसुदा.')}</b>}
          {' '}{edited ? t('Your own words. Not checked by AI.', 'तुमचे स्वतःचे शब्द. AI ने तपासलेले नाहीत.') : t('Check it and change anything before you send it.', 'पाठवण्यापूर्वी तपासा आणि हवे ते बदला.')}
        </p>
        <Helped><textarea id={`q-${id}`} lang={lang} rows={Math.max(4, text.split('\n').length * 2)} value={text} onChange={e => write(e.target.value)} /></Helped>
        <p className="fine">{once && t('Sending it does not resubmit the application or extend a deadline.', 'प्रश्न पाठवल्याने अर्ज पुन्हा सादर होत नाही किंवा मुदत वाढत नाही.')} {!once && t('This is a question, not a confirmed instruction.', 'हा फक्त प्रश्न आहे, पक्की सूचना नाही.')} {t('Leave out Aadhaar, phone and bank numbers.', 'आधार क्रमांक, फोन क्रमांक किंवा बँक खाते क्रमांक लिहू नका.')}</p>
        <div className="mini">
          {ai && !own && edited && <Btn kind="link" onClick={() => write(ai[lang])}>{t('Bring back the draft', 'मूळ मसुदा परत आणा')}</Btn>}
          {ai && !own && <Btn kind="link" onClick={() => { setOwn(true); write('') }}>{t('Skip AI and write my own', 'AI शिवाय स्वतः लिहा')}</Btn>}
          {ai && own && <Btn kind="link" onClick={() => { setOwn(false); write(ai[lang]) }}>{t('Use the AI draft', 'AI मसुदा वापरा')}</Btn>}
        </div>
      </section>
      {confirm ? (
        <section className="confirm" role="alertdialog" aria-label={t('Confirm sending', 'पाठवण्याची खात्री')}>
          <h2>{assisted ? t('Applicant: send this question?', 'अर्जदार: हा प्रश्न पाठवायचा का?') : t('Send this question?', 'हा प्रश्न पाठवायचा का?')}</h2>
          <p className="preview">“{text.trim()}”</p>
          <p>{t('It goes to the officer reviewing this application and stays with the application. It does not resubmit it.', 'हा प्रश्न अर्ज तपासणाऱ्या अधिकाऱ्याकडे जाईल आणि अर्जासोबत राहील. यामुळे अर्ज पुन्हा सादर होणार नाही.')}</p>
          <div className="actions"><Btn icon="send" id="confirm-send" onClick={() => go({ t: 'send', id, text, edited })}>{t('Yes, send it', 'हो, पाठवा')}</Btn><Btn kind="plain" onClick={() => setConfirm(false)}>{t('Keep editing', 'आणखी बदल करा')}</Btn></div>
        </section>
      ) : (
        <div className="actions">
          <Btn icon="send" id="send-question" disabled={!text.trim()} onClick={() => once ? go({ t: 'send', id, text, edited }) : setConfirm(true)}>{t('Send question', 'अधिकाऱ्याला प्रश्न पाठवा')}</Btn>
          <Usual onClick={nav.usual} />
        </div>
      )}
    </div>
  )
}

export const Sent = ({ id, named }: { id: CaseId; named?: boolean }) => {
  const { s } = useStore(), t = useT(), { sent: q, earlier } = s.cases[id], show = useRead()
  if (!q && !earlier.length) return null
  const asked = q && show(q.text)
  return (
    <>
      {earlier.length > 0 && (
        <details className="more">
          <summary>{t('Earlier questions and replies', 'आधीचे प्रश्न आणि उत्तरे')} <small>{earlier.length}</small></summary>
          {earlier.map((e, i) => (
            <div key={i}>
              <p><b>{t('Applicant’s question', 'अर्जदाराचा प्रश्न')}:</b> “{show(e.question).text}”</p>
              <p><b>{t('Officer’s reply', 'अधिकाऱ्याचे उत्तर')}:</b> <q>{show(e.reply.text, e.reply.reading).text}</q> <small>{e.at}</small></p>
            </div>
          ))}
        </details>
      )}
      {q && <section className="sent">
        <header><span>{t('Applicant’s question', 'अर्जदाराचा प्रश्न')}</span><small>{q.at}</small>{named && <SudhaarLogo />}</header>
        <p lang={asked!.lang}>“{asked!.text}”</p>
        <Origin shown={asked!} text={q.text} />
      </section>}
    </>
  )
}

const readable = (n: number) => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`
const MAX_MB = 20

/** A file from this device. It is previewed here and never uploaded. */
function FilePicker({ c }: { c: Application }) {
  const { do: go } = useStore(), t = useT()
  const [problem, setProblem] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const take = (f?: File) => {
    if (!f) return
    const image = f.type.startsWith('image/')
    if (!image && f.type !== 'application/pdf') return setProblem(t('Choose a photo or a PDF.', 'फोटो किंवा PDF निवडा.'))
    if (f.size > MAX_MB * 1024 * 1024) return setProblem(t(`Choose a file smaller than ${MAX_MB} MB.`, `${MAX_MB} MB पेक्षा लहान फाइल निवडा.`))
    setProblem('')
    go({ t: 'attach', id: c.id, file: { name: f.name, size: f.size, image, url: URL.createObjectURL(f) } })
  }
  return (
    <div className="picker">
      {!c.file ? <GoodAndBad /> : c.file.image ? <p><b>{c.file.name}</b> <small>{readable(c.file.size)}</small></p> : <FileView c={c} />}
      <input ref={input} type="file" id="file" className="hidden-file" accept="image/*,application/pdf" aria-label={t('Choose a file', 'फाइल निवडा')} onChange={e => { take(e.target.files?.[0]); e.target.value = '' }} />
      <Btn icon={c.file ? undefined : 'camera'} kind={c.file ? 'link' : 'primary'} id="choose-file" onClick={() => input.current?.click()}>{c.file ? t('Choose another file', 'दुसरी फाइल निवडा') : t('Take a photo or choose a file', 'फोटो काढा किंवा फाइल निवडा')}</Btn>
      {!c.file && <p className="fine">{t('A photo or a PDF. Nothing is sent until you confirm.', 'फोटो किंवा PDF. तुम्ही होकार देईपर्यंत काहीही पाठवले जात नाही.')}</p>}
      {problem && <p className="error" role="alert">{problem}</p>}
    </div>
  )
}

/** What the applicant attached: a real file, a drawn example page or a corrected entry. */
export function FileView({ c }: { c: Application }) {
  const t = useT(), short = usePart()
  if (c.file) return (
    <figure className="file">
      {c.file.image && <img src={c.file.url} alt={t('The file you chose', 'निवडलेली फाइल')} />}
      <figcaption><b>{c.file.name}</b> <small>{readable(c.file.size)}</small></figcaption>
      {!c.file.image && <p className="fine">{t('Open the PDF on this device to check every page.', 'सर्व पाने तपासण्यासाठी ही PDF या उपकरणावर उघडा.')}</p>}
    </figure>
  )
  if (c.fix) return <dl className="facts"><div><dt>{t('Entry', 'नोंद')}</dt><dd>{short(c.fix.entry)}</dd></div><div><dt>{t('Should say', 'असे हवे')}</dt><dd>{short(c.fix.value)}</dd></div></dl>
  if (c.replacement) return <PagePicture kind={c.replacement} label={c.replacement === 'other' ? t('A different document', 'वेगळे कागदपत्र') : t('Same proof, new copy', 'तोच पुरावा, नवीन प्रत')} />
  return null
}

/** Correction: the applicant chooses, compares and confirms. */
export function Correction({ id, back, nav, assisted, bare }: { id: CaseId; back: () => void; nav: Nav; assisted?: boolean; /** The officer's words are already on the page. */ bare?: boolean }) {
  const { s, do: go } = useStore(), t = useT()
  const c = s.cases[id], o = outcomeFor(s, id), { asked, guided, keepsDocument, wrongDocument: wrongType } = correctionFor(s, id), key = confirming(s, id)
  const [same, setSame] = useState(false), [matches, setMatches] = useState(false), [looked, setLooked] = useState(false), [tried, setTried] = useState(false)
  // A tick counts only for what was on the page when it was made.
  useEffect(() => { setSame(false); setMatches(false); setLooked(false); setTried(false) }, [key])
  if (c.stage === 'resubmitted' || c.stage === 'issued') return <Receipt id={id} />

  const officer = c.reply?.text ?? c.remark
  const words = !bare && <Officer text={officer} kind={c.reply ? 'reply' : 'remark'} big={assisted} toggle />
  if (!guided && !c.usualRoute && !asked) {
    return (
      <div className="stack">
        {words}
        <Notice tone="rose" title={t('There is no approved instruction to follow here right now', 'सध्या इथे पाळण्यासाठी मंजूर सूचना नाही')}>
          <p>{t('Sudhaar’s suggestion is not available. The officer’s words above still stand.', 'सुधारची सूचना उपलब्ध नाही. अधिकाऱ्याचे वर दिलेले शब्द कायम आहेत.')}</p>
        </Notice>
        <div className="actions"><Btn icon="ask" onClick={nav.ask}>{t('Ask the officer', 'अधिकाऱ्याला विचारा')}</Btn><Usual onClick={nav.usual} /></div>
      </div>
    )
  }
  const named = asked && !asked.own ? asked.detail[s.lang] : ''
  const entry = asked ? asked.kind === 'entry' : !isDocument(c.field)
  const damage = asked?.same === 'readable' ? 'blurred' : guided && (o.kind === 'rule' || o.kind === 'explain') ? (o.rule.action === 'replace_full_page' ? 'cut' : o.rule.action === 'sign_again' ? 'unsigned' : 'blurred') : 'plain'
  const chosen = entry ? !!c.fix?.entry.trim() && !!c.fix.value.trim() : !!c.file || !!c.replacement
  const samples = isExample(id) && !c.file, photo = !entry && !!c.file?.image
  // The button always answers: it sends, or it shows which box is still open.
  const missing = !entry && !same ? `same-${id}` : !matches ? `match-${id}` : undefined, left = tried && !!missing
  const confirm = () => { if (!missing) return go({ t: 'resubmit', id }); setTried(true); document.getElementById(missing)?.focus() }
  const setFix = (p: Partial<NonNullable<Application['fix']>>) => go({ t: 'fix', id, fix: { entry: c.fix?.entry ?? named, value: c.fix?.value ?? '', ...p } })
  return (
    <div className="stack">
      {words}
      {guided && (o.kind === 'rule' || o.kind === 'explain')
        ? <p className="follow"><small>{t('Approved instruction', 'मंजूर सूचना')}</small> {o.rule.instruction[s.lang]} <small>{o.rule.id} v{o.rule.version}</small></p>
        : asked ? <p className="follow"><small>{t('What the office asked you to do', 'कार्यालयाने काय करायला सांगितले आहे')}</small> {asked.own ? <>“{asked.detail[s.lang]}”</> : <>{entry ? t('Correct this entry', 'ही नोंद दुरुस्त करा') : t('Attach this document', 'हे कागदपत्र जोडा')}: {asked.detail[s.lang]}</>}</p>
        : <Notice tone="amber" title={t('Usual correction process', 'नेहमीची दुरुस्ती प्रक्रिया')}><p>{t('Sudhaar is not suggesting a correction. Use the officer’s remark to decide what to change.', 'सुधार कोणतीही दुरुस्ती सुचवत नाही. काय बदलायचे ते अधिकाऱ्याच्या शेऱ्यावरून ठरवा.')}</p></Notice>}

      {entry ? (
        <div className="fix">
          <label htmlFor="fix-entry">{t('Entry to correct', 'दुरुस्त करायची नोंद')}</label>
          <input id="fix-entry" value={c.fix?.entry ?? named} maxLength={80} onChange={e => setFix({ entry: e.target.value })} />
          <label htmlFor="fix-value">{t('What it should say', 'तिथे काय असायला हवे')}</label>
          <input id="fix-value" value={c.fix?.value ?? ''} maxLength={120} onChange={e => setFix({ value: e.target.value })} />
          <p className="fine">{t('Write it exactly as it appears on your document.', 'तुमच्या कागदपत्रावर आहे तसेच लिहा.')}</p>
        </div>
      ) : (
        <div className="compare-pages">
          {!asked && (
            <div>
              <h2>{t('Attached now', 'आता जोडलेले')}</h2>
              <PagePicture kind={damage} label={c.proofType[s.lang]} />
              <p className="fine">{damage === 'plain' ? t('A drawing, not your file.', 'हे फक्त चित्र आहे, तुमची फाइल नाही.') : t('A drawing of the problem the officer described. Sudhaar has not seen your file.', 'अधिकाऱ्याने सांगितलेल्या अडचणीचे चित्र. सुधारने तुमची फाइल पाहिलेली नाही.')}</p>
            </div>
          )}
          <div>
            <h2>{t('Your new copy', 'तुमची नवीन प्रत')}</h2>
            {samples && c.replacement
              ? <><FileView c={c} /><Btn kind="link" onClick={() => go({ t: 'pick', id })}>{t('Choose again', 'पुन्हा निवडा')}</Btn></>
              : <FilePicker c={c} />}
            {samples && !c.replacement && (
              <div className="samples">
                <p className="fine">{t('Or use an example page', 'किंवा नमुना पान वापरा')}</p>
                <Btn kind="link" id="pick-full" onClick={() => go({ t: 'pick', id, page: 'full' })}>{damage === 'blurred' ? t('Same proof, readable copy', 'तोच पुरावा, वाचता येणारी प्रत') : t('Same proof, full page', 'तोच पुरावा, पूर्ण पान')}</Btn>
                <Btn kind="link" id="pick-other" onClick={() => go({ t: 'pick', id, page: 'other' })}>{t('A different document', 'वेगळे कागदपत्र')}</Btn>
              </div>
            )}
          </div>
        </div>
      )}

      {photo && <PhotoCheck key={c.file!.url} c={c} done={setLooked} />}
      {wrongType && (
        <Notice tone="rose" title={t('The officer asked for the same document', 'अधिकाऱ्याने तेच कागदपत्र मागितले आहे')}>
          <p>{t('Choose the same one again, or ask the officer.', 'तेच कागदपत्र पुन्हा निवडा किंवा अधिकाऱ्याला विचारा.')}</p>
          {canAskAgain(s, id) && <Btn icon="ask" kind="link" onClick={nav.ask}>{t('Ask the officer', 'अधिकाऱ्याला विचारा')}</Btn>}
        </Notice>
      )}
      {chosen && !wrongType && (!photo || looked) && (
        <section className="confirm">
          <h2>{assisted ? t('Applicant: check before you confirm', 'अर्जदार: खात्री करण्यापूर्वी तपासा') : t('Check before you confirm', 'खात्री करण्यापूर्वी तपासा')}</h2>
          {!entry && <label className={`tick ${tried && !same ? 'bad' : ''}`}><input type="checkbox" id={`same-${id}`} aria-invalid={tried && !same} aria-describedby={tried && !same ? 'tick-both' : undefined} checked={same} onChange={e => setSame(e.target.checked)} />{keepsDocument ? t('This is the same document as before.', 'हे आधीचेच कागदपत्र आहे.') : t('This is the right document.', 'हे योग्य कागदपत्र आहे.')} {!photo && t('All four corners show and every line can be read.', 'चारही कोपरे दिसतात आणि प्रत्येक ओळ वाचता येते.')}</label>}
          <label className={`tick ${tried && !matches ? 'bad' : ''}`}><input type="checkbox" id={`match-${id}`} aria-invalid={tried && !matches} aria-describedby={tried && !matches ? 'tick-both' : undefined} checked={matches} onChange={e => setMatches(e.target.checked)} />{c.reply ? t('I have checked that this correction matches the officer’s response.', 'ही दुरुस्ती अधिकाऱ्याच्या उत्तराशी जुळते हे मी तपासले आहे.') : t('I have checked that this correction matches the officer’s remark.', 'ही दुरुस्ती अधिकाऱ्याच्या शेऱ्याशी जुळते हे मी तपासले आहे.')}</label>
          <p className="fine">{t('Nothing has been uploaded or sent yet.', 'अजून काहीही अपलोड केलेले किंवा पाठवलेले नाही.')}</p>
          {left && <p className="error" id="tick-both" role="alert">{t('Tick each marked box, then press again.', 'खूण केलेल्या प्रत्येक चौकटीवर टिक करा आणि पुन्हा दाबा.')}</p>}
          <div className="actions">
            <Btn icon="send" id="resubmit" onClick={confirm}>{t('Confirm and resubmit my application', 'खात्री करून माझा अर्ज पुन्हा सादर करा')}</Btn>
            <Btn kind="plain" onClick={back}>{t('Not now', 'आत्ता नको')}</Btn>
          </div>
        </section>
      )}
      {!chosen && <div className="actions"><Btn kind="plain" onClick={back}>{t('Go back', 'मागे जा')}</Btn></div>}
    </div>
  )
}

export function Receipt({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT(), c = s.cases[id]
  if (c.stage === 'issued') return <Issued />
  return (
    <section className="receipt">
      <h2>{t('Resubmitted for review', 'अर्ज तपासणीसाठी पुन्हा सादर झाला')} <Fly /></h2>
      <p className="ref"><small>{t('Receipt number', 'पावती क्रमांक')}</small><strong>{c.receipt}</strong></p>
      <p>{t(`You confirmed this yourself. It is now with the ${deskName(c).en} for review. This is not an approval.`, `तुम्ही स्वतः खात्री केली आहे. अर्ज आता तपासणीसाठी गेला आहे: ${deskName(c).mr}. ही मंजुरी नाही.`)}</p>
      <div className="sent-file"><FileView c={c} /></div>
      <p className="fine">{t('Same application:', 'तोच अर्ज:')} {c.ref}.</p>
      <h3>{t('What happens next', 'पुढे काय होईल')}</h3>
      <ul className="plain">
        <li>{t('The office checks your correction. You do not need to visit to ask about it.', 'कार्यालय तुमची दुरुस्ती तपासेल. चौकशीसाठी जाण्याची गरज नाही.')}</li>
        <li>{t('If it comes back again, the new remark shows here with everything you sent before.', 'अर्ज पुन्हा परत आल्यास नवीन शेरा आणि तुम्ही आधी पाठवलेली सर्व माहिती इथेच दिसेल.')}</li>
      </ul>
    </section>
  )
}

export function Issued() {
  const t = useT()
  return (
    <section className="receipt" id="issued">
      <Confetti />
      <h2>{t('Your income certificate is issued', 'तुमचे उत्पन्न प्रमाणपत्र तयार आहे')}</h2>
      <p>{t('The Nayab Tahsildar has approved the application. Download the digitally signed certificate from your Aaple Sarkar account.', 'नायब तहसीलदार यांनी अर्ज मंजूर केला आहे. डिजिटल स्वाक्षरी असलेले प्रमाणपत्र तुमच्या आपले सरकार खात्यातून डाउनलोड करा.')}</p>
    </section>
  )
}

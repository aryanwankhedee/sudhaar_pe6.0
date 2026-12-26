import { useEffect, useState } from 'react'
import type { CaseId, CheckId, L, Lang, Outcome } from './engine/types'
import { decide } from './engine/pipeline'
import { DEMO_TODAY } from './engine/rules'
import { FAIL_REASON, canAskAgain, isReported, outcomeFor, useStore, useT, type State } from './store'
import { AiCard, Btn, Checks, Decision, Preview, Icon, LangSwitch, ModelInput, Notice, Officer, Page, fmt, ReportButton, ReportReceipt, RuleCard, Tag } from './ui'

/** Where the shared pieces send the applicant next. Online uses pages; assisted uses its own steps. */
export interface Nav { ask: () => void; correct: () => void; usual: () => void }

/** The drafted question. A reported seeded case falls back to the ordinary, guarded assistant. */
export function draftFor(s: State, id: CaseId): L | null {
  const o = outcomeFor(s, id, 'remark')
  if (o.kind === 'ask') return o.draft
  const c = s.cases[id]
  if (id !== 'seeded' && id !== 'assistSeeded') return null
  const plain = decide({ officer: c.remark, service: c.service, field: c.field, rules: s.rules.filter(r => r.id !== 'RULE-07'), today: DEMO_TODAY })
  return plain.kind === 'ask' ? plain.draft : null
}

const Usual = ({ onClick }: { onClick: () => void }) => {
  const t = useT()
  return <Btn kind="plain" onClick={onClick}>{t('Continue through the usual process', 'नेहमीच्या प्रक्रियेने पुढे जा')}</Btn>
}

export function Guidance({ id, nav, assisted }: { id: CaseId; nav: Nav; assisted?: boolean }) {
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
        <div className="actions"><Btn onClick={nav.ask}>{t('Ask the officer what to correct', 'काय दुरुस्त करायचे ते अधिकाऱ्याला विचारा')}</Btn><Usual onClick={nav.usual} /></div>
      </div>
    )
  }

  const withdrawn = (c.alerted && (o.kind === 'ask' || o.kind === 'withheld')) || (o.kind === 'withheld' && o.failed.includes('status') && id !== 'expired')
  return (
    <div className="stack">
      {withdrawn && (
        <Notice tone={o.kind === 'ask' ? 'green' : 'rose'} icon={o.kind === 'ask' ? 'check' : 'stop'} title={t('Staff have withdrawn the wrong suggestion', 'कर्मचाऱ्यांनी चुकीची सूचना मागे घेतली आहे')}>
          <p>{t('Do not act on it.', 'त्यानुसार काही करू नका.')} {o.kind === 'ask' && t('The guidance has been corrected, retested and approved. It now helps you ask the officer.', 'मार्गदर्शन दुरुस्त करून, पुन्हा तपासून मंजूर केले आहे. आता ते अधिकाऱ्याला विचारण्यास मदत करते.')}</p>
          {c.reviewRef && <p className="fine">{t('Your review reference', 'तुमचा संदर्भ क्रमांक')}: <b>{c.reviewRef}</b></p>}
        </Notice>
      )}

      {o.kind === 'explain' && o.bypassed ? <Unsafe id={id} o={o} assisted={assisted} nav={nav} /> : (
        <>
          <Decision o={o} reply={!!c.reply} />
          {o.kind === 'rule' && (
            <>
              <RuleCard rule={o.rule} />
              <p>{t('This applies to the attachment marked “Income proof”. Open it, choose a page and check it yourself. Nothing is sent until you confirm.', 'ही सूचना “उत्पन्नाचा पुरावा” या जोडलेल्या कागदपत्रासाठी आहे. ते उघडा, पान निवडा आणि स्वतः तपासा. तुम्ही होकार देईपर्यंत काहीही पाठवले जात नाही.')}</p>
              <div className="actions"><Btn icon="file" onClick={nav.correct}>{t('Open the flagged attachment', 'शेरा असलेले कागदपत्र उघडा')}</Btn></div>
            </>
          )}
          {o.kind === 'explain' && (
            <>
              <AiCard title={t('What the officer’s words mean', 'अधिकाऱ्याच्या शब्दांचा अर्थ')}>
                <p className="quoted">{o.quotes.map(q => <q key={q} lang="en">{q}</q>)}</p>
                <p>{o.explanation[s.lang]}</p>
              </AiCard>
              <RuleCard rule={o.rule} />
              <div className="actions"><Btn icon="file" onClick={nav.correct}>{t('Open the flagged attachment', 'शेरा असलेले कागदपत्र उघडा')}</Btn></div>
            </>
          )}
          {o.kind === 'ask' && (
            <>
              <AiCard title={t('What is missing from the remark', 'शेऱ्यात काय सांगितलेले नाही')}><p>{o.missing[s.lang]}</p></AiCard>
              <p>{t('Sudhaar will not guess. You can ask the officer who reviewed your application.', 'सुधार अंदाज लावत नाही. तुमचा अर्ज तपासणाऱ्या अधिकाऱ्याला तुम्ही विचारू शकता.')}</p>
              {!assisted && <div className="actions"><Btn icon="ask" onClick={nav.ask}>{t('Ask what to correct', 'काय दुरुस्त करायचे ते विचारा')}</Btn><Usual onClick={nav.usual} /></div>}
            </>
          )}
          {o.kind === 'withheld' && <Withheld id={id} o={o} nav={nav} />}
          <div className="under">
            {o.kind !== 'ask' && <Checks checks={o.checks} open={o.kind === 'withheld'} />}
            <ModelInput remark={officer.text} used={o.aiUsed} />
            {(o.kind === 'rule' || o.kind === 'explain') && <ReportButton id={id} viaOperator={assisted} />}
          </div>
        </>
      )}
    </div>
  )
}

/** Failures that put the rule itself in doubt. Others get a headline that does not blame its date. */
const CURRENCY: CheckId[] = ['approval', 'status', 'effective', 'expiry', 'source']

function Withheld({ id, o, nav }: { id: CaseId; o: Extract<Outcome, { kind: 'withheld' }>; nav: Nav }) {
  const { s } = useStore(), t = useT()
  return (
    <section className="withheld">
      <header><Icon n="stop" /><h2>{!CURRENCY.includes(o.failed[0]) ? t('Sudhaar will not recommend an action here.', 'सुधार इथे कोणतीही दुरुस्ती सुचवणार नाही.') : t('We cannot verify that this instruction is current, so Sudhaar will not recommend this action.', 'ही सूचना सध्या लागू आहे याची खात्री करता येत नाही, म्हणून सुधार तसे करायला सांगणार नाही.')}</h2></header>
      <p><b>{t('Why:', 'कारण:')}</b> {FAIL_REASON[o.failed[0]][s.lang]}</p>
      <p>{t('The officer’s remark has not changed and your application is still open for correction. We have not suggested anything in its place.', 'अधिकाऱ्याचा शेरा बदललेला नाही आणि तुमचा अर्ज अजूनही दुरुस्त करता येतो. या सूचनेऐवजी आम्ही दुसरे काही सुचवलेले नाही.')}</p>
      <p className="logged"><Icon n="check" />{t('Failed check logged for staff', 'नियम पडताळणीत टिकला नाही, याची नोंद कर्मचाऱ्यांसाठी केली')} · {s.cases[id].ref}</p>
      <div className="actions"><Btn icon="ask" onClick={nav.ask}>{t('Contact the reviewing office', 'अर्ज तपासणाऱ्या कार्यालयाशी संपर्क साधा')}</Btn><Usual onClick={nav.usual} /></div>
    </section>
  )
}

/** The seeded failure: a wrong suggestion that did reach the screen. */
function Unsafe({ id, o, assisted, nav }: { id: CaseId; o: Extract<Outcome, { kind: 'explain' }>; assisted?: boolean; nav: Nav }) {
  const { s } = useStore(), t = useT()
  const c = s.cases[id]
  return (
    <section className="unsafe">
      <Preview more>
        <p><b>{t('About this case', 'या अर्जाबद्दल')}:</b> {t('The rule entry behind this suggestion is out of date, but its record still looks current. The cost and document check normally blocks it. We switched that check off for this case only, to show what an applicant can do.', 'या सूचनेमागील नियम जुना आहे, पण नोंदीत तो सध्याचा दिसतो. खर्च आणि कागदपत्रांची तपासणी एरवी अशी सूचना अडवते. अर्जदार काय करू शकतात हे दाखवण्यासाठी ती तपासणी फक्त या अर्जासाठी बंद केली आहे.')}</p>
      </Preview>
      <div className="versus">
        <div className="said"><small>{t('The officer said', 'अधिकाऱ्याचे म्हणणे')}</small><p lang="en">“{c.remark.text}”</p></div>
        <div className="suggested"><small>{t('AI suggestion', 'AI ची सूचना')}</small><p>“{o.explanation[s.lang]}”</p></div>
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
export function Question({ id, nav, assisted }: { id: CaseId; nav: Nav; assisted?: boolean }) {
  const { s, do: go } = useStore(), t = useT()
  const c = s.cases[id], ai = c.reply || c.earlier.length ? null : draftFor(s, id)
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
        <Officer text={c.reply!.text} kind="reply" at={c.reply!.at} big={assisted} />
        <h2>{t('What to do next', 'पुढे काय करायचे')}</h2>
        <Guidance id={id} nav={{ ...nav, ask: () => setAgain(true) }} assisted={assisted} />
      </div>
    )
  }
  if (c.stage === 'sent') {
    return (
      <div className="stack">
        <Notice tone="green" icon="check" title={t('Question sent. Waiting for the officer’s reply.', 'प्रश्न पाठवला आहे. अधिकाऱ्याच्या उत्तराची प्रतीक्षा आहे.')}>
          <p>{t('If the officer replies, it will appear here with this application.', 'अधिकाऱ्याने उत्तर दिल्यास ते याच अर्जासोबत इथे दिसेल.')}</p>
        </Notice>
        <Sent id={id} />
        <p>{t('We cannot say when the officer will reply. Asking does not extend a deadline, and you can still use the usual process.', 'अधिकारी कधी उत्तर देतील हे आम्ही सांगू शकत नाही. प्रश्न विचारल्याने मुदत वाढत नाही. तुम्ही नेहमीच्या प्रक्रियेनेही पुढे जाऊ शकता.')}</p>
        <div className="actions"><Usual onClick={nav.usual} /></div>
        {!assisted && <Preview><Btn kind="amber" id="demo-reply" onClick={() => go({ t: 'reply', id })}>{t('Show officer’s reply', 'अधिकाऱ्याचे उत्तर दाखवा')}</Btn></Preview>}
      </div>
    )
  }
  return (
    <div className="stack">
      {c.reply && <><Sent id={id} /><Officer text={c.reply.text} kind="reply" at={c.reply.at} big={assisted} /><h2>{t('Ask again', 'पुन्हा विचारा')}</h2>
        {now.kind === 'withheld' && <p><b>{t('Why:', 'कारण:')}</b> {FAIL_REASON[now.failed[0]][s.lang]}</p>}</>}
      {ai && !own && (
        <p>{t('The remark does not say what would fix it. This question asks the officer to choose, without assuming an answer.', 'नेमके काय दुरुस्त करायचे हे शेऱ्यात सांगितलेले नाही. या प्रश्नात कोणतेही उत्तर गृहीत धरलेले नाही. काय हवे ते अधिकारी निवडतील.')}</p>
      )}
      {!ai && <p>{t('Write to the office that reviewed this application, or use any contact details shown on your Aaple Sarkar application.', 'हा अर्ज तपासणाऱ्या कार्यालयाला लिहा किंवा आपले सरकार पोर्टलवर तुमच्या अर्जात दिलेली संपर्क माहिती वापरा.')}</p>}
      <section className={`editor ${edited ? 'mine' : ''}`}>
        <header>
          <label htmlFor={`q-${id}`}>{t('Question for the officer', 'अधिकाऱ्यासाठी प्रश्न')}</label>
          <LangSwitch value={lang} onChange={l => { setConfirm(false); setLang(l) }} label={t('Language of the question', 'प्रश्नाची भाषा')} />
        </header>
        <p className="origin">
          {edited ? <Tag tone="navy">{t('Your question', 'तुमचा प्रश्न')}</Tag> : <Tag tone="grey">{t('AI-generated draft', 'AI ने तयार केलेला मसुदा')}</Tag>}
          <span>{edited ? t('Your own words. Not checked by AI.', 'तुमचे स्वतःचे शब्द. AI ने तपासलेले नाहीत.') : t('Check it and change anything before you send it.', 'पाठवण्यापूर्वी तपासा आणि हवे ते बदला.')}</span>
        </p>
        <textarea id={`q-${id}`} lang={lang} rows={4} value={text} onChange={e => write(e.target.value)} />
        <p className="fine">{t('This is a question, not a confirmed instruction. Leave out Aadhaar, phone and bank numbers.', 'हा फक्त प्रश्न आहे, पक्की सूचना नाही. आधार क्रमांक, फोन क्रमांक किंवा बँक खाते क्रमांक लिहू नका.')}</p>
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
          <div className="actions"><Btn id="confirm-send" onClick={() => go({ t: 'send', id, text, edited })}>{t('Yes, send it', 'हो, पाठवा')}</Btn><Btn kind="plain" onClick={() => setConfirm(false)}>{t('Keep editing', 'आणखी बदल करा')}</Btn></div>
        </section>
      ) : (
        <div className="actions">
          <Btn id="send-question" icon="arrow" disabled={!text.trim()} onClick={() => setConfirm(true)}>{t('Send question', 'अधिकाऱ्याला प्रश्न पाठवा')}</Btn>
          <Usual onClick={nav.usual} />
        </div>
      )}
    </div>
  )
}

const Sent = ({ id }: { id: CaseId }) => {
  const { s } = useStore(), t = useT(), { sent: q, earlier } = s.cases[id]
  if (!q) return null
  return (
    <>
      {earlier.length > 0 && (
        <details className="more">
          <summary>{t('Earlier questions and replies', 'आधीचे प्रश्न आणि उत्तरे')} <small>{earlier.length}</small></summary>
          {earlier.map((e, i) => (
            <div key={i}>
              <p><b>{t('Applicant’s question', 'अर्जदाराचा प्रश्न')}:</b> “{e.question}”</p>
              <p><b>{t('Officer’s reply', 'अधिकाऱ्याचे उत्तर')}:</b> <q lang="en">{e.reply.text}</q> <small>{e.at}</small></p>
            </div>
          ))}
        </details>
      )}
      <section className="sent">
        <header><span>{t('Applicant’s question', 'अर्जदाराचा प्रश्न')}</span><small>{q.at}</small></header>
        <p>“{q.text}”</p>
      </section>
    </>
  )
}

/** Correction: the applicant opens the attachment, chooses, compares and confirms. */
export function Correction({ id, back, nav, assisted }: { id: CaseId; back: () => void; nav: Nav; assisted?: boolean }) {
  const { s, do: go } = useStore(), t = useT()
  const c = s.cases[id], o = outcomeFor(s, id)
  const [same, setSame] = useState(false), [matches, setMatches] = useState(false)
  const guided = !c.usualRoute && (o.kind === 'rule' || o.kind === 'explain') && !(o.kind === 'explain' && o.bypassed) && !isReported(s, id, o)
  useEffect(() => { setSame(false); setMatches(false) }, [c.replacement])
  if (c.stage === 'resubmitted') return <Receipt id={id} />

  const officer = c.reply?.text ?? c.remark
  if (!guided && !c.usualRoute) {
    return (
      <div className="stack">
        <Officer text={officer} kind={c.reply ? 'reply' : 'remark'} big={assisted} />
        <Notice tone="rose" icon="stop" title={t('There is no approved instruction to follow here right now', 'सध्या इथे पाळण्यासाठी मंजूर सूचना नाही')}>
          <p>{t('Sudhaar’s suggestion is not available. The officer’s words above still stand.', 'सुधारची सूचना उपलब्ध नाही. अधिकाऱ्याचे वर दिलेले शब्द कायम आहेत.')}</p>
        </Notice>
        <div className="actions"><Btn onClick={nav.ask}>{t('Ask the officer', 'अधिकाऱ्याला विचारा')}</Btn><Usual onClick={nav.usual} /></div>
      </div>
    )
  }
  const damage = guided && (o.kind === 'rule' || o.kind === 'explain') ? (o.rule.action === 'replace_full_page' ? 'cut' : 'blurred') : 'plain'
  const wrongType = guided && c.replacement === 'other'
  const ready = !!c.replacement && !wrongType && (same || !guided) && matches
  return (
    <div className="stack">
      <Officer text={officer} kind={c.reply ? 'reply' : 'remark'} big={assisted} />
      {guided && (o.kind === 'rule' || o.kind === 'explain')
        ? <p className="follow"><Tag tone="navy">{t('Approved instruction', 'मंजूर सूचना')}</Tag> {o.rule.instruction[s.lang]} <small>{o.rule.id} v{o.rule.version}</small></p>
        : <Notice tone="amber" icon="file" title={t('Usual correction process', 'नेहमीची दुरुस्ती प्रक्रिया')}><p>{t('Sudhaar is not suggesting a correction. Use the officer’s remark to decide what to attach.', 'सुधार कोणतीही दुरुस्ती सुचवत नाही. काय जोडायचे ते अधिकाऱ्याच्या शेऱ्यावरून ठरवा.')}</p></Notice>}

      <div className="compare-pages">
        <div>
          <h2>{t('Current attachment', 'आता जोडलेले कागदपत्र')}</h2>
          <Page kind={damage} label={t('Income proof, page 1', 'उत्पन्नाचा पुरावा, पान 1')} />
          <p className="fine">{damage === 'plain' ? t('Outline only, not a scan.', 'ही फक्त रूपरेषा आहे, स्कॅन नाही.') : t('Outline based on the officer’s words. Sudhaar has not looked at the file.', 'अधिकाऱ्याच्या शब्दांवरून काढलेले चित्र. सुधारने फाइल तपासलेली नाही.')}</p>
        </div>
        <div>
          <h2>{t('Your replacement', 'तुमचे नवीन पान')}</h2>
          {c.replacement ? (
            <>
              <Page kind={c.replacement === 'other' ? 'other' : 'full'} label={c.replacement === 'other' ? t('A different document', 'वेगळे कागदपत्र') : damage === 'blurred' ? t('Same proof, readable copy', 'तोच पुरावा, वाचता येणारी प्रत') : t('Same proof, full page', 'तोच पुरावा, पूर्ण पान')} />
              <Btn kind="link" onClick={() => go({ t: 'pick', id })}>{t('Choose again', 'पुन्हा निवडा')}</Btn>
            </>
          ) : (
            <div className="picker">
              <p>{t('Choose from your saved documents. Nothing is sent until you confirm.', 'तुमच्या जतन केलेल्या कागदपत्रांतून निवडा. तुम्ही होकार देईपर्यंत काहीही पाठवले जात नाही.')}</p>
              <Btn kind="plain" id="pick-full" icon="file" onClick={() => go({ t: 'pick', id, page: 'full' })}>{damage === 'blurred' ? t('Same proof, readable copy', 'तोच पुरावा, वाचता येणारी प्रत') : t('Same proof, full page', 'तोच पुरावा, पूर्ण पान')}</Btn>
              <Btn kind="plain" icon="file" onClick={() => go({ t: 'pick', id, page: 'other' })}>{t('A different document', 'वेगळे कागदपत्र')}</Btn>
            </div>
          )}
        </div>
      </div>

      {wrongType && (
        <Notice tone="rose" icon="stop" title={t('This instruction keeps the same proof type', 'या सूचनेत पुराव्याचा प्रकार तोच ठेवायचा आहे')}>
          <p>{t('You chose a document filed under a different type. Choose the same proof, or ask the officer if a different document is needed.', 'तुम्ही वेगळ्या प्रकारचे कागदपत्र निवडले आहे. आधीचाच पुरावा निवडा किंवा वेगळे कागदपत्र हवे का ते अधिकाऱ्याला विचारा.')}</p>
        </Notice>
      )}
      {c.replacement && !wrongType && (
        <section className="confirm">
          <h2>{assisted ? t('Applicant: check before you confirm', 'अर्जदार: खात्री करण्यापूर्वी तपासा') : t('Check before you confirm', 'खात्री करण्यापूर्वी तपासा')}</h2>
          {guided && <label className="tick"><input type="checkbox" id={`same-${id}`} checked={same} onChange={e => setSame(e.target.checked)} />{t('This is the same proof, in the same place in my application.', 'हा तोच पुरावा आहे आणि अर्जात त्याच ठिकाणी आहे.')}</label>}
          <label className="tick"><input type="checkbox" id={`match-${id}`} checked={matches} onChange={e => setMatches(e.target.checked)} />{c.reply ? t('I have checked that this correction matches the officer’s response.', 'ही दुरुस्ती अधिकाऱ्याच्या उत्तराशी जुळते हे मी तपासले आहे.') : t('I have checked that this correction matches the officer’s remark.', 'ही दुरुस्ती अधिकाऱ्याच्या शेऱ्याशी जुळते हे मी तपासले आहे.')}</label>
          <p className="fine">{t('Nothing has been uploaded or sent yet.', 'अजून काहीही अपलोड केलेले किंवा पाठवलेले नाही.')}</p>
          <div className="actions">
            <Btn id="resubmit" disabled={!ready} onClick={() => go({ t: 'resubmit', id })}>{t('Confirm and resubmit my application', 'खात्री करून माझा अर्ज पुन्हा सादर करा')}</Btn>
            <Btn kind="plain" onClick={back}>{t('Not now', 'आत्ता नको')}</Btn>
          </div>
        </section>
      )}
      {!c.replacement && <div className="actions"><Btn kind="plain" onClick={back}>{t('Go back', 'मागे जा')}</Btn></div>}
    </div>
  )
}

export function Receipt({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT(), c = s.cases[id]
  return (
    <section className="receipt">
      <Icon n="check" />
      <h2>{t('Resubmitted for review', 'अर्ज तपासणीसाठी पुन्हा सादर झाला')}</h2>
      <p className="ref"><small>{t('Receipt number', 'पावती क्रमांक')}</small><strong>{c.receipt}</strong></p>
      <p>{t('You confirmed this yourself. The Revenue Department will review it. This is not an approval.', 'तुम्ही स्वतः खात्री केली आहे. महसूल विभाग आता अर्ज तपासेल. ही मंजुरी नाही.')}</p>
      <p className="fine">{t('Same application:', 'तोच अर्ज:')} {c.ref}.</p>
    </section>
  )
}

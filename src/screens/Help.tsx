import { useStore, useT } from '../store'
import type { Field } from '../engine/types'
import { FIELDS, NOTIFIED_DAYS, addDays } from '../engine/cases'
import { TODAY } from '../engine/rules'
import { CHECKLIST, HELPLINE, INCOME_NOTE, SOURCES } from '../service'
import { Tracker, fmt } from '../ui'

export function Help() {
  const { s } = useStore(), t = useT()
  const c = s.scenario ? s.cases[s.scenario] : undefined
  const due = c?.applied ? addDays(c.applied, NOTIFIED_DAYS) : undefined
  const src = (n: number) => <sup><a href={`#source-${n}`} onClick={e => { e.preventDefault(); document.getElementById(`source-${n}`)?.scrollIntoView({ block: 'center' }) }}>{n}</a></sup>
  return (
    <div className="wrap page-body help">
      <div className="head"><h1>{t('Help and your rights', 'मदत आणि तुमचे हक्क')}</h1><p>{t('What the Revenue Department has published about the income certificate, in plain words.', 'उत्पन्न प्रमाणपत्राबद्दल महसूल विभागाने प्रसिद्ध केलेली माहिती, सोप्या शब्दांत.')}</p></div>

      <section className="block">
        <h2>{t('How an application moves', 'अर्जाचा प्रवास')}</h2>
        <Tracker />
        <p>{t('Each desk checks the form, the attachments and the payment. A desk that finds a problem returns the application with a remark, and you resubmit it as the remark says. After the last desk you download a digitally signed certificate.', 'प्रत्येक ठिकाणी अर्ज, जोडलेली कागदपत्रे आणि शुल्क तपासले जाते. अडचण आढळल्यास शेरा देऊन अर्ज परत पाठवला जातो आणि त्यानुसार तुम्ही तो पुन्हा सादर करता. शेवटच्या मंजुरीनंतर डिजिटल स्वाक्षरी असलेले प्रमाणपत्र डाउनलोड करता येते.')}{src(1)}</p>
        <dl className="facts three">
          <div><dt>{t('Fee', 'शुल्क')}</dt><dd>₹20{src(1)}</dd></div>
          <div><dt>{t('Notified time', 'अधिसूचित मुदत')}</dt><dd>{t(`${NOTIFIED_DAYS} days`, `${NOTIFIED_DAYS} दिवस`)}{src(1)}</dd></div>
          <div><dt>{t('Officer responsible', 'पदनिर्देशित अधिकारी')}</dt><dd>{t('Nayab Tahsildar', 'नायब तहसीलदार')}{src(1)}</dd></div>
        </dl>
        <p className="fine">{t('A Seva Kendra may add its own service charge. Ask for a receipt.', 'सेवा केंद्राचे सेवा शुल्क वेगळे असू शकते. पावती मागा.')}</p>
      </section>

      <section className="block">
        <h2>{t('Documents on the published checklist', 'प्रसिद्ध यादीतील कागदपत्रे')}{src(1)}</h2>
        <div className="columns3">
          {(['identity_proof', 'address_proof', 'age_proof'] as Field[]).map(f => (
            <div key={f}><h3>{FIELDS[f][s.lang]}</h3><p className="fine">{CHECKLIST[f]!.rule[s.lang]}</p><ul className="plain">{CHECKLIST[f]!.items.map(i => <li key={i.en}>{i[s.lang]}</li>)}</ul></div>
          ))}
        </div>
        <h3>{FIELDS.income_proof[s.lang]}</h3>
        <p>{INCOME_NOTE[s.lang]}</p>
      </section>

      <section className="block">
        <h2>{t('If it takes too long or is rejected', 'उशीर झाल्यास किंवा अर्ज नाकारल्यास')}</h2>
        <p>{t('You must get an acknowledgement with a number and a time limit. The time runs from the day the office has a complete application. A rejection must give reasons in writing.', 'तुम्हाला क्रमांक आणि मुदत असलेली पोच मिळायला हवी. पूर्ण अर्ज कार्यालयाला मिळाल्यापासून मुदत मोजली जाते. अर्ज नाकारल्यास कारणे लेखी द्यावी लागतात.')}{src(2)}</p>
        <div className="scroll"><table className="appeals">
          <thead><tr><th>{t('Step', 'पायरी')}</th><th>{t('Who hears it', 'कोणाकडे')}</th><th>{t('When you can file', 'कधीपर्यंत करता येते')}</th><th>{t('Decided within', 'निर्णयाची मुदत')}</th></tr></thead>
          <tbody>
            <tr><td>{t('First appeal', 'पहिले अपील')}</td><td>{t('Tahsildar', 'तहसीलदार')}{src(1)}</td><td>{t('Within 30 days of a rejection, or of the time limit passing', 'नकार मिळाल्यापासून किंवा मुदत संपल्यापासून 30 दिवसांत')}{src(2)}</td><td>{t('30 days', '30 दिवस')}</td></tr>
            <tr><td>{t('Second appeal', 'दुसरे अपील')}</td><td>{t('Sub-Divisional Officer', 'उपविभागीय अधिकारी')}{src(1)}</td><td>{t('Within 30 days of the first decision, or after 45 days without one', 'पहिल्या निर्णयापासून 30 दिवसांत किंवा 45 दिवसांत निर्णय न झाल्यास')}{src(2)}</td><td>{t('45 days', '45 दिवस')}</td></tr>
            <tr><td>{t('Commission', 'आयोग')}</td><td>{t('State Commission for Right to Service', 'राज्य सेवा हक्क आयोग')}{src(2)}</td><td>{t('Within 60 days of the second decision', 'दुसऱ्या निर्णयापासून 60 दिवसांत')}{src(2)}</td><td>{t('90 days', '90 दिवस')}</td></tr>
          </tbody>
        </table></div>
        {c && due && (
          <div className="follow" id="my-dates">
            <small>{t(`Your application ${c.ref}`, `तुमचा अर्ज ${c.ref}`)}</small>
            <p>{t(`If it was complete on the day you applied, the ${NOTIFIED_DAYS} days ${due < TODAY ? 'ended' : 'end'} on ${fmt(due)}, and a first appeal for delay could be filed until ${fmt(addDays(due, 30))}.`, `अर्ज केला त्या दिवशी तो पूर्ण असल्यास ${NOTIFIED_DAYS} दिवसांची मुदत ${fmt(due)} रोजी ${due < TODAY ? 'संपली' : 'संपते'} आणि उशिराबद्दल पहिले अपील ${fmt(addDays(due, 30))} पर्यंत करता येते.`)}</p>
            <small>{t('An application returned for correction may be counted differently. Ask the office which date it uses.', 'दुरुस्तीसाठी परत आलेल्या अर्जाची मुदत वेगळी मोजली जाऊ शकते. कोणती तारीख धरली आहे ते कार्यालयाला विचारा.')}</small>
          </div>
        )}
      </section>

      <section className="block">
        <h2>{t('Talk to someone', 'कोणाशी तरी बोला')}</h2>
        <p>{t(`Aaple Sarkar helpline: ${HELPLINE}, day and night.`, `आपले सरकार हेल्पलाइन: ${HELPLINE}, दिवसरात्र.`)}{src(3)} {t('Sudhaar cannot look up or change an application on Aaple Sarkar.', 'सुधार आपले सरकार पोर्टलवरील अर्ज पाहू किंवा बदलू शकत नाही.')}</p>
      </section>

      <section className="block sources">
        <h2>{t('Sources', 'स्रोत')}</h2>
        <ol>{SOURCES.map((x, i) => <li key={x.url} id={`source-${i + 1}`}>{i + 1}. <a href={x.url} target="_blank" rel="noreferrer">{x.name[s.lang]}</a> <small>{t('Read on', 'पाहिल्याची तारीख')} {x.checked}</small></li>)}</ol>
        <p className="fine">{t('This page is information, not legal advice. Rules can change. Check with the office before you rely on a date.', 'ही फक्त माहिती आहे, कायदेशीर सल्ला नाही. नियम बदलू शकतात. तारखांवर अवलंबून राहण्यापूर्वी कार्यालयात खात्री करा.')}</p>
      </section>
    </div>
  )
}

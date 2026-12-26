import { useId } from 'react'
import type { Field } from './engine/types'
import { useT } from './store'

/** Drawings. They stand for a kind of paper or a kind of problem, never for a real or inspected file. */

const Sheet = ({ x = 30, y = 6, w = 60, h = 78 }: { x?: number; y?: number; w?: number; h?: number }) => <><rect x={x + 4} y={y + 4} width={w} height={h} className="a-shade" /><rect x={x} y={y} width={w} height={h} className="a-paper" /></>
const Lines = ({ x, y, w }: { x: number; y: number; w: number[] }) => <>{w.map((n, i) => <rect key={i} x={x} y={y + i * 8} width={n} height="3" className="a-line" />)}</>

/** One picture for each part of the application, so the choice does not depend on reading. */
export function FieldPicture({ field }: { field: Field }) {
  return (
    <svg className="art" viewBox="0 0 120 92" aria-hidden="true">
      {field === 'income_proof' && <><Sheet /><rect x="30" y="6" width="60" height="13" className="a-blue" /><Lines x={38} y={27} w={[26, 34, 22]} /><rect x="37" y="54" width="46" height="20" className="a-mark" /><text x="60" y="70" textAnchor="middle" className="a-text">₹</text></>}
      {field === 'identity_proof' && <><rect x="16" y="22" width="96" height="58" className="a-shade" /><rect x="12" y="18" width="96" height="58" className="a-paper" /><rect x="12" y="18" width="96" height="10" className="a-blue" /><rect x="21" y="37" width="26" height="30" className="a-mark" /><circle cx="34" cy="47" r="5.5" className="a-ink" /><path d="M24 67c0-9 4-13 10-13s10 4 10 13z" className="a-ink" /><Lines x={56} y={39} w={[40, 30, 36, 20]} /></>}
      {field === 'address_proof' && <><Sheet x={12} y={14} w={54} h={70} /><Lines x={20} y={26} w={[30, 36, 24, 34, 18]} /><path d="M56 52 84 28l28 24v32H56z" className="a-paper" /><path d="M50 54 84 25l34 29" className="a-stroke" /><rect x="77" y="62" width="14" height="22" className="a-mark" /></>}
      {field === 'age_proof' && <><Sheet /><rect x="35" y="11" width="50" height="68" className="a-frame" /><Lines x={43} y={20} w={[34]} /><text x="60" y="52" textAnchor="middle" className="a-text">18</text><circle cx="60" cy="68" r="7" className="a-mark" /></>}
      {field === 'self_declaration' && <><Sheet /><Lines x={38} y={16} w={[28, 44, 40, 44, 30]} /><rect x="36" y="59" width="48" height="16" className="a-mark" /><path d="M42 70c5-11 9-9 7-2s6 1 9-3 3 5 7 2 6-4 12-2" className="a-pen" /></>}
      {field === 'form_entry' && <><rect x="16" y="14" width="96" height="70" className="a-shade" /><rect x="12" y="10" width="96" height="70" className="a-paper" />{[20, 40, 60].map((y, i) => <g key={y}><rect x="20" y={y} width="20" height="3" className="a-line" /><rect x="46" y={y - 4} width="54" height="12" className={i === 1 ? 'a-mark' : 'a-frame'} /></g>)}<path d="M70 46 92 24l7 7-22 22-9 2z" className="a-ink" /></>}
    </svg>
  )
}

/** A returned application, as it lands back with the applicant: stamped, with one short remark. */
export function ReturnedPaper() {
  const t = useT()
  return (
    <div className="returned" role="img" aria-label={t('An application form stamped “returned for correction”, with the remark “Income proof insufficient.”', '“दुरुस्तीसाठी परत” असा शिक्का आणि “उत्पन्नाचा पुरावा अपुरा आहे.” असा शेरा असलेला अर्ज')}>
      <div className="sheet" aria-hidden="true">
        <p className="form-title">{t('Application for income certificate', 'उत्पन्न प्रमाणपत्रासाठी अर्ज')}</p>
        <div className="rows">{[70, 92, 54, 80].map((w, i) => <i key={i}><b style={{ width: `${22 + (i % 2) * 6}%` }} /><s style={{ width: `${w * 0.6}%` }} /></i>)}</div>
        <div className="remark-box"><small>{t('Officer’s remark', 'अधिकाऱ्याचा शेरा')}</small><p><mark>{t('Income proof insufficient.', 'उत्पन्नाचा पुरावा अपुरा आहे.')}</mark></p></div>
        <svg className="stamp" viewBox="0 0 180 76"><rect x="4" y="4" width="172" height="68" rx="5" /><rect x="10" y="10" width="160" height="56" rx="2" /><text x="90" y="36" textAnchor="middle" lang="mr">दुरुस्तीसाठी परत</text><text x="90" y="57" textAnchor="middle" className="small">RETURNED</text></svg>
      </div>
      <div className="answer" aria-hidden="true"><small>{t('Your question to the officer', 'अधिकाऱ्याला तुमचा प्रश्न')}</small><p>{t('Can I send a clearer copy of this proof, or do you need a different document?', 'याच कागदपत्राची स्पष्ट प्रत चालेल का? की वेगळे कागदपत्र हवे?')}</p></div>
    </div>
  )
}

export type PageKind = 'cut' | 'blurred' | 'dark' | 'unsigned' | 'plain' | 'full' | 'other'
export function PagePicture({ kind, label, small }: { kind: PageKind; label: string; small?: boolean }) {
  const id = useId(), t = useT()
  const rows = kind === 'other' ? [52, 66, 80, 94] : [52, 64, 76, 88, 100, 112, 124, 136]
  return (
    <figure className={`page ${small ? 'small' : ''}`}>
      <svg viewBox="0 0 150 200" role="img" aria-label={label}>
        <defs>
          <clipPath id={id}><path d={kind === 'cut' ? 'M8 6h134v134l-22 5-24-6-26 7-24-6-22 5-16-4z' : 'M8 6h134v188H8z'} /></clipPath>
          <filter id={`${id}b`}><feGaussianBlur stdDeviation="2.6" /></filter>
        </defs>
        {kind === 'cut' && <path d="M8 142v52h134v-52" className="gone" />}
        <g clipPath={`url(#${id})`}>
          <rect x="8" y="6" width="134" height="188" className="sheet" />
          <g filter={kind === 'blurred' ? `url(#${id}b)` : undefined}>
            <rect x="8" y="6" width="134" height="22" className="head" />
            <rect x="20" y="36" width={kind === 'other' ? 40 : 66} height="6" className="strong" />
            {rows.map((y, i) => <rect key={y} x="20" y={y} width={[108, 96, 104, 84][i % 4]} height="4" className="line" />)}
            {kind === 'other' ? <circle cx="75" cy="146" r="24" className="seal" /> : <><rect x="20" y="152" width="48" height="4" className="line" /><circle cx="116" cy="164" r="13" className="seal" />{kind === 'unsigned' ? <rect x="16" y="164" width="62" height="20" className="gone" /> : <path d="M20 176c8-13 13-9 10 0s9 1 13-4 6 6 14 0" className="sign" />}</>}
          </g>
          {kind === 'dark' && <path d="M8 6h134v70L70 194H8z" className="shadow" />}
        </g>
        {kind === 'cut' && <text x="75" y="174" textAnchor="middle" className="gone-text">{t('missing', 'दिसत नाही')}</text>}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}
